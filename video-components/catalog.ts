/**
 * Visual Library — Curated Visual Storytelling & Motion Asset Catalog
 *
 * Status: Ongoing upgrade (not finished). Add vetted assets here instead of
 * ad-hoc/random SVGs or scattered files.
 *
 * Categories:
 *   - lottie/           Curated Lottie (.json) animations
 *   - icons/            Curated vector icon specs (unified stroke weight)
 *   - maps/             Map styles, route templates, coordinate presets
 *   - motion-graphics/  Canvas/FFmpeg graphic recipes (lower-thirds, stats, splits)
 *   - b-roll/           Curated B-roll references (S3/CDN keys — no binary bloat)
 */

export type VisualLibraryCategory =
  | 'lottie'
  | 'icons'
  | 'maps'
  | 'motion-graphics'
  | 'b-roll';

export type VisualLibraryStatus = 'ready' | 'planned' | 'needs-review';

export interface VisualLibraryItem {
  id: string;
  label: string;
  category: VisualLibraryCategory;
  /** Semantic tags used by scene planners and rerankers */
  tags: readonly string[];
  /** Relative path, module key, or S3/CDN reference */
  sourceRef: string;
  /** Unified style metadata so every video looks like one studio made it */
  strokeWeightPx?: number;
  aspectRatios: readonly ('16:9' | '9:16')[];
  status: VisualLibraryStatus;
  notes?: string;
}

export const VISUAL_LIBRARY_FOLDERS: Record<VisualLibraryCategory, string> = {
  lottie: 'Visual Library/lottie',
  icons: 'Visual Library/icons',
  maps: 'Visual Library/maps',
  'motion-graphics': 'Visual Library/motion-graphics',
  'b-roll': 'Visual Library/b-roll',
} as const;

export const VISUAL_LIBRARY_CATALOG: readonly VisualLibraryItem[] = [
  {
    id: 'mg-lower-third-documentary',
    label: 'Documentary Clean Lower-Third',
    category: 'motion-graphics',
    tags: ['lower-third', 'documentary', 'full-bleed', 'borderless', 'editorial'],
    sourceRef: 'components/preview/CinematicCanvasGraphics.ts#drawCanvasCleanLowerThird',
    strokeWeightPx: 3,
    aspectRatios: ['16:9', '9:16'],
    status: 'ready',
    notes: 'Borderless bottom scrim with 3px semantic accent bar.',
  },
  {
    id: 'mg-split-comparison',
    label: 'Side-by-Side Split Comparison',
    category: 'motion-graphics',
    tags: ['comparison', 'versus', 'split', 'explainer'],
    sourceRef: 'components/preview/CinematicCanvasGraphics.ts#drawCanvasSplitComparison',
    strokeWeightPx: 3,
    aspectRatios: ['16:9'],
    status: 'ready',
    notes: 'Used for pattern-interrupt comparison scenes.',
  },
  {
    id: 'lottie-overlay-engine',
    label: 'Lottie Motion Overlay Slot',
    category: 'lottie',
    tags: ['lottie', 'json', 'overlay', 'motion'],
    sourceRef: 'components/preview/LottieMotionOverlay.tsx',
    aspectRatios: ['16:9', '9:16'],
    status: 'ready',
    notes: 'Curated .json Lottie files should be added via S3/CDN and registered here.',
  },
  {
    id: 'broll-reusable-library',
    label: 'Reusable B-Roll Index',
    category: 'b-roll',
    tags: ['b-roll', 'stock', 'footage', 'full-bleed'],
    sourceRef: 'lib/brollLibrary.ts',
    aspectRatios: ['16:9', '9:16'],
    status: 'ready',
    notes: 'Raw video files live in Media/ or AWS S3; only references are indexed here.',
  },
  {
    id: 'maps-route-slot',
    label: 'Animated Map & Route Slot',
    category: 'maps',
    tags: ['map', 'route', 'geography', 'explainer'],
    sourceRef: 'services/faceless-ffmpeg/documentaryVisualSystem.ts#map_route',
    strokeWeightPx: 3,
    aspectRatios: ['16:9'],
    status: 'planned',
    notes: 'Wire curated Canvas/map tile renderer in next upgrade pass.',
  },
  {
    id: 'icons-curated-slot',
    label: 'Curated Icon Set Slot',
    category: 'icons',
    tags: ['icons', 'vector', 'minimal', 'stroke'],
    sourceRef: 'Visual Library/icons',
    strokeWeightPx: 3,
    aspectRatios: ['16:9', '9:16'],
    status: 'planned',
    notes: 'Avoid random ad-hoc SVGs; add only matched stroke-weight icons.',
  },
] as const;

export function getVisualLibraryByCategory(
  category: VisualLibraryCategory
): VisualLibraryItem[] {
  return VISUAL_LIBRARY_CATALOG.filter((item) => item.category === category);
}

export function getReadyVisualLibraryItems(): VisualLibraryItem[] {
  return VISUAL_LIBRARY_CATALOG.filter((item) => item.status === 'ready');
}

