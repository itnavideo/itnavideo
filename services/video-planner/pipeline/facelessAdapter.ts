import { createReadUrl } from '@/lib/aws/mediaStorage';
import { probeMediaDurationSeconds, trimMediaToMp3AndUpload } from '@/lib/media/facelessAudioTrim';
import { transcribeMediaUrlWithGroq } from '@/services/ai/groqTranscription';
import { transcribeMediaWithGeminiFallback } from '@/services/ai/geminiTranscription';
import { generateStructuredSceneBlueprint } from '@/services/ai/VideoPlanner';
import { planFacelessGraphics } from '@/services/ai/video-planner/facelessGraphicPlanner';
import { generateSFXEvents } from '@/services/ai/sfxEngine';
import {
  validateAndAlignTranscript,
  splitLongSegmentsByWordTimestamps,
  type TranscriptSegment,
} from '@/services/ai/transcriptAlignment';
import { searchS3AssetCatalog } from '@/services/ai/assetCatalogMatcher';
import { auditAndSelfHealVideoBlueprint, assertPreRenderQualityGate } from '@/services/ai/preRenderQualityAudit';
import { planUserUploadedAssetsForFacelessScenes } from '@/services/ai/smartMediaMatcher';
import { validateAndEnforceSceneContract } from '@/services/ai/scenePlanningContract';
import { cleanAndRomanizeTranscriptWithAI } from '@/services/ai/hinglishTranscript';
import type { VideoPlanRequest, VideoPlanResult, VideoTypeProfile } from '../types';

export async function runFacelessPlannerAdapter(
  req: VideoPlanRequest,
  profile: VideoTypeProfile
): Promise<VideoPlanResult> {
  const maxDurationLimit = profile.maxDurationSeconds;
  let audioUrl = String(req.audioUrl || '').trim();
  const mediaKey = String(req.mediaKey || '').trim();

  if (!audioUrl && mediaKey) {
    try {
      audioUrl = await createReadUrl(mediaKey);
    } catch (err) {
      console.warn('[VIDEO_PLANNER] Could not generate read URL for mediaKey:', mediaKey, err);
    }
  } else if (
    audioUrl &&
    !audioUrl.startsWith('http://') &&
    !audioUrl.startsWith('https://') &&
    !audioUrl.startsWith('data:')
  ) {
    try {
      audioUrl = await createReadUrl(audioUrl);
    } catch (err) {
      console.warn('[VIDEO_PLANNER] Could not resolve audioUrl key:', audioUrl, err);
    }
  }

  let transcript = String(req.existingTranscript || '').trim();
  let originalTranscript = transcript;
  let romanizedTranscript = transcript;
  let englishSemanticTranscript = transcript;
  let segments: TranscriptSegment[] = Array.isArray(req.existingSegments) ? req.existingSegments : [];
  let words: Array<{ word: string; start: number; end: number }> = [];
  let durationSeconds = Number(req.durationSeconds) || 0;
  let warnings: string[] = [];

  let detectedDuration = Number(req.durationSeconds) || 0;
  if (!transcript && audioUrl && !Boolean(req.skipPreTrim)) {
    if (detectedDuration <= 0 && !Boolean(req.trimIfLonger)) {
      detectedDuration = await probeMediaDurationSeconds(audioUrl);
      if (detectedDuration > 0 && durationSeconds <= 0) {
        durationSeconds = detectedDuration;
      }
    }
    if (Boolean(req.trimIfLonger) || detectedDuration > maxDurationLimit) {
      try {
        const trimmed = await trimMediaToMp3AndUpload({
          inputUrl: audioUrl,
          maxSeconds: maxDurationLimit,
          userId: String(req.userId || 'guest_user'),
          fileName: 'faceless-trimmed.mp3',
        });
        audioUrl = trimmed.audioUrl;
        durationSeconds = maxDurationLimit;
      } catch (trimErr) {
        console.warn('[VIDEO_PLANNER] FFmpeg pre-trim skipped:', trimErr);
      }
    }
  }

  if (!transcript && audioUrl) {
    let transcriptionResult;
    try {
      transcriptionResult = await transcribeMediaUrlWithGroq({
        mediaUrl: audioUrl,
        fileName: 'faceless-voiceover.mp3',
        language: req.language || 'auto',
        maxSeconds: maxDurationLimit,
        prompt: req.brandNamesHint || '',
      });
    } catch {
      try {
        transcriptionResult = await transcribeMediaWithGeminiFallback({
          mediaUrl: audioUrl,
          fileName: 'faceless-voiceover.mp3',
          maxSeconds: maxDurationLimit,
        });
      } catch {
        return {
          ok: false,
          videoType: profile.id,
          aspectRatio: profile.aspectRatio,
          renderTarget: profile.renderTarget,
          compositionId: profile.compositionId,
          code: 'TRANSCRIPTION_FAILED',
          retryable: true,
          statusCode: 503,
          error: 'TRANSCRIPTION_FAILED: Could not transcribe audio across Groq & Gemini.',
        };
      }
    }

    if (!transcriptionResult?.transcript?.trim()) {
      return {
        ok: false,
        videoType: profile.id,
        aspectRatio: profile.aspectRatio,
        renderTarget: profile.renderTarget,
        compositionId: profile.compositionId,
        code: 'TRANSCRIPTION_FAILED',
        retryable: true,
        statusCode: 422,
        error: 'TRANSCRIPTION_FAILED: No speech detected in audio file.',
      };
    }

    transcript = transcriptionResult.transcript;
    durationSeconds = Math.min(
      maxDurationLimit,
      Number(transcriptionResult.durationSeconds) || Number(req.durationSeconds) || 60
    );

    if (Array.isArray(transcriptionResult.segments)) {
      segments = transcriptionResult.segments
        .map((seg: any) => ({
          text: String(seg.text || '').trim(),
          start: Number(seg.start || 0),
          end: Number(seg.end || 0),
        }))
        .filter((s: { text: string; start: number; end: number }) => s.text && s.end > s.start);
    }

    if (Array.isArray(transcriptionResult.words)) {
      words = transcriptionResult.words
        .map((w: any) => ({
          word: String(w.word || '').trim(),
          start: Number(w.start || 0),
          end: Number(w.end || 0),
        }))
        .filter((w: { word: string; start: number; end: number }) => w.word);
    }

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
    return {
      ok: false,
      videoType: profile.id,
      aspectRatio: profile.aspectRatio,
      renderTarget: profile.renderTarget,
      compositionId: profile.compositionId,
      statusCode: 400,
      error: 'Audio recording or transcript is required to plan scenes.',
    };
  }

  if (durationSeconds <= 0) {
    durationSeconds = Math.min(maxDurationLimit, segments.length > 0 ? segments[segments.length - 1].end : 60);
  }

  if (words.length > 0 && segments.length > 0) {
    segments = splitLongSegmentsByWordTimestamps(segments, words, 8.5);
  }
  const validation = validateAndAlignTranscript(segments, transcript, durationSeconds);
  if (!validation.isValid && segments.length === 0) {
    segments = [{ text: transcript, start: 0, end: durationSeconds }];
  } else if (validation.repairedSegments.length > 0) {
    segments = validation.repairedSegments;
  }
  warnings = [...warnings, ...validation.warnings];

  const assignedWordsBySeg: Array<Array<{ word: string; start: number; end: number }>> = segments.map(() => []);
  if (words.length > 0 && segments.length > 0) {
    for (const w of words) {
      const wMid = (w.start + w.end) / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < segments.length; i++) {
        const s = segments[i];
        if (wMid >= s.start && wMid <= s.end) {
          bestIdx = i;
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

  const resolvedPrimaryFont = String(req.fontFamily || req.headingFont || req.bodyFont || req.subheadingFont || 'Montserrat').trim();
  const plannerVideoType: 'facelessVideo' | 'facelessShorts' =
    profile.aspectRatio === '9:16' ? 'facelessShorts' : 'facelessVideo';
  const blueprint = await generateStructuredSceneBlueprint(transcriptChunks, {
    title: String(req.topicTitle || '').trim() || 'Faceless Video',
    fontFamily: resolvedPrimaryFont,
    headingFont: resolvedPrimaryFont,
    bodyFont: resolvedPrimaryFont,
    accentFont: String(req.accentFont || 'Caveat').trim(),
    creatorStyle: String(req.creatorStyle || '').trim() || undefined,
    backgroundTheme: req.backgroundTheme || 'studio-white',
    aspectRatio: profile.aspectRatio,
    videoType: plannerVideoType,
    englishSemanticTranscript,
  });

  let sceneBlueprint = planFacelessGraphics(blueprint.scenes);
  const uploadedImageUrls = Array.isArray(req.uploadedImageUrls)
    ? req.uploadedImageUrls.map((u) => String(u || '').trim()).filter(Boolean)
    : [];
  const requestedAssetMode = String(req.assetMode || 'mix').trim().toLowerCase();

  const brollUrls: Record<number, string> = {};
  if (uploadedImageUrls.length > 0 && requestedAssetMode !== 'library') {
    const userAssetPlan = await planUserUploadedAssetsForFacelessScenes(sceneBlueprint, uploadedImageUrls, {
      assetMode: requestedAssetMode,
    });
    sceneBlueprint = userAssetPlan.scenes;
    Object.assign(brollUrls, userAssetPlan.brollUrls);
  }
  sceneBlueprint.forEach((sc: any) => {
    if (sc.assetUrl && !brollUrls[sc.sceneNumber]) {
      brollUrls[sc.sceneNumber] = sc.assetUrl;
    }
  });

  const availableAssetsPool = searchS3AssetCatalog(englishSemanticTranscript || transcript, { maxResults: 48 });
  const sfxEvents = generateSFXEvents(sceneBlueprint, 30, durationSeconds);

  const {
    healedScenes,
    healedBrollUrls,
    healedSfxEvents,
  } = auditAndSelfHealVideoBlueprint({
    scenes: sceneBlueprint,
    durationSeconds,
    backgroundTheme: req.backgroundTheme || 'studio-white',
    aspectRatio: profile.aspectRatio,
    videoType: profile.id,
    brollUrls,
    sfxEvents,
    availableAssetsPool,
  });

  const qualityGate = assertPreRenderQualityGate({
    healedScenes,
    healedBrollUrls,
    durationSeconds,
    fps: 30,
  });
  if (!qualityGate.passed) {
    return {
      ok: false,
      videoType: profile.id,
      aspectRatio: profile.aspectRatio,
      renderTarget: profile.renderTarget,
      compositionId: profile.compositionId,
      code: 'QUALITY_GATE_FAILED',
      retryable: true,
      statusCode: 422,
      error: 'Scene quality check failed. Please click Retry.',
    };
  }

  const contractResult = validateAndEnforceSceneContract(healedScenes, durationSeconds);
  if (!contractResult.ok) {
    return {
      ok: false,
      videoType: profile.id,
      aspectRatio: profile.aspectRatio,
      renderTarget: profile.renderTarget,
      compositionId: profile.compositionId,
      code: 'SCENE_CONTRACT_FAILED',
      retryable: true,
      statusCode: 422,
      error: 'AI scene format validation failed.',
    };
  }

  return {
    ok: true,
    videoType: profile.id,
    aspectRatio: profile.aspectRatio,
    renderTarget: profile.renderTarget,
    compositionId: profile.compositionId,
    transcript,
    segments,
    words,
    durationSeconds,
    sceneBlueprint: contractResult.scenes,
    brollUrls: healedBrollUrls,
    sfxEvents: healedSfxEvents,
    availableAssetsPool,
    warnings,
  };
}

