import React from 'react';

export const TransitionSeries: React.FC<{ children?: React.ReactNode }> = ({ children }) => <>{children}</>;
export const linearTiming = (opts: { durationInFrames: number }) => opts;
export const springTiming = (opts?: { durationInFrames?: number }) => opts;

