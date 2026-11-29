import React from 'react';
import { MainHeading } from './headings/headingRegistry';
import type { HeadingStyleId } from './headings/types';
import { SupportingSubheading } from './subheadings/subheadingRegistry';
import type { SubheadingStyleId } from './subheadings/types';

interface HeadingProps {
  text: string;
  level?: 'h1' | 'subheading' | 'body' | 'stat';
  headingVariant?: HeadingStyleId;
  subheadingVariant?: SubheadingStyleId;
  fontFamily?: string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Backward-compatible Heading wrapper that delegates main headings and
 * supporting subheadings to their respective registries.
 */
export function Heading({
  text,
  level = 'h1',
  headingVariant = 'mask-line-reveal',
  subheadingVariant = 'clean-muted',
  fontFamily = 'Montserrat, sans-serif',
  color,
  className = '',
  style = {},
}: HeadingProps) {
  if (level === 'subheading') {
    return (
      <SupportingSubheading
        variant={subheadingVariant}
        text={text}
        bodyFont={fontFamily}
        className={className}
        style={color ? { color, ...style } : style}
      />
    );
  }

  if (level === 'h1' || level === 'stat') {
    return (
      <MainHeading
        variant={headingVariant}
        text={text}
        headingFont={fontFamily}
        fontSize={level === 'stat' ? 96 : undefined}
        className={className}
        style={color ? { color, ...style } : style}
      />
    );
  }

  return (
    <div
      className={`leading-tight tracking-tight ${className}`}
      style={{
        fontFamily,
        fontSize: '26px',
        fontWeight: 500,
        color: color || '#FFFFFF',
        ...style,
      }}
    >
      {text}
    </div>
  );
}
