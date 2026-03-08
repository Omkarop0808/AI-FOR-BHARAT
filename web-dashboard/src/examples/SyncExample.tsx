/**
 * Sync Service Example
 * 
 * Demonstrates how to use the sync service and data refresh hooks
 * in components to automatically update when new data is available.
 */

import React, { useEffect, useState } from 'react';
import { useSync } from '../contexts/SyncContext';
import { useDataRefreshWithControl } from '../hooks/useDataRefresh';
import { apiService, APIService } from '../services/api.service';
import { Session } from '../types';

const SyncExample: React.FC = () => {
  const { syncState, forceSyncNow, isSyncing } = useSync();
  const { refreshKey, forceRefresh } = useDataRefreshWithControl();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch sessions whenever refreshKey changes (new data detected)
  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // In a real app, you'd get userId from auth context
        const userId = 'example-user-id';
        const data = await apiService.getSessions(userId);
        setSessions(data);
      } catch (err: any) {
        setError(APIService.getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [refreshKey]); // Re-fetch when new data is detected

  const handleManualRefresh = async () => {
    await forceRefresh();
  };

  const handleForceSyncNow = async () => {
    await forceSyncNow();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Sync Service Example</h1>

      {/* Sync Status */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Sync Status</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-medium">Is Syncing:</span>
            <span className={isSyncing ? 'text-blue-600' : 'text-gray-600'}>
              {isSyncing ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Tab Active:</span>
            <span className={syncState.isTabActive ? 'text-green-600' : 'text-gray-600'}>
              {syncState.isTabActive ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Last Sync:</span>
            <span className="text-gray-600">
              {syncState.lastSyncTime
                ? new Date(syncState.lastSyncTime).toLocaleTimeString()
                : 'Never'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium">Refresh Key:</span>
            <span className="text-gray-600">{refreshKey}</span>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={handleManualRefresh}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            Manual Refresh
          </button>
          <button
            onClick={handleForceSyncNow}
            disabled={isSyncing}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            Force Sync Now
          </button>
        </div>
      </div>

      {/* Sessions List */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Sessions</h2>
        
        {loading && (
          <div className="text-center py-4">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading sessions...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {!loading && !error && sessions.length === 0 && (
          <p className="text-gray-600">No sessions found.</p>
        )}

        {!loading && !error && sessions.length > 0 && (
          <div className="space-y-2">
            {sessions.slice(0, 5).map((session) => (
              <div
                key={session.sessionId}
                className="border border-gray-200 rounded p-3 hover:bg-gray-50"
              >
                <div className="font-medium">{session.summary}</div>
                <div className="text-sm text-gray-600">
                  Duration: {Math.round(session.duration / 60)} minutes
                </div>
              </div>
            ))}
            {sessions.length > 5 && (
              <p className="text-sm text-gray-600 mt-2">
                ... and {sessions.length - 5} more sessions
              </p>
            )}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
        <ul className="list-disc list-inside space-y-1 text-blue-800 text-sm">
          <li>The sync service polls for updates every 30 seconds (active tab)</li>
          <li>When the tab is inactive for 5+ minutes, polling reduces to every 5 minutes</li>
          <li>When new data is detected, the cache is invalidated automatically</li>
          <li>Components using useDataRefresh hook will automatically re-fetch data</li>
          <li>The sync indicator appears in the bottom-right when syncing</li>
          <li>Failed requests retry with exponential backoff (1s, 2s, 4s)</li>
        </ul>
      </div>
    </div>
  );
};

export default SyncExample;
