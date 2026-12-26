import { useEffect } from 'react';

interface RoadmapLockGateProps {
  onAdUnlocked: () => void;
  onPurchaseUnlocked: () => void;
}

/**
 * Web preview: rewarded ads and in-app purchase only exist in the native apps, so the
 * roadmap opens straight away. Native builds resolve `roadmap-lock-gate.tsx` instead.
 */
export function RoadmapLockGate({ onAdUnlocked }: RoadmapLockGateProps) {
  useEffect(() => {
    onAdUnlocked();
  }, [onAdUnlocked]);
  return null;
}
