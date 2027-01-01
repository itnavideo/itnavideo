import { callWorkforceJson } from '@/services/workforce/modelRouter';
import { getStudioProfile } from '@/services/workforce/studioProfiles';
import type { CreativeBrief } from '@/services/workforce/types';

/**
 * AI Creative Director (Faceless 16:9 Team)
 * Authors a bespoke Creative Brief & Visual Bible for each 16:9 video,
 * replacing generic default themes and modulo patterns.
 */
export async function runFaceless16x9CreativeDirector(params: {
  topicTitle: string;
  transcript: string;
  durationSeconds: number;
  brandMemory?: Record<string, unknown>;
  userBackgroundTheme?: string;
}): Promise<CreativeBrief> {
  const profile = getStudioProfile('facelessVideo');

  const fallbackBrief: CreativeBrief = {
    topicSummary: params.topicTitle || params.transcript.slice(0, 140),
    targetAudience: 'Curious professionals and lifelong learners on YouTube',
    narrativeTone: 'documentary',
    visualDirection: 'Editorial 16:9 storytelling with varied visual weight, clear data callouts, and high-contrast focal imagery.',
    colorMood: 'clean-studio',
    recommendedBackgroundTheme:
      params.userBackgroundTheme && profile.allowedBackgroundThemes.includes(params.userBackgroundTheme)
        ? params.userBackgroundTheme
        : 'studio-white',
    recommendedVisualTheme: 'editorial-clean',
    typographyPairing: {
      headingFont: 'Plus Jakarta Sans',
      bodyFont: 'Inter',
      accentFont: 'Caveat',
    },
    pacingStrategy: params.durationSeconds > 120 ? 'building-tension' : 'fast-hook-steady-body',
    cameraGrammar: ['slow-push-in', 'editorial-cut', 'split-reveal'],
    visualMotifs: ['clean-data-cards', 'editorial-photography', 'process-diagrams'],
    avoidPatterns: ['consecutive-identical-layouts', 'modulo-transition-cycling', 'reused-broll'],
  };

  const memoryContext =
    params.brandMemory && Object.keys(params.brandMemory).length > 0
      ? `Creator Brand Memory: ${JSON.stringify(params.brandMemory).slice(0, 600)}`
      : 'No prior creator brand preferences saved.';

  const aiBrief = await callWorkforceJson<Partial<CreativeBrief>>({
    systemInstruction:
      'You are the AI Creative Director for a premium 16:9 Faceless Video production studio. Your job is to prevent generic, repetitive, template-looking videos by creating a cohesive, topic-specific Creative Brief & Visual Bible.',
    prompt: `Topic: "${params.topicTitle || 'Untitled'}"
Duration: ${params.durationSeconds}s
Transcript excerpt: "${params.transcript.slice(0, 1600)}"
${memoryContext}
Allowed background themes: ${profile.allowedBackgroundThemes.join(', ')}
Allowed visual themes: ${profile.allowedVisualThemes.join(', ')}

Return a JSON object matching:
{
  "topicSummary": string,
  "targetAudience": string,
  "narrativeTone": "authoritative" | "cinematic" | "documentary" | "energetic" | "analytical" | "storytelling",
  "visualDirection": string,
  "colorMood": "editorial-dark" | "clean-studio" | "warm-documentary" | "high-contrast-tech" | "modern-saas",
  "recommendedBackgroundTheme": one of allowed background themes,
  "recommendedVisualTheme": one of allowed visual themes,
  "typographyPairing": { "headingFont": string, "bodyFont": string, "accentFont": string },
  "pacingStrategy": "fast-hook-steady-body" | "building-tension" | "rapid-explainer" | "calm-deep-dive",
  "cameraGrammar": string[],
  "visualMotifs": string[],
  "avoidPatterns": string[]
}`,
    temperature: 0.45,
  });

  if (!aiBrief) return fallbackBrief;

  return {
    ...fallbackBrief,
    ...aiBrief,
    recommendedBackgroundTheme: profile.allowedBackgroundThemes.includes(String(aiBrief.recommendedBackgroundTheme))
      ? String(aiBrief.recommendedBackgroundTheme)
      : fallbackBrief.recommendedBackgroundTheme,
    recommendedVisualTheme: profile.allowedVisualThemes.includes(String(aiBrief.recommendedVisualTheme))
      ? String(aiBrief.recommendedVisualTheme)
      : fallbackBrief.recommendedVisualTheme,
    typographyPairing: {
      headingFont: aiBrief.typographyPairing?.headingFont || fallbackBrief.typographyPairing.headingFont,
      bodyFont: aiBrief.typographyPairing?.bodyFont || fallbackBrief.typographyPairing.bodyFont,
      accentFont: aiBrief.typographyPairing?.accentFont || fallbackBrief.typographyPairing.accentFont,
    },
  };
}

