import type { SvgCategory } from './types';

export interface SvgDataDef {
  id: string;
  name: string;
  category: SvgCategory;
  keywords: string[];
  viewBox: string;
  paths: {
    d: string;
    length: number;
    colorKey?: 'primary' | 'accent' | 'highlight' | 'white';
    strokeWidth?: number;
  }[];
}

export const SVG_DATA_LIBRARY: SvgDataDef[] = [];
