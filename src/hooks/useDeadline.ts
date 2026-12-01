import { useEffect, useState } from 'react';
import { msUntilNextLocalMidnight } from '../utils/dateUtils';

/**
 * Tracks the current local Date and automatically refreshes on:
 * - local midnight rollover (for calendar-date deadline status changes)
 * - 60-second intervals (for 7-day 24h elapsed auto-archival)
 * - window focus and tab visibility changes
 */
export function useDeadline(): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const refresh = () => setNow(new Date());

    const intervalId = window.setInterval(refresh, 60_000);

    let midnightTimerId: number;
    const scheduleMidnight = () => {
      midnightTimerId = window.setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, msUntilNextLocalMidnight());
    };
    scheduleMidnight();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(midnightTimerId);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return now;
}
