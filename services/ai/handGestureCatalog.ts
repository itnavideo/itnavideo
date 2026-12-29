/**
 * Centralized Hand Gesture PNG Catalog (22 transparent PNG assets).
 * All files live flat in public/assets/hand-gestures/ and are reusable across
 * all 16:9 and 9:16 Itnavideo studios.
 */

export type HandGestureCategory =
  | 'pointing'
  | 'presenting'
  | 'finance'
  | 'education'
  | 'analysis'
  | 'device'
  | 'reaction'
  | 'number';

export type ItnavideoStudioId =
  | 'facelessVideo'        // 16:9 Faceless Video
  | 'facelessShorts'       // 9:16 Faceless Shorts
  | 'bookSummary'          // 16:9 Book Summary
  | 'compare'              // 9:16 Compare Explainer
  | 'whiteboardVideo'      // 9:16 Whiteboard Animation
  | 'splitScreenExplainer' // 9:16 Split Screen Explainer
  | 'talkingHeadVideo'     // 16:9 Talking Head Video
  | 'talkingHeadShorts'    // 9:16 Talking Head Shorts
  | 'imageToVideoAi'       // 16:9 Image to Video AI
  | 'longVideoPromo';      // 9:16 Long Video Promo

export interface HandGestureAsset {
  id: string;
  filename: string;
  url: string;
  category: HandGestureCategory;
  description: string;
  keywords: string[];
  recommendedStudios: ItnavideoStudioId[];
  avoidWhen: string;
}

export const HAND_GESTURE_CATALOG: HandGestureAsset[] = [
  {
    id: 'hands-circle-pointing-center',
    filename: 'hands-circle-pointing-center.png',
    url: '/assets/hand-gestures/hands-circle-pointing-center.png',
    category: 'pointing',
    description: 'Ten hands arranged in a circle pointing inward toward a central focal point.',
    keywords: ['focus', 'attention', 'center', 'everyone', 'spotlight', 'consensus', 'viral', 'hook'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'longVideoPromo', 'splitScreenExplainer'],
    avoidWhen: 'Avoid on busy charts or text-heavy cards where center space is already crowded.',
  },
  {
    id: 'hand-pointing-at-viewer',
    filename: 'hand-pointing-at-viewer.png',
    url: '/assets/hand-gestures/hand-pointing-at-viewer.png',
    category: 'pointing',
    description: 'Close-up hand with index finger pointing directly forward at the viewer.',
    keywords: ['you', 'your', 'viewer', 'listen', 'action', 'hook', 'mistake', 'personal', 'call to action'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'talkingHeadShorts', 'longVideoPromo'],
    avoidWhen: 'Avoid in calm quote or reflective storytelling scenes.',
  },
  {
    id: 'hand-pointing-left',
    filename: 'hand-pointing-left.png',
    url: '/assets/hand-gestures/hand-pointing-left.png',
    category: 'pointing',
    description: 'Arm extending from the right with index finger pointing left toward adjacent text or card.',
    keywords: ['point', 'look', 'here', 'highlight', 'left', 'note', 'feature', 'callout'],
    recommendedStudios: ['facelessVideo', 'splitScreenExplainer', 'compare', 'talkingHeadVideo'],
    avoidWhen: 'Avoid when the target visual is on the right side of the frame.',
  },
  {
    id: 'hand-tapping-up',
    filename: 'hand-tapping-up.png',
    url: '/assets/hand-gestures/hand-tapping-up.png',
    category: 'pointing',
    description: 'Hand pointing or tapping upward with index finger extended.',
    keywords: ['click', 'tap', 'button', 'above', 'up', 'growth', 'increase', 'link', 'subscribe'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'splitScreenExplainer', 'longVideoPromo'],
    avoidWhen: 'Avoid when pointing downward or to bottom captions.',
  },
  {
    id: 'hand-open-palm-presenting-left',
    filename: 'hand-open-palm-presenting-left.png',
    url: '/assets/hand-gestures/hand-open-palm-presenting-left.png',
    category: 'presenting',
    description: 'Open palm facing upward reaching left as if presenting or supporting an element.',
    keywords: ['present', 'show', 'offer', 'solution', 'option', 'concept', 'reveal'],
    recommendedStudios: ['facelessVideo', 'bookSummary', 'splitScreenExplainer', 'talkingHeadVideo'],
    avoidWhen: 'Avoid on full-bleed dark photo scenes.',
  },
  {
    id: 'hand-presenting-palm-up',
    filename: 'hand-presenting-palm-up.png',
    url: '/assets/hand-gestures/hand-presenting-palm-up.png',
    category: 'presenting',
    description: 'Open palm angled upward toward the viewer for presenting an idea or benefit.',
    keywords: ['give', 'value', 'benefit', 'receive', 'present', 'help', 'welcome'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'bookSummary', 'longVideoPromo'],
    avoidWhen: 'Avoid in negative or warning scenes.',
  },
  {
    id: 'hands-cupped-holding-together',
    filename: 'hands-cupped-holding-together.png',
    url: '/assets/hand-gestures/hands-cupped-holding-together.png',
    category: 'presenting',
    description: 'Two open palms cupped together facing inward to cradle a central concept or icon.',
    keywords: ['protect', 'care', 'community', 'balance', 'trust', 'support', 'save', 'foundation'],
    recommendedStudios: ['facelessVideo', 'bookSummary', 'imageToVideoAi'],
    avoidWhen: 'Avoid in aggressive or high-urgency hook scenes.',
  },
  {
    id: 'hands-framing-hovering',
    filename: 'hands-framing-hovering.png',
    url: '/assets/hand-gestures/hands-framing-hovering.png',
    category: 'presenting',
    description: 'Two hands hovering on left and right as if framing or controlling an invisible object.',
    keywords: ['control', 'build', 'system', 'framework', 'architecture', 'manage', 'design'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'splitScreenExplainer'],
    avoidWhen: 'Avoid when no central graphic/text sits between the hands.',
  },
  {
    id: 'hand-holding-books-stack',
    filename: 'hand-holding-books-stack.png',
    url: '/assets/hand-gestures/hand-holding-books-stack.png',
    category: 'education',
    description: 'Open palm holding a colorful stack of three books.',
    keywords: ['book', 'books', 'learn', 'education', 'study', 'knowledge', 'read', 'summary', 'course'],
    recommendedStudios: ['bookSummary', 'facelessVideo', 'facelessShorts', 'whiteboardVideo'],
    avoidWhen: 'Avoid in pure finance/cash-only scenes unless discussing financial education.',
  },
  {
    id: 'hand-showing-number-three',
    filename: 'hand-showing-number-three.png',
    url: '/assets/hand-gestures/hand-showing-number-three.png',
    category: 'number',
    description: 'Hand holding up three fingers to indicate the number 3 or third point.',
    keywords: ['three', '3', 'step 3', 'mistake 3', 'third', 'triple', 'three ways', 'three rules'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'talkingHeadShorts', 'whiteboardVideo'],
    avoidWhen: 'Avoid on scenes counting a different number (e.g., 5 steps or #1).',
  },
  {
    id: 'hand-holding-magnifying-glass',
    filename: 'hand-holding-magnifying-glass.png',
    url: '/assets/hand-gestures/hand-holding-magnifying-glass.png',
    category: 'analysis',
    description: 'Hand holding a classic magnifying glass for inspection, research, or discovery.',
    keywords: ['search', 'research', 'analyze', 'inspect', 'find', 'audit', 'detail', 'secret', 'truth', 'investigate'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'bookSummary', 'splitScreenExplainer'],
    avoidWhen: 'Avoid on celebration or outro scenes.',
  },
  {
    id: 'hand-holding-smartphone-mockup',
    filename: 'hand-holding-smartphone-mockup.png',
    url: '/assets/hand-gestures/hand-holding-smartphone-mockup.png',
    category: 'device',
    description: 'Hand holding a smartphone with a clean blank white screen.',
    keywords: ['phone', 'mobile', 'app', 'social media', 'instagram', 'tiktok', 'notification', 'screen', 'online'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'splitScreenExplainer', 'longVideoPromo'],
    avoidWhen: 'Avoid in offline/historical storytelling scenes.',
  },
  {
    id: 'hand-fanning-hundred-dollar-bills',
    filename: 'hand-fanning-hundred-dollar-bills.png',
    url: '/assets/hand-gestures/hand-fanning-hundred-dollar-bills.png',
    category: 'finance',
    description: 'Business-suit hand fanning a spread of $100 dollar bills.',
    keywords: ['money', 'rich', 'wealth', 'income', 'salary', 'profit', 'revenue', 'adsense', 'sponsorship'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'compare', 'longVideoPromo'],
    avoidWhen: 'Avoid in non-financial health/wellness scenes.',
  },
  {
    id: 'hand-holding-cash-stack',
    filename: 'hand-holding-cash-stack.png',
    url: '/assets/hand-gestures/hand-holding-cash-stack.png',
    category: 'finance',
    description: 'Open palm holding a neat bound stack of $100 bills.',
    keywords: ['savings', 'stack', 'fund', 'investment', 'capital', 'bank', 'cash', 'deposit', 'budget'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'bookSummary', 'compare'],
    avoidWhen: 'Avoid when discussing poverty or debt loss.',
  },
  {
    id: 'hand-suit-holding-hundred-bills',
    filename: 'hand-suit-holding-hundred-bills.png',
    url: '/assets/hand-gestures/hand-suit-holding-hundred-bills.png',
    category: 'finance',
    description: 'Business-suit hand holding $100 bills upright.',
    keywords: ['business', 'finance', 'deal', 'invest', 'earnings', 'bonus', 'high ticket'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'talkingHeadVideo'],
    avoidWhen: 'Avoid in casual non-business contexts.',
  },
  {
    id: 'hand-holding-cash-fist',
    filename: 'hand-holding-cash-fist.png',
    url: '/assets/hand-gestures/hand-holding-cash-fist.png',
    category: 'finance',
    description: 'Hand tightly gripping crumpled dollar bills in a fist.',
    keywords: ['spending', 'inflation', 'tight', 'expenses', 'debt', 'hold', 'scarcity', 'poor'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'compare'],
    avoidWhen: 'Avoid in celebratory wealth-growth scenes.',
  },
  {
    id: 'hand-holding-euro-coin',
    filename: 'hand-holding-euro-coin.png',
    url: '/assets/hand-gestures/hand-holding-euro-coin.png',
    category: 'finance',
    description: 'Hand pinching and displaying a 1 Euro coin.',
    keywords: ['coin', 'euro', 'currency', 'small', 'change', 'save', 'cent', 'compound'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'bookSummary'],
    avoidWhen: 'Avoid when specifically discussing USD millions.',
  },
  {
    id: 'hand-stop-palm-side',
    filename: 'hand-stop-palm-side.png',
    url: '/assets/hand-gestures/hand-stop-palm-side.png',
    category: 'reaction',
    description: 'Open hand raised diagonally in a stop, pause, or warning gesture.',
    keywords: ['stop', 'wait', 'avoid', 'mistake', 'warning', 'dont', 'never', 'block', 'halt'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'talkingHeadShorts', 'compare'],
    avoidWhen: 'Avoid in positive encouragement or CTA scenes.',
  },
  {
    id: 'hand-closed-fist-left',
    filename: 'hand-closed-fist-left.png',
    url: '/assets/hand-gestures/hand-closed-fist-left.png',
    category: 'reaction',
    description: 'Closed fist reaching from right to left symbolizing determination or impact.',
    keywords: ['power', 'strength', 'grind', 'hustle', 'discipline', 'impact', 'fight', 'win'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'longVideoPromo'],
    avoidWhen: 'Avoid in gentle educational or calm scenes.',
  },
  {
    id: 'hand-pinching-small-gap',
    filename: 'hand-pinching-small-gap.png',
    url: '/assets/hand-gestures/hand-pinching-small-gap.png',
    category: 'reaction',
    description: 'Thumb and index finger pinching a small gap indicating precision or a tiny margin.',
    keywords: ['small', 'little', 'tiny', 'margin', 'percent', 'precision', 'detail', 'short', 'gap'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'bookSummary', 'compare'],
    avoidWhen: 'Avoid when emphasizing massive scale or huge numbers.',
  },
  {
    id: 'hand-thumbs-up-horizontal',
    filename: 'hand-thumbs-up-horizontal.png',
    url: '/assets/hand-gestures/hand-thumbs-up-horizontal.png',
    category: 'reaction',
    description: 'Thumbs-up gesture extending horizontally from the right.',
    keywords: ['approve', 'good', 'yes', 'like', 'success', 'correct', 'right', 'win', 'best'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'compare', 'talkingHeadShorts'],
    avoidWhen: 'Avoid in mistake, warning, or negative scenes.',
  },
  {
    id: 'hand-thumbs-up-angled',
    filename: 'hand-thumbs-up-angled.png',
    url: '/assets/hand-gestures/hand-thumbs-up-angled.png',
    category: 'reaction',
    description: 'Thumbs-up gesture angled upward from bottom-right.',
    keywords: ['great', 'done', 'agree', 'awesome', 'recommend', 'verified', 'outro', 'subscribe'],
    recommendedStudios: ['facelessVideo', 'facelessShorts', 'longVideoPromo', 'bookSummary'],
    avoidWhen: 'Avoid in negative or problem-statement scenes.',
  },
];

/**
 * Context-aware selector for AI planners & quality audit across all Itnavideo studios.
 * Returns null if the scene narration/visuals don't clearly benefit from a hand gesture.
 */
export function matchHandGestureForScene(
  sceneText: string,
  studioId: ItnavideoStudioId = 'facelessVideo',
  usedIds?: Set<string>
): HandGestureAsset | null {
  const lower = (sceneText || '').toLowerCase();
  if (!lower.trim()) return null;

  let best: HandGestureAsset | null = null;
  let bestScore = 0;

  for (const asset of HAND_GESTURE_CATALOG) {
    if (usedIds?.has(asset.id)) continue;
    let score = 0;
    for (const kw of asset.keywords) {
      if (new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower)) {
        score += 3;
      }
    }
    if (score > 0 && asset.recommendedStudios.includes(studioId)) {
      score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = asset;
    }
  }

  return bestScore >= 3 ? best : null;
}

