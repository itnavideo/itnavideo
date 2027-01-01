import { SVG_ASSET_REGISTRY, type SvgAssetDef, type SvgCategory } from './elements/registry';
import { listApprovedMicroTemplates } from './scenes/microTemplateRegistry';
import type { MicroTemplateDefinition } from './scenes/types';
import {
  REMOTION_COMPONENT_REGISTRY,
  type VideoComponentMeta,
} from '@/svg-hub/charts/registry';

export type SvgGroup = 'elements' | 'scenes' | 'charts-diagrams' | 'shared-graphics';

export interface UnifiedSvgItem {
  id: string;
  name: string;
  group: SvgGroup;
  category: string;
  tags: string[];
  score: number;
}

export interface SvgInventorySummary {
  totalSvgs: number;
  elementsCount: number;
  scenesCount: number;
  chartsDiagramsCount: number;
  sharedGraphicsCount: number;
}

const SHARED_SVG_GRAPHICS_CATALOG: Array<{
  id: string;
  name: string;
  category: string;
  tags: string[];
}> = [
  { id: 'shared-data-charts', name: 'Data Charts SVG', category: 'charts', tags: ['chart', 'bar', 'line', 'data', 'analytics'] },
  { id: 'shared-editorial-cards', name: 'Editorial Cards SVG', category: 'editorial', tags: ['editorial', 'card', 'quote', 'callout', 'news'] },
  { id: 'shared-handwriting-highlight', name: 'Handwriting Highlight SVG', category: 'highlights', tags: ['handwriting', 'circle', 'underline', 'marker', 'emphasis'] },
  { id: 'shared-rotating-globe', name: 'Rotating Globe SVG', category: 'geography', tags: ['globe', 'world', 'earth', 'global', 'geography'] },
  { id: 'shared-watercolor-map', name: 'Watercolor Map SVG', category: 'geography', tags: ['map', 'country', 'region', 'location', 'geography'] },
  { id: 'shared-storytelling-frames', name: 'Storytelling Frames SVG', category: 'editorial', tags: ['story', 'frame', 'narrative', 'scene', 'card'] },
  { id: 'shared-vector-drawing-icon', name: 'Vector Drawing Icon SVG', category: 'icons', tags: ['vector', 'icon', 'illustration', 'drawing'] },
  { id: 'shared-curved-roadmap', name: 'Curved Roadmap Infographic SVG', category: 'diagrams', tags: ['roadmap', 'journey', 'milestone', 'path', 'timeline'] },
  { id: 'shared-circular-org-chart', name: 'Circular Org Chart SVG', category: 'diagrams', tags: ['org', 'hierarchy', 'team', 'circle', 'diagram'] },
  { id: 'shared-horizontal-shelves', name: 'Horizontal Shelves Infographic SVG', category: 'infographics', tags: ['shelves', 'list', 'pillars', 'steps', 'grid'] },
  { id: 'shared-scorecard-dashboard', name: 'Scorecard Dashboard SVG', category: 'infographics', tags: ['scorecard', 'kpi', 'metrics', 'dashboard', 'stats'] },
  { id: 'shared-mission-vision', name: 'Mission & Vision Infographic SVG', category: 'infographics', tags: ['mission', 'vision', 'goals', 'values', 'strategy'] },
  { id: 'shared-table-of-contents', name: 'Table of Contents Infographic SVG', category: 'infographics', tags: ['toc', 'chapters', 'agenda', 'outline', 'list'] },
  { id: 'shared-medical-infographic', name: 'Medical Infographic SVG', category: 'infographics', tags: ['health', 'medical', 'biology', 'science'] },
];

/**
 * SvgEmployee — single unified AI Employee for managing & selecting all SVGs
 * (elements, animated scene SVGs, chart/diagram SVGs, and shared graphic SVGs) from one place.
 */
export const SvgEmployee = {
  getSvgSummary(): SvgInventorySummary {
    const elementsCount = SVG_ASSET_REGISTRY.length;
    const scenesCount = listApprovedMicroTemplates().length;
    const chartsDiagramsCount = REMOTION_COMPONENT_REGISTRY.length;
    const sharedGraphicsCount = SHARED_SVG_GRAPHICS_CATALOG.length;
    return {
      totalSvgs: elementsCount + scenesCount + chartsDiagramsCount + sharedGraphicsCount,
      elementsCount,
      scenesCount,
      chartsDiagramsCount,
      sharedGraphicsCount,
    };
  },

  searchSvgs(
    query: string,
    options?: { groups?: SvgGroup[]; limit?: number }
  ): UnifiedSvgItem[] {
    const groups = options?.groups ?? ['elements', 'scenes', 'charts-diagrams', 'shared-graphics'];
    const limit = options?.limit ?? 24;
    const tokens = query
      .toLowerCase()
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const scoreText = (fields: string[]): number => {
      if (tokens.length === 0) return 1;
      const joined = fields.join(' ').toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (joined.includes(token)) score += 1;
      }
      return score;
    };

    const results: UnifiedSvgItem[] = [];

    if (groups.includes('elements')) {
      for (const svg of SVG_ASSET_REGISTRY) {
        const score = scoreText([svg.id, svg.name, svg.category, ...svg.keywords]);
        if (score > 0) {
          results.push({
            id: svg.id,
            name: svg.name,
            group: 'elements',
            category: svg.category,
            tags: svg.keywords,
            score,
          });
        }
      }
    }

    if (groups.includes('scenes')) {
      for (const tpl of listApprovedMicroTemplates()) {
        const cat = tpl.category || 'general';
        const score = scoreText([tpl.id, tpl.name, cat, tpl.description || '']);
        if (score > 0) {
          results.push({
            id: tpl.id,
            name: tpl.name,
            group: 'scenes',
            category: cat,
            tags: [cat],
            score,
          });
        }
      }
    }

    if (groups.includes('charts-diagrams')) {
      for (const comp of REMOTION_COMPONENT_REGISTRY) {
        const score = scoreText([comp.id, comp.name, comp.category, comp.description, ...comp.tags]);
        if (score > 0) {
          results.push({
            id: comp.id,
            name: comp.name,
            group: 'charts-diagrams',
            category: comp.category,
            tags: comp.tags,
            score,
          });
        }
      }
    }

    if (groups.includes('shared-graphics')) {
      for (const g of SHARED_SVG_GRAPHICS_CATALOG) {
        const score = scoreText([g.id, g.name, g.category, ...g.tags]);
        if (score > 0) {
          results.push({
            id: g.id,
            name: g.name,
            group: 'shared-graphics',
            category: g.category,
            tags: g.tags,
            score,
          });
        }
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, limit);
  },

  pickSvgForScene(
    narrationOrBeat: string,
    preferGroups: SvgGroup[] = ['scenes', 'elements', 'charts-diagrams']
  ): UnifiedSvgItem | null {
    const matches = this.searchSvgs(narrationOrBeat, { groups: preferGroups, limit: 1 });
    return matches[0] ?? null;
  },

  getElementSvgById(id: string): SvgAssetDef | undefined {
    return SVG_ASSET_REGISTRY.find((s) => s.id === id);
  },
};

export {
  SVG_ASSET_REGISTRY,
  listApprovedMicroTemplates,
  REMOTION_COMPONENT_REGISTRY,
  type SvgAssetDef,
  type SvgCategory,
  type MicroTemplateDefinition,
  type VideoComponentMeta,
};

