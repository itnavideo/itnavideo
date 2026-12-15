/**
 * Deterministic motion primitives for the Native Render Engine (zero Remotion dependency).
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function interpolate(
  input: number,
  inputRange: [number, number],
  outputRange: [number, number]
): number {
  const [inMin, inMax] = inputRange;
  const [outMin, outMax] = outputRange;
  if (inMax === inMin) return outMax;
  const t = clamp((input - inMin) / (inMax - inMin), 0, 1);
  return outMin + t * (outMax - outMin);
}

export function springProgress(
  frame: number,
  fps = 30,
  damping = 14,
  stiffness = 120,
  mass = 1
): number {
  if (frame <= 0) return 0;
  const t = frame / fps;
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const val =
      1 -
      Math.exp(-zeta * omega0 * t) *
        (Math.cos(omegaD * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(omegaD * t));
    return clamp(val, 0, 1.05);
  }
  const val = 1 - Math.exp(-omega0 * t) * (1 + omega0 * t);
  return clamp(val, 0, 1);
}

export function formatCountUpValue(
  rawValue: string,
  frame: number,
  durationFrames: number
): string {
  const match = String(rawValue || '').match(/^([^\d\-]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return rawValue;
  const [, prefix, numStr, suffix] = match;
  const target = Number(numStr.replace(/,/g, ''));
  if (!Number.isFinite(target)) return rawValue;
  const t = clamp(frame / Math.max(1, durationFrames), 0, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  const current = target * eased;
  const hasDecimals = numStr.includes('.');
  const formatted = hasDecimals
    ? current.toFixed(numStr.split('.')[1]?.length || 1)
    : Math.round(current).toLocaleString('en-US');
  return `${prefix}${formatted}${suffix}`;
}

