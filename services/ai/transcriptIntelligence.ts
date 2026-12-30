/**
 * Shared Transcript Intelligence Layer (Zero Prompt Dependence)
 * Reusable across Faceless 16:9, Whiteboard 9:16, and all other Itnavideo studios.
 *
 * Extracts deterministic narrative signals directly from the user's spoken transcript:
 *   1. Topic Domain (education-school, business-finance, fitness-health, creator-media, technology-ai, science-nature, general)
 *   2. Narrative Arc (problem_solution, cause_effect, comparison, steps, stat_proof, story)
 *   3. Real Numeric Claims (never fabricated)
 *   4. Emotional Tone & Semantic Color (#DC2626 warning, #059669 positive, #EA580C keyword)
 *   5. Concrete Visual Keywords
 */

export type TranscriptDomain =
  | 'education-school'
  | 'business-finance'
  | 'fitness-health'
  | 'creator-media'
  | 'technology-ai'
  | 'science-nature'
  | 'general';

export type NarrativeArc =
  | 'problem_solution'
  | 'cause_effect'
  | 'comparison'
  | 'steps'
  | 'stat_proof'
  | 'story';

export type EmotionalTone = 'warning' | 'positive' | 'neutral';

export interface TranscriptSignals {
  domain: TranscriptDomain;
  narrativeArc: NarrativeArc;
  emotion: EmotionalTone;
  semanticColor: '#DC2626' | '#059669' | '#EA580C';
  realMetrics: string[];
  keywords: string[];
  isContrast: boolean;
  isSequentialSteps: boolean;
}

export function detectTranscriptDomain(text: string): TranscriptDomain {
  const lower = (text || '').toLowerCase();
  if (/\b(school|college|student|study|studying|exam|homework|teacher|classroom|university|degree|book|notes|lecture)\b/.test(lower)) {
    return 'education-school';
  }
  if (/\b(money|save|saving|savings|bank|invest|investment|compound|debt|tax|taxes|salary|business|office|company|startup|profit|market|wealth|budget)\b/.test(lower)) {
    return 'business-finance';
  }
  if (/\b(gym|workout|fitness|muscle|protein|barbell|dumbbell|run|running|health|sleep|water|diet|doctor|heart|lungs|meditation|stress)\b/.test(lower)) {
    return 'fitness-health';
  }
  if (/\b(youtube|video|podcast|camera|creator|thumbnail|editing|social media|influencer|stream|mic|microphone|subscriber)\b/.test(lower)) {
    return 'creator-media';
  }
  if (/\b(ai|robot|code|software|cloud|server|cyber|automation|tech|laptop|digital|internet|database|algorithm)\b/.test(lower)) {
    return 'technology-ai';
  }
  if (/\b(science|atom|dna|space|planet|earth|water cycle|plant|nature|solar|wind|microscope|biology|physics|photosynthesis)\b/.test(lower)) {
    return 'science-nature';
  }
  return 'general';
}

export function extractRealMetrics(text: string): string[] {
  const matches = (text || '').match(/(?:[$€£₹]\s*\d[\d,.]*(?:\s*[kmbKMB])?|\b\d+(?:\.\d+)?\s*(?:%|percent|x|times|crore|lakh|million|billion)\b)/gi);
  return matches ? Array.from(new Set(matches.map((m) => m.trim()))) : [];
}

export function detectEmotionalTone(
  text: string,
  roleHint?: string
): { emotion: EmotionalTone; semanticColor: '#DC2626' | '#059669' | '#EA580C' } {
  const lower = (text || '').toLowerCase();
  if (
    /\b(risk|mistake|mistakes|warning|stress|anxiety|debt|trap|fail|failure|lose|loss|problem|avoid|wrong|danger|burnout|emergency|emergencies|crisis|bad|waste)\b/.test(lower)
  ) {
    return { emotion: 'warning', semanticColor: '#DC2626' };
  }
  if (
    /\b(save|saving|savings|growth|grow|success|win|wins|benefit|benefits|freedom|peace|profit|achieve|healthy|improve|solution|mastery|clarity|wealth|fast|better)\b/.test(lower)
  ) {
    return { emotion: 'positive', semanticColor: '#059669' };
  }
  if (roleHint === 'problem') return { emotion: 'warning', semanticColor: '#DC2626' };
  if (roleHint === 'cta') return { emotion: 'positive', semanticColor: '#059669' };
  return { emotion: 'neutral', semanticColor: '#EA580C' };
}

export function extractTranscriptSignals(
  text: string,
  options?: { fullTranscript?: string; roleHint?: string }
): TranscriptSignals {
  const clean = (text || '').trim();
  const lower = clean.toLowerCase();
  const domain = detectTranscriptDomain(`${clean} ${options?.fullTranscript || ''}`);
  const realMetrics = extractRealMetrics(clean);
  const { emotion, semanticColor } = detectEmotionalTone(clean, options?.roleHint);

  const isContrast = /\b(vs|versus|instead of|compared to|difference|better than|rather than|before|after|traditionally)\b/.test(lower);
  const isSequentialSteps = /\b(step\s*\d+|first|second|third|next|then|finally|phase|method|checklist)\b/.test(lower);
  const isCauseEffect = /\b(because|therefore|as a result|leads to|causes|so that|which means)\b/.test(lower);
  const isProblemSolution = /\b(problem|struggle|issue|challenge|fix|solve|solution|instead)\b/.test(lower);

  let narrativeArc: NarrativeArc = 'story';
  if (realMetrics.length > 0) narrativeArc = 'stat_proof';
  else if (isContrast) narrativeArc = 'comparison';
  else if (isSequentialSteps) narrativeArc = 'steps';
  else if (isProblemSolution) narrativeArc = 'problem_solution';
  else if (isCauseEffect) narrativeArc = 'cause_effect';

  const stopWords = new Set([
    'with', 'from', 'that', 'this', 'have', 'been', 'they', 'will', 'what', 'when',
    'your', 'more', 'some', 'also', 'there', 'their', 'about', 'into', 'just', 'then',
  ]);
  const keywords = Array.from(
    new Set(
      clean
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .map((w) => w.trim())
        .filter((w) => w.length >= 4 && !stopWords.has(w.toLowerCase()))
    )
  ).slice(0, 6);

  return {
    domain,
    narrativeArc,
    emotion,
    semanticColor,
    realMetrics,
    keywords,
    isContrast,
    isSequentialSteps,
  };
}

