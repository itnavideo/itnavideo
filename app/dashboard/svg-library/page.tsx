'use client';

import React from 'react';
import dynamic from 'next/dynamic';

const SvgAssetPicker = dynamic(
  () => import('@/components/studio/svg-library/SvgAssetPicker').then((m) => m.SvgAssetPicker),
  { ssr: false }
);

export default function SvgLibraryPage() {
  return (
    <div className="h-dvh w-full bg-[#090B10] text-white flex flex-col overflow-hidden">
      <SvgAssetPicker />
    </div>
  );
}
