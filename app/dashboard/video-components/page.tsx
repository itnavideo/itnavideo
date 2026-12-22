import type { Metadata } from 'next';
import { VideoComponentsDashboard } from '@/components/dashboard/VideoComponentsDashboard';

export const metadata: Metadata = {
  title: 'Internal Video Components | Itnavideo',
  description: 'Internal-only video components & creator style library.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function VideoComponentsPage() {
  return <VideoComponentsDashboard />;
}
