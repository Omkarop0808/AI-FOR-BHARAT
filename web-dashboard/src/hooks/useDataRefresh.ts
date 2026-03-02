/**
 * useDataRefresh Hook
 * 
 * Custom hook that triggers data refresh when sync detects new data.
 * Components can use this hook to automatically refresh their data when
 * the sync service detects changes.
 * 
 * Requirements: 12.2
 */

import { useEffect, useState } from 'react';
import { syncService } from '../services/sync.service';

/**
 * Hook that provides a refresh trigger for components
 * 
 * @returns refreshKey - A number that increments when new data is available
 * 
 * Usage:
 * ```tsx
 * const refreshKey = useDataRefresh();
 * 
 * useEffect(() => {
 *   // Fetch data
 *   fetchData();
 * }, [refreshKey]); // Re-fetch when refreshKey changes
 * ```
 */
export const useDataRefresh = (): number => {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsubscribe = syncService.onSync((hasNewData) => {
      if (hasNewData) {
        // Increment refresh key to trigger re-renders
        setRefreshKey(prev => prev + 1);
      }
    });

    return unsubscribe;
  }, []);

  return refreshKey;
};

/**
 * Hook that provides both refresh trigger and manual refresh function
 * 
 * @returns Object with refreshKey and forceRefresh function
 * 
 * Usage:
 * ```tsx
 * const { refreshKey, forceRefresh } = useDataRefreshWithControl();
 * 
 * useEffect(() => {
 *   fetchData();
 * }, [refreshKey]);
 * 
 * // Manually trigger refresh
 * <button onClick={forceRefresh}>Refresh</button>
 * ```
 */
export const useDataRefreshWithControl = () => {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const unsubscribe = syncService.onSync((hasNewData) => {
      if (hasNewData) {
        setRefreshKey(prev => prev + 1);
      }
    });

    return unsubscribe;
  }, []);

  const forceRefresh = async () => {
    const hasNewData = await syncService.forceSyncNow();
    if (hasNewData) {
      setRefreshKey(prev => prev + 1);
    }
  };

  return { refreshKey, forceRefresh };
};

export default useDataRefresh;
