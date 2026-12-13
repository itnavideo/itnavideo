import type { Metadata } from 'next';
import MicroTemplatesPreviewClient from './MicroTemplatesPreviewClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Micro-Templates Preview Studio | Itnavideo',
  description: 'Interactive localhost preview and tuning studio for Visual Library Micro-Templates across 16:9 and 9:16.',
};

export default function MicroTemplatesPreviewPage() {
  return <MicroTemplatesPreviewClient />;
}

