import { NextResponse } from 'next/server';
import { createReadUrl } from '@/lib/aws/mediaStorage';
import { probeMediaDurationSeconds, trimMediaToMp3AndUpload } from '@/lib/media/facelessAudioTrim';
import { transcribeMediaUrlWithGroq } from '@/services/ai/groqTranscription';
import { transcribeMediaWithGeminiFallback } from '@/services/ai/geminiTranscription';
import { generateStructuredSceneBlueprint } from '@/services/ai/scenePlanner';
import { planFacelessGraphics } from '@/services/ai/video-planner/facelessGraphicPlanner';
import { generateSFXEvents } from '@/services/ai/sfxEngine';
import {
  validateAndAlignTranscript,
  splitLongSegmentsByWordTimestamps,
  type TranscriptSegment,
} from '@/services/ai/transcriptAlignment';
import { searchS3AssetCatalog } from '@/services/ai/assetCatalogMatcher';
import { rerankAssetsWithVoyage } from '@/services/ai/voyageAssetReranker';
import { analyzeAudioWithLibrosa } from '@/services/ai/librosaAudioAnalyzer';
import { applyAudioDrivenPacing } from '@/services/ai/audioDrivenPacing';
import { auditAndSelfHealVideoBlueprint, assertPreRenderQualityGate } from '@/services/ai/preRenderQualityAudit';
import { planUserUploadedAssetsForFacelessScenes } from '@/services/ai/smartMediaMatcher';
import { validateAndEnforceSceneContract } from '@/services/ai/scenePlanningContract';
import { cleanAndRomanizeTranscriptWithAI } from '@/services/ai/hinglishTranscript';
import { buildFacelessCreativeAssetsPlan } from '@/services/ai/visualLibraryBridge';
import { toAbsoluteCloudAssetUrl } from '@/constants/itnavideoStockAssets';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FACELESS_LONG_DURATION_SECONDS = 300; // 300 seconds (5 minutes maximum strictly for 16:9 Faceless Video)

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      topicTitle = '',
      durationSeconds: inputDuration,
      language = 'auto',
      existingTranscript = '',
      existingSegments = null,
      backgroundTheme = 'studio-white',
      fontFamily = '',
      accentFont = 'Caveat',
      creatorStyle = '',
      headingFont = '',
      subheadingFont = '',
      bodyFont = '',
      brandNamesHint = '',
    } = body;

    // 16:9 Faceless Video pipeline is strictly 16:9 (9:16 Faceless Shorts uses its own separate pipeline)
    const targetAspectRatio = '16:9' as const;
    const targetVideoType = 'facelessVideo' as const;
    const maxDurationLimit = MAX_FACELESS_LONG_DURATION_SECONDS;

    let audioUrl = String(body.audioUrl || '').trim();
    const mediaKey = String(body.mediaKey || '').trim();

    // Auto-resolve mediaKey into signed S3 read URL if needed
    if (!audioUrl && mediaKey) {
      try {
        audioUrl = await createReadUrl(mediaKey);
      } catch (err) {
        console.warn('[PLAN_FACELESS] Could not generate read URL for mediaKey:', mediaKey, err);
      }
    } else if (audioUrl && !audioUrl.startsWith('http://') && !audioUrl.startsWith('https://') && !audioUrl.startsWith('data:')) {
      try {
        audioUrl = await createReadUrl(audioUrl);
      } catch (err) {
        console.warn('[PLAN_FACELESS] Could not resolve audioUrl key:', audioUrl, err);
      }
    }

    let transcript = String(existingTranscript || '').trim();
    let segments: TranscriptSegment[] = Array.isArray(existingSegments) ? existingSegments : [];
    let words: Array<{ word: string; start: number; end: number }> = [];
    let durationSeconds = Number(inputDuration) || 0;
    let warnings: string[] = [];
    let trimmedMediaKey: string | undefined;
    let trimmedAudioUrl: string | undefined;
    let wasTrimmed = false;

    // 0. If uploaded audio/video exceeds 5 minutes, trim cleanly to first 300s MP3 BEFORE Groq Whisper
    let detectedDuration = Number(inputDuration) || 0;
    if (!transcript && audioUrl && !Boolean(body.skipPreTrim)) {
      if (detectedDuration <= 0 && !Boolean(body.trimIfLonger)) {
        detectedDuration = await probeMediaDurationSeconds(audioUrl);
        if (detectedDuration > 0 && durationSeconds <= 0) {
          durationSeconds = detectedDuration;
        }
      }
      if (Boolean(body.trimIfLonger) || detectedDuration > maxDurationLimit) {
        try {
          const trimmed = await trimMediaToMp3AndUpload({
            inputUrl: audioUrl,
            maxSeconds: maxDurationLimit,
            userId: String(body.userId || 'guest_user'),
            fileName: 'faceless-trimmed-5m.mp3',
          });
          audioUrl = trimmed.audioUrl;
          trimmedMediaKey = trimmed.mediaKey;
          trimmedAudioUrl = trimmed.audioUrl;
          wasTrimmed = true;
          durationSeconds = maxDurationLimit;
        } catch (trimErr) {
          console.warn('[PLAN_FACELESS] FFmpeg pre-trim skipped, falling back to capped transcription:', trimErr);
        }
      }
    }

    let originalTranscript = transcript;
    let romanizedTranscript = transcript;
    let englishSemanticTranscript = transcript;

    // 1. Transcribe voiceover if transcript not supplied
    if (!transcript && audioUrl) {
      let transcriptionResult;
      try {
        transcriptionResult = await transcribeMediaUrlWithGroq({
          mediaUrl: audioUrl,
          fileName: 'faceless-voiceover.mp3',
          language,
          maxSeconds: maxDurationLimit,
          prompt: brandNamesHint,
        });
      } catch (groqErr) {
        console.warn('[PLAN_FACELESS] Groq Whisper failed, trying Gemini fallback:', groqErr);
        try {
          transcriptionResult = await transcribeMediaWithGeminiFallback({
            mediaUrl: audioUrl,
            fileName: 'faceless-voiceover.mp3',
            maxSeconds: maxDurationLimit,
          });
        } catch (geminiErr) {
          console.error('[PLAN_FACELESS] Both Groq (Key 1 & Key 2) and Gemini transcription failed:', geminiErr);
          return NextResponse.json(
            {
              ok: false,
              code: 'TRANSCRIPTION_FAILED',
              retryable: true,
              error: 'Could not transcribe your audio. Please click Retry — no credits were used.',
            },
            { status: 503 }
          );
        }
      }

      if (!transcriptionResult || !transcriptionResult.transcript?.trim()) {
        return NextResponse.json(
          {
            ok: false,
            code: 'TRANSCRIPTION_FAILED',
            retryable: true,
            error: 'TRANSCRIPTION_FAILED: No speech detected in audio file. Please click Retry or upload a clear narration recording.',
          },
          { status: 422 }
        );
      }

      transcript = transcriptionResult.transcript;
      durationSeconds = Math.min(
        maxDurationLimit,
        Number(transcriptionResult.durationSeconds) || Number(inputDuration) || 60
      );

      // Map segments
      if (Array.isArray(transcriptionResult.segments) && transcriptionResult.segments.length > 0) {
        segments = transcriptionResult.segments.map((seg: any) => ({
          text: String(seg.text || '').trim(),
          start: Number(seg.start || 0),
          end: Number(seg.end || 0),
        })).filter((s) => s.text && s.end > s.start);
      }

      // Map words
      if (Array.isArray(transcriptionResult.words) && transcriptionResult.words.length > 0) {
        words = transcriptionResult.words.map((w: any) => ({
          word: String(w.word || '').trim(),
          start: Number(w.start || 0),
          end: Number(w.end || 0),
        })).filter((w) => w.word);
      }

      // Dual-Language Processing:
      // - original_transcript: preserved speech
      // - romanized_transcript: clean Roman transliteration for captions
      // - english_semantic_transcript: internal English meaning for asset search only (never displayed as captions)
      const romanized = await cleanAndRomanizeTranscriptWithAI({
        transcript,
        segments,
        words,
      });
      originalTranscript = romanized.original_transcript || transcript;
      romanizedTranscript = romanized.romanized_transcript || romanized.transcript || transcript;
      englishSemanticTranscript = romanized.english_semantic_transcript || romanizedTranscript;
      transcript = romanizedTranscript;
      if (romanized.segments.length > 0) segments = romanized.segments;
      if (romanized.words.length > 0) words = romanized.words;
    } else if (transcript) {
      const romanized = await cleanAndRomanizeTranscriptWithAI({
        transcript,
        segments,
        words,
      });
      originalTranscript = romanized.original_transcript || transcript;
      romanizedTranscript = romanized.romanized_transcript || romanized.transcript || transcript;
      englishSemanticTranscript = romanized.english_semantic_transcript || romanizedTranscript;
      transcript = romanizedTranscript;
      if (romanized.segments.length > 0) segments = romanized.segments;
      if (romanized.words.length > 0) words = romanized.words;
    }

    if (!transcript) {
      return NextResponse.json(
        { ok: false, error: 'Audio recording or transcript is required to plan scenes.' },
        { status: 400 }
      );
    }

    if (durationSeconds <= 0) {
      durationSeconds = Math.min(maxDurationLimit, segments.length > 0 ? segments[segments.length - 1].end : 60);
    }

    // 2. Split overly long Whisper segments using word timestamps, then validate & align
    if (words.length > 0 && segments.length > 0) {
      segments = splitLongSegmentsByWordTimestamps(segments, words, 9.5);
    }
    const validation = validateAndAlignTranscript(segments, transcript, durationSeconds);
    if (!validation.isValid && segments.length === 0) {
      // Create fallback segment
      segments = [{ text: transcript, start: 0, end: durationSeconds }];
    } else if (validation.repairedSegments.length > 0) {
      segments = validation.repairedSegments;
    }
    warnings = [...warnings, ...validation.warnings];

    // 3. Generate Structured Scene-by-Scene JSON Blueprint
    const videoTitle = String(topicTitle || '').trim() || 'Faceless Video';
    const assignedWordsBySeg: Array<Array<{ word: string; start: number; end: number }>> = segments.map(() => []);
    if (words && words.length > 0 && segments.length > 0) {
      for (const w of words) {
        const wMid = (w.start + w.end) / 2;
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < segments.length; i++) {
          const s = segments[i];
          if (wMid >= s.start && wMid <= s.end) {
            bestIdx = i;
            bestDist = 0;
            break;
          }
          const dist = wMid < s.start ? s.start - wMid : wMid - s.end;
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }
        assignedWordsBySeg[bestIdx].push(w);
      }
    }

    const transcriptChunks = segments.map((s, idx) => ({
      text: s.text,
      start: s.start,
      end: s.end,
      words: assignedWordsBySeg[idx].length > 0 ? assignedWordsBySeg[idx] : undefined,
    }));

    const resolvedPrimaryFont = String(fontFamily || headingFont || bodyFont || subheadingFont || 'Montserrat').trim();
    const resolvedAccentFont = String(accentFont || 'Caveat').trim();
    let blueprint;
    try {
      blueprint = await generateStructuredSceneBlueprint(transcriptChunks, {
        title: videoTitle,
        fontFamily: resolvedPrimaryFont,
        headingFont: resolvedPrimaryFont,
        bodyFont: resolvedPrimaryFont,
        accentFont: resolvedAccentFont,
        creatorStyle: String(creatorStyle || '').trim() || undefined,
        backgroundTheme,
        aspectRatio: targetAspectRatio,
        videoType: targetVideoType,
        englishSemanticTranscript,
      });
    } catch (planErr: any) {
      console.error('[PLAN_FACELESS] All AI scene planning providers failed:', planErr);
      return NextResponse.json(
        {
          ok: false,
          retryable: true,
          error:
            planErr?.message ||
            'AI planning failed across all providers. Please click Retry — no credits were consumed.',
        },
        { status: 503 }
      );
    }

    // Derive scene-by-scene graphics from the approved narration
    let sceneBlueprint = planFacelessGraphics(blueprint.scenes);

    // 3b. Analyze & semantically place user-uploaded assets (if provided)
    const uploadedImageUrls = Array.isArray(body.uploadedImageUrls)
      ? body.uploadedImageUrls.map((u: unknown) => String(u || '').trim()).filter(Boolean)
      : [];
    const requestedAssetMode = String(body.assetMode || 'mix').trim().toLowerCase();

    let analyzedUploadedAssets: any[] = [];
    const userBrollUrls: Record<number, string> = {};
    if (uploadedImageUrls.length > 0 && requestedAssetMode !== 'library') {
      const userAssetPlan = await planUserUploadedAssetsForFacelessScenes(sceneBlueprint, uploadedImageUrls, {
        assetMode: requestedAssetMode,
      });
      sceneBlueprint = userAssetPlan.scenes;
      Object.assign(userBrollUrls, userAssetPlan.brollUrls);
      analyzedUploadedAssets = userAssetPlan.analyzedAssets;
    }

    // Build brollUrls map (prioritizing AI-matched user assets; skip stock assets in 'upload' mode)
    const brollUrls: Record<number, string> = { ...userBrollUrls };
    if (requestedAssetMode !== 'upload') {
      sceneBlueprint.forEach((sc: any) => {
        if (sc.assetUrl && !brollUrls[sc.sceneNumber]) {
          brollUrls[sc.sceneNumber] = sc.assetUrl;
        }
      });
    }

    // Curate available cloud assets pool (GCS for 16:9) unless user selected Custom Assets Only ('upload')
    let availableAssetsPool: any[] = [];
    if (requestedAssetMode !== 'upload') {
      const lexicalAssetsPool = searchS3AssetCatalog(englishSemanticTranscript || transcript, {
        maxResults: 48,
        aspectRatio: targetAspectRatio,
        preferRaster: true,
        allowFallback: true,
      });
      availableAssetsPool = await rerankAssetsWithVoyage(
        englishSemanticTranscript || transcript,
        lexicalAssetsPool,
        48
      );
    }

    // 4. Sound Effects placeholder (computed after timeline stitching so startFrames align 100%)
    const stickerEvents: any[] = []; // Faceless videos do NOT use 3D cartoon avatar presenters

    // 5. Pre-Render Quality Assurance & Autonomous Self-Healing Ecosystem
    const {
      healedScenes,
      healedBrollUrls,
      auditReport,
    } = auditAndSelfHealVideoBlueprint({
      scenes: sceneBlueprint,
      durationSeconds,
      backgroundTheme,
      aspectRatio: targetAspectRatio,
      videoType: targetVideoType,
      brollUrls,
      sfxEvents: [],
      availableAssetsPool,
      assetMode: (requestedAssetMode === 'library' || requestedAssetMode === 'upload' || requestedAssetMode === 'mix')
        ? requestedAssetMode
        : 'mix',
    });

    const healedSfxEvents = generateSFXEvents(healedScenes, 30, durationSeconds, targetAspectRatio);

    const qualityGate = assertPreRenderQualityGate({
      healedScenes,
      healedBrollUrls,
      durationSeconds,
      fps: 30,
    });
    if (!qualityGate.passed) {
      console.error('[PLAN_FACELESS] Quality gate failed:', qualityGate.violations);
      return NextResponse.json(
        {
          ok: false,
          code: 'QUALITY_GATE_FAILED',
          retryable: true,
          violations: qualityGate.violations,
          error: 'Scene quality check failed. Please click Retry — no credits were used.',
        },
        { status: 422 }
      );
    }

    const contractResult = validateAndEnforceSceneContract(healedScenes, durationSeconds);
    if (!contractResult.ok) {
      console.error('[PLAN_FACELESS] Zod scene contract failed:', contractResult.errors);
      return NextResponse.json(
        {
          ok: false,
          code: 'SCENE_CONTRACT_FAILED',
          retryable: true,
          violations: contractResult.errors,
          error: 'AI scene format validation failed. Please click Retry — no credits were used.',
        },
        { status: 422 }
      );
    }

    const cloudBrollUrls = Object.fromEntries(
      Object.entries(healedBrollUrls || {}).map(([k, v]) => [
        k,
        toAbsoluteCloudAssetUrl(String(v), targetAspectRatio),
      ])
    ) as Record<number, string>;

    const creativeAssetsPlan = buildFacelessCreativeAssetsPlan(
      contractResult.scenes,
      cloudBrollUrls,
      {
        aspectRatio: targetAspectRatio,
        videoTitle,
        captionsEnabled: body.showCaptions !== false,
        headingFont: resolvedPrimaryFont,
        bodyFont: resolvedPrimaryFont,
        backgroundTheme,
        visualTheme: String(body.visualTheme || 'modern-saas'),
        bgmMood: String(body.facelessBgmMood || 'cinematic'),
        autoAttachS3Images: requestedAssetMode !== 'upload',
      }
    );

    if (creativeAssetsPlan?.scenes) {
      creativeAssetsPlan.scenes.forEach((plannedScene, idx) => {
        const sc = contractResult.scenes[idx];
        const sceneNum = Number(sc?.sceneNumber) || idx + 1;
        const imgSlot = plannedScene.plan?.slots?.find(
          (slot) => slot.category === 'image' && typeof slot.adaptedProps?.src === 'string'
        );
        if (requestedAssetMode !== 'upload' && imgSlot?.adaptedProps?.src && !cloudBrollUrls[sceneNum]) {
          cloudBrollUrls[sceneNum] = String(imgSlot.adaptedProps.src);
          if (sc && !sc.assetUrl) {
            sc.assetUrl = String(imgSlot.adaptedProps.src);
          }
        }
      });
    }

    const librosaInsights = await analyzeAudioWithLibrosa(
      typeof body.audioUrl === 'string' ? body.audioUrl : undefined
    );
    const rhythmAlignedScenes = applyAudioDrivenPacing(contractResult.scenes as any[], librosaInsights);
    const syncedSfxEvents = generateSFXEvents(
      rhythmAlignedScenes as any,
      30,
      durationSeconds,
      targetAspectRatio,
      librosaInsights
    );
    const finalSfxEvents = (syncedSfxEvents.length > 0 ? syncedSfxEvents : healedSfxEvents).map((ev) => ({
      ...ev,
      sfxUrl: /^https?:\/\//i.test(String(ev.sfxUrl || ''))
        ? String(ev.sfxUrl)
        : toAbsoluteCloudAssetUrl(String(ev.sfxUrl || ''), targetAspectRatio),
    }));

    // Ensure word-level timestamps are always synced with updated segments (e.g. after transcript re-plan)
    const syncedWords =
      words.length > 0
        ? words
        : segments.flatMap((seg) => {
            const tokens = String(seg.text || '').trim().split(/\s+/).filter(Boolean);
            if (tokens.length === 0) return [];
            const sStart = Number(seg.start ?? 0);
            const sEnd = Math.max(sStart + 0.1, Number(seg.end ?? sStart + 1));
            const step = (sEnd - sStart) / tokens.length;
            return tokens.map((word, idx) => ({
              word,
              start: Number((sStart + idx * step).toFixed(3)),
              end: Number((sStart + (idx + 1) * step).toFixed(3)),
            }));
          });

    return NextResponse.json({
      ok: true,
      contractVersion: contractResult.contractVersion,
      continuityIssuesFixed: contractResult.continuityIssuesFixed,
      original_transcript: originalTranscript,
      romanized_transcript: romanizedTranscript,
      english_semantic_transcript: englishSemanticTranscript,
      transcript,
      segments,
      words: syncedWords,
      durationSeconds,
      sceneBlueprint: rhythmAlignedScenes,
      brollUrls: cloudBrollUrls,
      librosaInsights,
      creativeAssetsPlan,
      uploadedAssets: analyzedUploadedAssets,
      availableAssetsPool,
      sfxEvents: finalSfxEvents,
      stickerEvents,
      auditReport,
      warnings,
      videoTitle,
      aspectRatio: targetAspectRatio,
      videoType: targetVideoType,
      trimmedMediaKey,
      trimmedAudioUrl,
      wasTrimmed,
    });
  } catch (error: any) {
    console.error('[PLAN_FACELESS_API_ERROR]', error);
    return NextResponse.json(
      { ok: false, error: error?.message || 'Failed to generate Faceless Video plan.' },
      { status: 500 }
    );
  }
}
