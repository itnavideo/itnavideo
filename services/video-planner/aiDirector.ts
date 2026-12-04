import { getGroqApiKeys, fetchGroqWithFailover } from '@/services/ai/groqKeyPool';
import { callVertexGemini } from '@/services/ai/googleCloudService';
import type { CreativeAssetIntent, NarrativeBeat } from '../../remotion/creative-assets/engine/types';
import type {
  DirectorSceneIntent,
  VideoEmotion,
  VideoMode,
  VideoPacing,
} from './types';

export interface DirectorSegmentInput {
  sceneIndex: number;
  text: string;
  isChapterStart: boolean;
  durationSeconds: number;
}

export interface DirectorBriefResult {
  globalMood: VideoEmotion;
  intents: DirectorSceneIntent[];
  llmCallsUsed: number;
  fallbackCount: number;
}

const VALID_EMOTIONS = new Set<VideoEmotion>([
  'curious',
  'urgent',
  'inspiring',
  'analytical',
  'dramatic',
  'calm',
  'energetic',
]);

const VALID_PACING = new Set<VideoPacing>(['fast', 'medium', 'calm']);

const VALID_INTENTS = new Set<CreativeAssetIntent>([
  'hook',
  'chapter',
  'stat',
  'comparison',
  'process',
  'quote',
  'concept',
  'story',
  'tech',
  'cta',
]);

const VALID_BEATS = new Set<NarrativeBeat>([
  'hook',
  'context',
  'conflict',
  'insight',
  'proof',
  'takeaway',
  'cta',
]);

function normalizeEmotion(val: unknown, fallback: VideoEmotion = 'curious'): VideoEmotion {
  const s = String(val || '').trim().toLowerCase() as VideoEmotion;
  return VALID_EMOTIONS.has(s) ? s : fallback;
}

function normalizePacing(val: unknown, fallback: VideoPacing = 'medium'): VideoPacing {
  const s = String(val || '').trim().toLowerCase() as VideoPacing;
  return VALID_PACING.has(s) ? s : fallback;
}

function normalizeVisualIntent(val: unknown, fallback: CreativeAssetIntent = 'concept'): CreativeAssetIntent {
  const s = String(val || '').trim().toLowerCase() as CreativeAssetIntent;
  return VALID_INTENTS.has(s) ? s : fallback;
}

function normalizeBeat(val: unknown, idx: number, total: number): NarrativeBeat {
  const s = String(val || '').trim().toLowerCase() as NarrativeBeat;
  if (VALID_BEATS.has(s)) return s;
  if (idx === 0) return 'hook';
  if (idx === total - 1) return 'cta';
  return 'insight';
}

function buildDeterministicIntent(
  seg: DirectorSegmentInput,
  totalScenes: number,
  defaultPacing: VideoPacing
): DirectorSceneIntent {
  const text = seg.text.trim();
  const hasStat = /(\$|€|£|₹)\s*\d+|\b\d+(?:\.\d+)?\s*(%|percent|x|times|million|billion|crore|lakh)\b/i.test(text);
  const hasCompare = /\b(?:versus|vs\.?|compared to|instead of|better than|worse than)\b/i.test(text);
  const hasSteps = /\b(?:first|second|third|step\s*\d|finally|next)\b/i.test(text);

  let visualIntent: CreativeAssetIntent = 'concept';
  let graphicTypeHint: DirectorSceneIntent['graphicTypeHint'] = 'none';
  let sfxMoment: DirectorSceneIntent['sfxMoment'] = 'transition';

  if (seg.sceneIndex === 0) {
    visualIntent = 'hook';
    sfxMoment = 'hook';
  } else if (seg.isChapterStart) {
    visualIntent = 'chapter';
    sfxMoment = 'reveal';
  } else if (hasStat) {
    visualIntent = 'stat';
    graphicTypeHint = 'stat';
    sfxMoment = 'stat';
  } else if (hasCompare) {
    visualIntent = 'comparison';
    graphicTypeHint = 'comparison';
    sfxMoment = 'transition';
  } else if (hasSteps) {
    visualIntent = 'process';
    graphicTypeHint = 'steps';
    sfxMoment = 'reveal';
  } else if (seg.sceneIndex === totalScenes - 1) {
    visualIntent = 'cta';
    sfxMoment = 'cta';
  }

  const words = text.replace(/[^\w\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3);
  const headingWords = text.split(/\s+/).slice(0, 4).join(' ').toUpperCase();

  return {
    sceneIndex: seg.sceneIndex,
    narrativeBeat: normalizeBeat(undefined, seg.sceneIndex, totalScenes),
    emotion: seg.sceneIndex === 0 ? 'curious' : 'analytical',
    pacing: defaultPacing,
    visualIntent,
    headingHint: headingWords || `SCENE ${seg.sceneIndex + 1}`,
    visualSearchQuery: words.slice(0, 4).join(' ') || 'modern business concept',
    needsPhoto: visualIntent === 'concept' || visualIntent === 'story' || visualIntent === 'hook',
    needsVideoClip: false,
    needsGraphicOrChart: graphicTypeHint !== 'none',
    graphicTypeHint,
    sfxMoment,
  };
}

async function callDirectorLLM(prompt: string, systemPrompt: string): Promise<Record<string, unknown> | null> {
  // Primary: Vertex AI Gemini (consistent single-model story arc)
  try {
    const vertexModel = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
    const vertexText = await callVertexGemini({
      prompt,
      systemPrompt,
      model: vertexModel,
      temperature: 0.2,
      responseSchema: { type: 'object' },
    });
    if (vertexText) {
      return JSON.parse(vertexText) as Record<string, unknown>;
    }
  } catch (err) {
    console.warn('[AIDirector] Vertex Gemini failed, trying Groq fallback:', err);
  }

  // Fallback: Groq Key Pool
  if (getGroqApiKeys().length > 0) {
    try {
      const res = await fetchGroqWithFailover(
        'https://api.groq.com/openai/v1/chat/completions',
        (key) => ({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model: 'openai/gpt-oss-120b',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.2,
          }),
        }),
        '[AIDirector]'
      );
      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content;
        if (raw) return JSON.parse(raw) as Record<string, unknown>;
      }
    } catch (err) {
      console.warn('[AIDirector] Groq fallback failed:', err);
    }
  }

  return null;
}

/**
 * AI Director — Stage 1.
 * Reads the full script once and outputs pure semantic intent per scene.
 * Strictly NEVER emits asset IDs, URLs, timestamps, or pixel coordinates.
 */
export async function runAIDirector(params: {
  mode: VideoMode;
  title?: string;
  aspectRatio: '16:9' | '9:16';
  defaultPacing: VideoPacing;
  segments: DirectorSegmentInput[];
}): Promise<DirectorBriefResult> {
  const { mode, title, aspectRatio, defaultPacing, segments } = params;
  if (segments.length === 0) {
    return { globalMood: 'curious', intents: [], llmCallsUsed: 0, fallbackCount: 0 };
  }

  const systemPrompt =
    'You are an expert Video Creative Director. You ONLY decide story beat, emotion, pacing, and abstract visual requirements. NEVER output URLs, file paths, asset IDs, or timestamps. Respond strictly in valid JSON.';

  const condensedSegments = segments.map((s) => ({
    sceneIndex: s.sceneIndex,
    chapterStart: s.isChapterStart,
    text: s.text.slice(0, 260),
  }));

  const prompt = `Plan the creative direction for a ${aspectRatio} "${mode}" video titled "${title || 'Untitled'}".
Return JSON:
{
  "globalMood": "curious|urgent|inspiring|analytical|dramatic|calm|energetic",
  "scenes": [
    {
      "sceneIndex": 0,
      "narrativeBeat": "hook|context|conflict|insight|proof|takeaway|cta",
      "emotion": "curious|urgent|inspiring|analytical|dramatic|calm|energetic",
      "pacing": "fast|medium|calm",
      "visualIntent": "hook|chapter|stat|comparison|process|quote|concept|story|tech|cta",
      "headingHint": "2 TO 4 WORD PUNCHY HEADING",
      "supportingHint": "optional 1-line insight",
      "visualSearchQuery": "3-5 English keywords describing the ideal visual",
      "needsPhoto": true,
      "needsVideoClip": false,
      "needsGraphicOrChart": false,
      "graphicTypeHint": "stat|comparison|steps|chart|quote|icon|none",
      "sfxMoment": "hook|transition|stat|reveal|cta|none",
      "extractedPoints": ["only if steps/comparison/list exists in script"]
    }
  ]
}

Segments:
${JSON.stringify(condensedSegments)}`;

  const parsed = await callDirectorLLM(prompt, systemPrompt);
  const rawScenes = Array.isArray(parsed?.scenes) ? (parsed.scenes as Array<Record<string, unknown>>) : [];
  const byIndex = new Map<number, Record<string, unknown>>();
  for (const item of rawScenes) {
    if (typeof item?.sceneIndex === 'number') {
      byIndex.set(item.sceneIndex, item);
    }
  }

  let fallbackCount = 0;
  const intents: DirectorSceneIntent[] = segments.map((seg) => {
    const ai = byIndex.get(seg.sceneIndex);
    if (!ai) {
      fallbackCount += 1;
      return buildDeterministicIntent(seg, segments.length, defaultPacing);
    }
    const visualIntent = normalizeVisualIntent(ai.visualIntent, seg.sceneIndex === 0 ? 'hook' : 'concept');
    const graphicHintRaw = String(ai.graphicTypeHint || 'none').toLowerCase();
    const graphicTypeHint = (['stat', 'comparison', 'steps', 'chart', 'quote', 'icon', 'none'].includes(graphicHintRaw)
      ? graphicHintRaw
      : 'none') as DirectorSceneIntent['graphicTypeHint'];
    const sfxRaw = String(ai.sfxMoment || 'none').toLowerCase();
    const sfxMoment = (['hook', 'transition', 'stat', 'reveal', 'cta', 'none'].includes(sfxRaw)
      ? sfxRaw
      : 'none') as DirectorSceneIntent['sfxMoment'];

    return {
      sceneIndex: seg.sceneIndex,
      narrativeBeat: normalizeBeat(ai.narrativeBeat, seg.sceneIndex, segments.length),
      emotion: normalizeEmotion(ai.emotion, 'curious'),
      pacing: normalizePacing(ai.pacing, defaultPacing),
      visualIntent,
      headingHint: String(ai.headingHint || '').trim() || `SCENE ${seg.sceneIndex + 1}`,
      supportingHint: ai.supportingHint ? String(ai.supportingHint).trim() : undefined,
      visualSearchQuery: ai.visualSearchQuery ? String(ai.visualSearchQuery).trim() : undefined,
      needsPhoto: Boolean(ai.needsPhoto),
      needsVideoClip: Boolean(ai.needsVideoClip),
      needsGraphicOrChart: Boolean(ai.needsGraphicOrChart) || graphicTypeHint !== 'none',
      graphicTypeHint,
      sfxMoment,
      extractedPoints: Array.isArray(ai.extractedPoints)
        ? ai.extractedPoints.map((p) => String(p).trim()).filter(Boolean).slice(0, 4)
        : undefined,
    };
  });

  return {
    globalMood: normalizeEmotion(parsed?.globalMood, intents[0]?.emotion || 'curious'),
    intents,
    llmCallsUsed: parsed ? 1 : 0,
    fallbackCount,
  };
}

/**
 * Rare selective AI retry for a single scene when QC flags a severe semantic mismatch.
 */
export async function retrySingleSceneIntent(
  seg: DirectorSegmentInput,
  reason: string,
  defaultPacing: VideoPacing
): Promise<DirectorSceneIntent | null> {
  const prompt = `Re-plan creative intent for Scene #${seg.sceneIndex} because QC flagged: "${reason}".
Narration: "${seg.text}"
Respond with JSON for one scene: { "narrativeBeat": "...", "emotion": "...", "pacing": "${defaultPacing}", "visualIntent": "...", "headingHint": "...", "visualSearchQuery": "...", "needsPhoto": true, "needsGraphicOrChart": false, "graphicTypeHint": "none", "sfxMoment": "transition" }`;
  const parsed = await callDirectorLLM(
    prompt,
    'You are a Video Creative Director fixing one scene intent. Output valid JSON only. Never output URLs or asset IDs.'
  );
  if (!parsed) return null;

  return {
    sceneIndex: seg.sceneIndex,
    narrativeBeat: normalizeBeat(parsed.narrativeBeat, seg.sceneIndex, 10),
    emotion: normalizeEmotion(parsed.emotion, 'curious'),
    pacing: normalizePacing(parsed.pacing, defaultPacing),
    visualIntent: normalizeVisualIntent(parsed.visualIntent, 'concept'),
    headingHint: String(parsed.headingHint || '').trim() || `SCENE ${seg.sceneIndex + 1}`,
    visualSearchQuery: parsed.visualSearchQuery ? String(parsed.visualSearchQuery).trim() : undefined,
    needsPhoto: Boolean(parsed.needsPhoto),
    needsVideoClip: Boolean(parsed.needsVideoClip),
    needsGraphicOrChart: Boolean(parsed.needsGraphicOrChart),
    graphicTypeHint: 'none',
    sfxMoment: 'transition',
  };
}
