import type { SceneBlueprintItem } from '@/services/ai/sceneBlueprintTypes';
import { searchS3AssetCatalog } from '@/services/ai/assetCatalogMatcher';
import type { QualityInspectionResult, ScenePatchAction } from '@/services/workforce/types';

/**
 * AI Quality Improvement Agent (Faceless 16:9 Team)
 * Performs surgical scene-level patches based on Render Inspector defects
 * rather than regenerating the entire video.
 */
export function runFaceless16x9ImprovementAgent(params: {
  scenes: SceneBlueprintItem[];
  brollUrls: Record<number, string>;
  inspection: QualityInspectionResult;
  usedAssetUrls: string[];
}): {
  patchedScenes: SceneBlueprintItem[];
  patchedBrollUrls: Record<number, string>;
  patchesApplied: ScenePatchAction[];
} {
  const patchedScenes = params.scenes.map((s) => ({ ...s }));
  const patchedBrollUrls: Record<number, string> = { ...params.brollUrls };
  const patchesApplied: ScenePatchAction[] = [];
  const usedSet = new Set(params.usedAssetUrls);

  for (const defect of params.inspection.defects) {
    const idx = patchedScenes.findIndex((s, i) => (Number(s.sceneNumber) || i + 1) === defect.sceneNumber);
    if (idx === -1) continue;

    const target = patchedScenes[idx];
    const sceneNum = Number(target.sceneNumber) || idx + 1;

    if (defect.category === 'clipped_text') {
      const oldHeading = String(target.heading || '');
      const trimmedHeading = oldHeading.length > 48 ? `${oldHeading.slice(0, 45).trim()}...` : oldHeading;
      const oldSupport = String(target.supportingText || '');
      const trimmedSupport = oldSupport.length > 95 ? `${oldSupport.slice(0, 92).trim()}...` : oldSupport;
      target.heading = trimmedHeading;
      target.supportingText = trimmedSupport;
      patchesApplied.push({
        sceneNumber: sceneNum,
        action: 'shorten_copy',
        reason: defect.description,
        updatedFields: { heading: trimmedHeading, supportingText: trimmedSupport },
      });
    } else if (defect.category === 'visual_mismatch' || defect.category === 'blank_or_black_frame') {
      const query = `${target.heading || ''} ${target.supportingText || ''}`.trim();
      const candidates = searchS3AssetCatalog(query, { aspectRatio: '16:9', maxResults: 8 });
      const fresh = candidates.find((c) => !usedSet.has(c.url));
      if (fresh) {
        usedSet.add(fresh.url);
        target.assetUrl = fresh.url;
        patchedBrollUrls[sceneNum] = fresh.url;
        patchesApplied.push({
          sceneNumber: sceneNum,
          action: 'replace_asset',
          reason: defect.description,
          updatedFields: { assetUrl: fresh.url },
        });
      }
    } else if (defect.category === 'repetitive_layout') {
      const fallbackLayout = target.layoutType === 'card_concept' ? 'split_screen' : 'card_concept';
      target.layoutType = fallbackLayout;
      patchesApplied.push({
        sceneNumber: sceneNum,
        action: 'swap_layout',
        reason: defect.description,
        updatedFields: { layoutType: fallbackLayout },
      });
    }
  }

  return {
    patchedScenes,
    patchedBrollUrls,
    patchesApplied,
  };
}
