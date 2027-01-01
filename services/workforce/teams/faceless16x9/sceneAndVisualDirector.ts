import type { SceneBlueprintItem, VisualLayoutType } from '@/services/ai/sceneBlueprintTypes';
import { searchS3AssetCatalog } from '@/services/ai/assetCatalogMatcher';
import { rerankAssetsWithVoyage } from '@/services/ai/voyageAssetReranker';
import { callWorkforceJson } from '@/services/workforce/modelRouter';
import type { CreativeBrief, RunScratchpad } from '@/services/workforce/types';
import { SvgEmployee } from '@/svg-hub';

const DIVERSE_16X9_LAYOUT_POOL: VisualLayoutType[] = [
  'full_bleed_visual',
  'split_screen',
  'stat_card',
  'horizontal_process',
  'comparison',
  'timeline',
  'checklist',
  'quote',
  'workflow',
  'roadmap',
  'scorecard_dashboard',
  'card_concept',
];

interface AiSceneDirectionItem {
  sceneNumber: number;
  layoutType?: VisualLayoutType;
  visualApproach?: 'cinematic_broll' | 'editorial_split' | 'data_focal' | 'svg_explainer';
  brollSearchQuery?: string;
  svgConcept?: string;
  focalPoint?: { xPct: number; yPct: number };
  heading?: string;
}

const ALLOWED_DIRECTED_LAYOUTS = new Set<VisualLayoutType>(DIVERSE_16X9_LAYOUT_POOL);

const TEXT_ONLY_PPT_LAYOUTS = new Set<VisualLayoutType>([
  'big_typography',
  'fullscreen_statement',
  'supporting_note',
]);

function isSuspiciousPlaceholderAsset(urlOrTitle: string): boolean {
  return /checkerboard|transparent[-_ ]?grid|fake[-_ ]?png|placeholder/i.test(urlOrTitle);
}

function cleanCompleteCopy(raw?: string): string | undefined {
  if (!raw) return raw;
  const trimmed = raw.trim().replace(/\.{3,}$/, '').trim();
  return trimmed || undefined;
}

/**
 * AI Scene & Visual Research Director (Faceless 16:9 Team)
 * Eliminates consecutive layout repetition, bare PPT text-only slides,
 * truncated ellipsis copy, and duplicate/placeholder B-roll URLs.
 */
export async function runFaceless16x9SceneAndVisualDirector(params: {
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  creativeBrief: CreativeBrief;
  scratchpad: RunScratchpad;
}): Promise<{
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  diversityScore: number;
}> {
  const updatedScenes: SceneBlueprintItem[] = [];
  const updatedBrollUrls: Record<number, string> = { ...params.brollUrls };

  // Ask the AI Scene & Visual Director to direct every scene based on the Creative Brief (avoiding PowerPoint slide repetition)
  const sceneSummaries = params.scenes.map((s, idx) => ({
    sceneNumber: Number(s.sceneNumber) || idx + 1,
    sceneType: s.sceneType || 'explanation',
    duration: s.duration,
    heading: s.heading || '',
    supportingText: s.supportingText || '',
    narration: (s.narrationSegment?.text || '').slice(0, 220),
    currentLayout: s.layoutType,
  }));

  const aiDirection = await callWorkforceJson<{ scenes?: AiSceneDirectionItem[] }>({
    systemInstruction: `You are an elite 16:9 Documentary & YouTube Visual Director.
Your mission is to make the video look like a professionally directed film/documentary — NOT a repetitive PowerPoint slide deck.
Creative Brief:
- Tone: ${params.creativeBrief.narrativeTone}
- Visual Direction: ${params.creativeBrief.visualDirection}
- Visual Motifs: ${params.creativeBrief.visualMotifs.join(', ')}
- Pacing: ${params.creativeBrief.pacingStrategy}
- Avoid: ${params.creativeBrief.avoidPatterns.join(', ')}

Rules:
1. NEVER use the same layoutType on two consecutive scenes.
2. Favor cinematic, varied visual approaches ("full_bleed_visual", "split_screen", "stat_card", "comparison", "timeline", "quote", "horizontal_process", "checklist") over generic "card_concept" slides.
3. For each scene, write a concrete, filmable "brollSearchQuery" (3-6 descriptive words of a real visual/photo/video, not abstract buzzwords).
4. Set "visualApproach": "cinematic_broll" (full-bleed visual with kinetic text), "editorial_split" (asymmetrical editorial composition), "data_focal" (metric/chart/comparison), or "svg_explainer" (custom diagram centerpiece).
5. Optionally tighten "heading" (max 52 chars, punchy, no trailing "...").`,
    prompt: `Direct these ${sceneSummaries.length} scenes:\n${JSON.stringify(sceneSummaries)}\n\nReturn JSON: { "scenes": [{ "sceneNumber": number, "layoutType": string, "visualApproach": string, "brollSearchQuery": string, "svgConcept": string, "focalPoint": { "xPct": number, "yPct": number }, "heading": string }] }`,
    temperature: 0.45,
    maxOutputTokens: 3200,
  });

  const aiBySceneNum = new Map<number, AiSceneDirectionItem>();
  if (Array.isArray(aiDirection?.scenes)) {
    for (const item of aiDirection.scenes) {
      if (item && Number.isFinite(Number(item.sceneNumber))) {
        aiBySceneNum.set(Number(item.sceneNumber), item);
      }
    }
  }

  for (let i = 0; i < params.scenes.length; i++) {
    const scene = { ...params.scenes[i] } as SceneBlueprintItem & {
      visualApproach?: string;
    };
    const sceneNum = Number(scene.sceneNumber) || i + 1;
    const directed = aiBySceneNum.get(sceneNum);
    const prevLayout = i > 0 ? updatedScenes[i - 1].layoutType : undefined;
    const prevPrevLayout = i > 1 ? updatedScenes[i - 2].layoutType : undefined;

    if (directed?.heading) {
      scene.heading = cleanCompleteCopy(directed.heading) || scene.heading;
    }
    // Clean truncated PPT-like ellipsis from headings & supporting text
    if (scene.heading) scene.heading = cleanCompleteCopy(scene.heading) || scene.heading;
    if (scene.supportingText) scene.supportingText = cleanCompleteCopy(scene.supportingText) || '';

    // 1. Apply AI-directed layout (with anti-repetition & anti-PPT guardrails)
    let chosenLayout: VisualLayoutType =
      directed?.layoutType && ALLOWED_DIRECTED_LAYOUTS.has(directed.layoutType)
        ? directed.layoutType
        : scene.layoutType;
    const isBareTextSlide = TEXT_ONLY_PPT_LAYOUTS.has(chosenLayout);
    const prevWasBareText = prevLayout ? TEXT_ONLY_PPT_LAYOUTS.has(prevLayout) : false;

    if (
      (isBareTextSlide && (i > 0 || prevWasBareText)) ||
      chosenLayout === prevLayout ||
      (prevPrevLayout && chosenLayout === prevPrevLayout) ||
      (!directed?.layoutType && chosenLayout === 'card_concept')
    ) {
      const candidates = DIVERSE_16X9_LAYOUT_POOL.filter(
        (l) => l !== prevLayout && l !== prevPrevLayout && !params.scratchpad.usedLayouts.slice(-3).includes(l)
      );
      if (candidates.length > 0) {
        const text = `${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`.toLowerCase();
        if (/\d+%|\$\d+|\d+x|\bscore\b|\brate\b|\bgrowth\b/.test(text) && candidates.includes('stat_card')) {
          chosenLayout = 'stat_card';
        } else if (/\bvs\b|compare|versus|difference|better than|pros|cons|instead of/.test(text) && candidates.includes('comparison')) {
          chosenLayout = 'comparison';
        } else if (/roadmap|journey|milestone|year|timeline|history/.test(text) && candidates.includes('timeline')) {
          chosenLayout = 'timeline';
        } else if (/step|first|then|finally|process|how to|workflow/.test(text) && candidates.includes('horizontal_process')) {
          chosenLayout = 'horizontal_process';
        } else if (/checklist|rules|habits|list|mistakes|avoid/.test(text) && candidates.includes('checklist')) {
          chosenLayout = 'checklist';
        } else if (/quote|said|law|principle|rule/.test(text) && candidates.includes('quote')) {
          chosenLayout = 'quote';
        } else {
          chosenLayout = candidates[i % candidates.length];
        }
      }
    }
    scene.layoutType = chosenLayout;
    if (directed?.visualApproach) {
      scene.visualApproach = directed.visualApproach;
    }
    if (directed?.focalPoint && Number.isFinite(directed.focalPoint.xPct) && Number.isFinite(directed.focalPoint.yPct)) {
      scene.cinematography = {
        ...(scene.cinematography || {}),
        focalPoint: {
          xPct: Math.max(15, Math.min(85, directed.focalPoint.xPct)),
          yPct: Math.max(15, Math.min(85, directed.focalPoint.yPct)),
        },
      };
    }
    params.scratchpad.usedLayouts.push(chosenLayout);

    // 1b. Attach a unique, script-matched curated SVG from SvgEmployee
    const svgQuery = `${directed?.svgConcept || ''} ${scene.heading || ''} ${scene.supportingText || ''} ${scene.narrationSegment?.text || ''}`.trim();
    const svgCandidates = SvgEmployee.searchSvgs(svgQuery, { groups: ['elements'], limit: 10 });
    const freshSvg = svgCandidates.find((c) => !params.scratchpad.usedComponentIds.includes(c.id)) || svgCandidates[0];
    if (freshSvg) {
      params.scratchpad.usedComponentIds.push(freshSvg.id);
      if (scene.graphicPlan) {
        scene.graphicPlan = { ...scene.graphicPlan, svgAssetId: freshSvg.id };
      } else {
        scene.graphicPlan = {
          kind: 'concept',
          title: scene.heading || 'Key insight',
          sourceText: scene.narrationSegment?.text || scene.supportingText || '',
          items: [{ label: scene.heading || 'Key insight' }],
          svgAssetId: freshSvg.id,
        };
      }
    }

    // 2. Enforce zero asset URL duplication & re-search using AI's specific brollSearchQuery when missing/duplicate/bad
    const currentUrl = updatedBrollUrls[sceneNum] || scene.assetUrl || '';
    const isDuplicateOrBadAsset =
      (currentUrl && params.scratchpad.usedAssetUrls.includes(currentUrl)) ||
      (currentUrl && isSuspiciousPlaceholderAsset(currentUrl));

    if (!currentUrl || isDuplicateOrBadAsset || directed?.brollSearchQuery) {
      const query = `${directed?.brollSearchQuery || ''} ${scene.heading || ''} ${params.creativeBrief.topicSummary}`.trim();
      const lexicalCandidates = searchS3AssetCatalog(query, { aspectRatio: '16:9', maxResults: 12 });
      const reranked = await rerankAssetsWithVoyage(query, lexicalCandidates, 8);
      const freshAsset = reranked.find(
        (a) =>
          !params.scratchpad.usedAssetUrls.includes(a.url) &&
          !isSuspiciousPlaceholderAsset(`${a.title} ${a.url}`)
      );
      if (freshAsset && (!currentUrl || isDuplicateOrBadAsset || Boolean(directed?.brollSearchQuery))) {
        updatedBrollUrls[sceneNum] = freshAsset.url;
        scene.assetUrl = freshAsset.url;
        params.scratchpad.usedAssetUrls.push(freshAsset.url);
      } else if (currentUrl && !isDuplicateOrBadAsset) {
        params.scratchpad.usedAssetUrls.push(currentUrl);
      }
    } else if (currentUrl) {
      params.scratchpad.usedAssetUrls.push(currentUrl);
    }

    updatedScenes.push(scene);
  }

  const uniqueLayouts = new Set(updatedScenes.map((s) => s.layoutType)).size;
  const diversityScore =
    updatedScenes.length > 0 ? Math.min(100, Math.round((uniqueLayouts / Math.min(updatedScenes.length, 8)) * 100)) : 100;

  return {
    scenes: updatedScenes,
    brollUrls: updatedBrollUrls,
    diversityScore,
  };
}
