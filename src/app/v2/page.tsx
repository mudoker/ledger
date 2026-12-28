'use client';

import dynamic from 'next/dynamic';
import { LoadingScreen } from '@/components/shared/loading-screen';

const App = dynamic(() => import('@/App'), {
  ssr: false,
  loading: () => <LoadingScreen message="Loading Liquid Glass v2..." />,
});

export default function V2Page() {
  return <App initialUiVersion="v2" />;
}
