function hashSeed(seed: string | number, ix: number, iy: number): number {
  const str = `${seed}:${ix}:${iy}`;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

export function noise2D(seed: string | number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1;
  const y1 = y0 + 1;
  const sx = fade(x - x0);
  const sy = fade(y - y0);

  const n00 = hashSeed(seed, x0, y0);
  const n10 = hashSeed(seed, x1, y0);
  const n01 = hashSeed(seed, x0, y1);
  const n11 = hashSeed(seed, x1, y1);

  return mix(mix(n00, n10, sx), mix(n01, n11, sx), sy);
}

