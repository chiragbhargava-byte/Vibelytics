import { Suspense } from 'react';
import LiveScanWindow from '@/components/LiveScanWindow';

export default function ScanPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center font-label text-label-md text-outline uppercase">
          Loading sandbox scanner...
        </div>
      }
    >
      <LiveScanWindow />
    </Suspense>
  );
}
