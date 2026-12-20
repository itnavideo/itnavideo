function createSvgPathElement(d: string): SVGPathElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.setAttribute('d', d);
  return el;
}

export function getLength(d: string): number {
  const el = createSvgPathElement(d);
  if (el) {
    try {
      return el.getTotalLength();
    } catch {
      return 0;
    }
  }
  return Math.max(1, d.length * 4);
}

export function getPointAtLength(d: string, length: number): { x: number; y: number } {
  const el = createSvgPathElement(d);
  if (el) {
    try {
      const pt = el.getPointAtLength(Math.max(0, length));
      return { x: pt.x, y: pt.y };
    } catch {
      return { x: 0, y: 0 };
    }
  }
  return { x: 0, y: 0 };
}

export function evolvePath(
  progress: number,
  d: string
): { strokeDasharray: string; strokeDashoffset: number } {
  const total = Math.max(0.001, getLength(d));
  const clamped = Math.min(1, Math.max(0, progress));
  return {
    strokeDasharray: `${total} ${total}`,
    strokeDashoffset: total * (1 - clamped),
  };
}

