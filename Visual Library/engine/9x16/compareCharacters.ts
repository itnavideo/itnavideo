/**
 * 9:16 Compare Explainer Presenter Characters Catalog
 * Centralized in Visual Library/engine/9x16/ so CompareExplainerStudio.tsx stays focused on workflow state.
 */

export interface CompareCharacterItem {
  id: string;
  name: string;
  category: string;
  desc: string;
  badge: string;
  avatar: string;
}

export const COMPARE_CHARACTERS: CompareCharacterItem[] = [
  {
    id: "3d-presenter-man",
    name: "3D Presenter Pro",
    category: "3D Avatar",
    desc: "Photorealistic 3D educator with 6 animated poses",
    badge: "Popular",
    avatar: "/brand/itnavideo-logo-mark.png",
  },
  {
    id: "2d-presenter-man",
    name: "2D Teacher Pro",
    category: "2D Flat",
    desc: "Modern vector explainer teacher with clean gestures",
    badge: "Clean",
    avatar: "/brand/itnavideo-logo-mark.png",
  },
  {
    id: "character-1",
    name: "Stickman Pro",
    category: "Stickman",
    desc: "Viral sketch stickman with energetic reactions",
    badge: "Viral",
    avatar: "/brand/itnavideo-logo-mark.png",
  },
  {
    id: "character-2",
    name: "Sketch Artist",
    category: "Hand-Drawn",
    desc: "Handmade pencil doodle character with witty expressions",
    badge: "Artistic",
    avatar: "/brand/itnavideo-logo-mark.png",
  },
  {
    id: "character-4",
    name: "Doodle Explainer",
    category: "Doodle",
    desc: "Comic-style animated mascot with thumbs up",
    badge: "Fun",
    avatar: "/brand/itnavideo-logo-mark.png",
  },
];

