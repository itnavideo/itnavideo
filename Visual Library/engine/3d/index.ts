import React from 'react';

export * from './types';
export * from './threePresets';

/**
 * Lazy opt-in Three.js WebGL canvas component so 2D studios incur zero bundle overhead.
 */
export const LazyThreeSceneCanvas = React.lazy(() => import('./ThreeSceneCanvas'));

