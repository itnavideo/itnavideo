import React from 'react';
import type { SvgCategory } from './types';

export interface DraftSvgPreview {
  id: string;
  name: string;
  category: SvgCategory;
  videoTypes: Array<'whiteboard' | 'faceless'>;
  keywords: string[];
  description: string;
  render: (props: { color?: string; strokeWidth?: number; className?: string }) => React.ReactNode;
}

export const CURRENT_DRAFT_SVG: DraftSvgPreview | null = null;

/**
 * 101 curated SVGs approved and saved individually under lib/svg-library/assets/.
 * Add new drafts here anytime to preview in /dashboard/svg-library.
 */
export const CURRENT_DRAFT_BATCH: DraftSvgPreview[] = [];
