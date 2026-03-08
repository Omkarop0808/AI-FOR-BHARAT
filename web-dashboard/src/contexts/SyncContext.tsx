/**
 * Sync Context
 * 
 * Provides sync state and controls to the application.
 * Manages sync service lifecycle and notifies components of sync events.
 * 
 * Requirements: 12.2, 12.6
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { syncService, SyncState } from '../services/sync.service';
import { useAuth } from '../hooks/useAuth';

interface SyncContextType {
  syncState: SyncState;
  forceSyncNow: () => Promise<boolean>;
  isSyncing: boolean;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

interface SyncProviderProps {
  children: React.ReactNode;
}

export const SyncProvider: React.FC<SyncProviderProps> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [syncState, setSyncState] = useState<SyncState>(syncService.getState());
  const [_hasNewData, setHasNewData] = useState(false);

  // Update sync state when sync events occur
  useEffect(() => {
    const unsubscribe = syncService.onSync((newData) => {
      setSyncState(syncService.getState());
      setHasNewData(newData);
      
      // If new data was detected, trigger a re-render of components
      // by updating the sync state
      if (newData) {
        console.log('New data available, components should refresh');
      }
    });

    return unsubscribe;
  }, []);

  // Start/stop polling based on authentication status
  useEffect(() => {
    if (isAuthenticated && user?.userId) {
      console.log('Starting sync service for user:', user.userId);
      syncService.startPolling(user.userId);
    } else {
      console.log('Stopping sync service');
      syncService.stopPolling();
    }

    return () => {
      syncService.stopPolling();
    };
  }, [isAuthenticated, user?.userId]);

  // Update activity on user interactions
  useEffect(() => {
    const handleActivity = () => {
      syncService.updateActivity();
    };

    // Listen to various user activity events
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('scroll', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, []);

  const forceSyncNow = useCallback(async () => {
    return await syncService.forceSyncNow();
  }, []);

  const value: SyncContextType = {
    syncState,
    forceSyncNow,
    isSyncing: syncState.isSyncing,
  };

  return (
    <SyncContext.Provider value={value}>
      {children}
      {/* Sync indicator - shown when syncing */}
      {syncState.isSyncing && <SyncIndicator />}
    </SyncContext.Provider>
  );
};

/**
 * Sync Indicator Component
 * Displays a visual indicator when data is being synchronized
 * Requirements: 12.6
 */
const SyncIndicator: React.FC = () => {
  return (
    <div
      className="fixed bottom-4 right-4 bg-blue-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 z-50"
      role="status"
      aria-live="polite"
    >
      <svg
        className="animate-spin h-5 w-5 text-white"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        ></circle>
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
      </svg>
      <span>Syncing...</span>
    </div>
  );
};

/**
 * Hook to access sync context
 */
export const useSync = (): SyncContextType => {
  const context = useContext(SyncContext);
  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};

export default SyncProvider;
