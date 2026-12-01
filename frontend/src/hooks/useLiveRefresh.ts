import { useEffect, useRef } from 'react';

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

    const refreshVisiblePage = () => {
      if (document.visibilityState !== 'visible' || refreshingRef.current) return;

      refreshingRef.current = true;
      refreshRef.current()
        .catch((error) => console.error('Live refresh failed:', error))
        .finally(() => {
          refreshingRef.current = false;
        });
    };

    const intervalId = window.setInterval(refreshVisiblePage, intervalMs);
    window.addEventListener('focus', refreshVisiblePage);
    document.addEventListener('visibilitychange', refreshVisiblePage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refreshVisiblePage);
      document.removeEventListener('visibilitychange', refreshVisiblePage);
    };
  }, [enabled, intervalMs]);
};
