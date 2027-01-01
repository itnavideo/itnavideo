import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

function buildGearPath(cx: number, cy: number, rOuter: number, rInner: number, teeth: number): string {
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a1 = ((i * 360) / teeth) * (Math.PI / 180);
    const a2 = (((i + 0.35) * 360) / teeth) * (Math.PI / 180);
    const a3 = (((i + 0.5) * 360) / teeth) * (Math.PI / 180);
    const a4 = (((i + 0.85) * 360) / teeth) * (Math.PI / 180);
    pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a1) * rInner).toFixed(1)} ${(cy + Math.sin(a1) * rInner).toFixed(1)}`);
    pts.push(`L ${(cx + Math.cos(a2) * rOuter).toFixed(1)} ${(cy + Math.sin(a2) * rOuter).toFixed(1)}`);
    pts.push(`L ${(cx + Math.cos(a3) * rOuter).toFixed(1)} ${(cy + Math.sin(a3) * rOuter).toFixed(1)}`);
    pts.push(`L ${(cx + Math.cos(a4) * rInner).toFixed(1)} ${(cy + Math.sin(a4) * rInner).toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

export const SystemGearsSync: React.FC<SvgAssetProps> = ({
  size = 200,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.82)}
    viewBox="0 0 220 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d={buildGearPath(84, 96, 54, 43, 8)}
      pathLength={100}
      fill={color}
      fillOpacity={0.12}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx="84" cy="96" r="17" fill="none" stroke={color} strokeWidth={strokeWidth} />
    <path
      d={buildGearPath(154, 62, 36, 28, 6)}
      pathLength={100}
      fill={color}
      fillOpacity={0.2}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx="154" cy="62" r="10" fill="none" stroke={color} strokeWidth={strokeWidth} />
  </svg>
);

