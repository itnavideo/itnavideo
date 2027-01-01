import React from 'react';

export interface SvgAssetProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const HierarchyTreeDiagram: React.FC<SvgAssetProps> = ({
  size = 150,
  color = '#EA580C',
  strokeWidth = 2,
  className,
}) => (
  <svg
    width={size}
    height={Math.round(size * (150 / 240))}
    viewBox="0 0 240 150"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <rect
      x={76}
      y={14}
      width={88}
      height={34}
      rx={8}
      fill={color}
      fillOpacity={0.14}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M 120 48 L 120 92"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <path
      d="M 44 92 L 44 70 L 196 70 L 196 92"
      pathLength={100}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx={120} cy={70} r={3.5} fill={color} />
    <rect
      x={12}
      y={92}
      width={64}
      height={42}
      rx={8}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x={88}
      y={92}
      width={64}
      height={42}
      rx={8}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <rect
      x={164}
      y={92}
      width={64}
      height={42}
      rx={8}
      fill={color}
      fillOpacity={0.08}
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </svg>
);

