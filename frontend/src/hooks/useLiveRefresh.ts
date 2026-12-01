import { useEffect, useRef } from 'react';
import { isRealtimeConnected } from '../services/realtime';

export const useLiveRefresh = (
  refresh: () => Promise<void>,
  intervalMs = 15000,
  enabled = true,
) => {
  const refreshRef = useRef(refresh);
  const refreshingRef = useRef(false);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;

    const refreshVisiblePage = (fallback = false) => {
      if (document.visibilityState !== 'visible' || refreshingRef.current) return;
      if (fallback && isRealtimeConnected()) return;

      refreshingRef.current = true;
      refreshRef.current()
        .catch((error) => console.error('Live refresh failed:', error))
        .finally(() => {
          refreshingRef.current = false;
        });
    };

    const intervalId = window.setInterval(() => refreshVisiblePage(true), intervalMs);
    const refreshOnFocus = () => refreshVisiblePage();
    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener('visibilitychange', refreshOnFocus);
    window.addEventListener('app:data-updated', refreshOnFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener('visibilitychange', refreshOnFocus);
      window.removeEventListener('app:data-updated', refreshOnFocus);
    };
  }, [enabled, intervalMs]);
};
