# SVG Hub (`svg-hub/`)

Sabhi SVG assets (Elements, Animated SVG Scenes, aur SVG Charts/Diagrams) ko ek hi naam **SVG** ke andar unify kiya gaya hai.

## Usage for AI Employee / Agent

```ts
import { SvgEmployee } from '@/svg-hub';

const summary = SvgEmployee.getSvgSummary();
const bestSvg = SvgEmployee.pickSvgForScene('compare two strategies side by side');
const matches = SvgEmployee.searchSvgs('growth chart', { limit: 10 });
```

