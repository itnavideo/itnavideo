import React from 'react';

export interface ShapeProps extends Omit<React.SVGProps<SVGSVGElement>, 'points'> {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

export const Circle: React.FC<ShapeProps & { radius: number }> = ({
  radius,
  fill = 'currentColor',
  stroke,
  strokeWidth = 0,
  ...rest
}) => {
  const size = radius * 2 + strokeWidth;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} {...rest}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    </svg>
  );
};

export const Star: React.FC<
  ShapeProps & { points?: number; innerRadius: number; outerRadius: number }
> = ({
  points = 5,
  innerRadius,
  outerRadius,
  fill = 'currentColor',
  stroke,
  strokeWidth = 0,
  ...rest
}) => {
  const size = outerRadius * 2 + strokeWidth * 2;
  const cx = size / 2;
  const cy = size / 2;
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    coords.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} {...rest}>
      <polygon points={coords.join(' ')} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  );
};

export const Arrow: React.FC<
  ShapeProps & { length?: number; headWidth?: number; headLength?: number; shaftWidth?: number }
> = ({
  length = 100,
  headWidth = 28,
  headLength = 24,
  shaftWidth = 10,
  fill = 'currentColor',
  stroke,
  strokeWidth = 0,
  ...rest
}) => {
  const h = Math.max(headWidth, shaftWidth) + strokeWidth * 2;
  const cy = h / 2;
  const shaftEnd = Math.max(0, length - headLength);
  const d = [
    `M 0 ${cy - shaftWidth / 2}`,
    `L ${shaftEnd} ${cy - shaftWidth / 2}`,
    `L ${shaftEnd} ${cy - headWidth / 2}`,
    `L ${length} ${cy}`,
    `L ${shaftEnd} ${cy + headWidth / 2}`,
    `L ${shaftEnd} ${cy + shaftWidth / 2}`,
    `L 0 ${cy + shaftWidth / 2}`,
    'Z',
  ].join(' ');
  return (
    <svg width={length} height={h} viewBox={`0 0 ${length} ${h}`} {...rest}>
      <path d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
    </svg>
  );
};

