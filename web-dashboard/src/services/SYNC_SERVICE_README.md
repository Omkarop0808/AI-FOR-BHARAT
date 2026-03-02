# Sync Service Documentation

## Overview

The Sync Service maintains real-time data synchronization between the web dashboard and the backend API. It automatically polls for updates, adjusts polling frequency based on tab visibility, and implements exponential backoff retry logic for failed requests.

## Features

- **Automatic Polling**: Polls backend API every 30 seconds when tab is active
- **Adaptive Frequency**: Reduces polling to every 5 minutes when tab is inactive
- **Cache Invalidation**: Automatically invalidates relevant cache entries when new data is detected
- **Exponential Backoff**: Retries failed requests with delays of 1s, 2s, 4s (max 3 retries)
- **Visual Indicator**: Displays sync indicator during synchronization
- **Activity Tracking**: Monitors user activity to optimize polling frequency

## Requirements Satisfied

- **12.1**: Detects new data within 30 seconds
- **12.2**: Updates display without page refresh through cache invalidation
- **12.3**: Polls every 30 seconds for active tabs
- **12.4**: Reduces polling to every 5 minutes for inactive tabs
- **12.5**: Immediately checks for updates when tab becomes active
- **12.6**: Displays visual sync indicator
- **12.7**: Implements exponential backoff retry logic

## Architecture

### Components

1. **SyncService** (`sync.service.ts`)
   - Core service managing polling and data synchronization
   - Handles visibility changes and activity tracking
   - Implements retry logic with exponential backoff

2. **SyncContext** (`SyncContext.tsx`)
   - React context providing sync state to components
   - Manages sync service lifecycle
   - Displays sync indicator UI

3. **useDataRefresh Hook** (`useDataRefresh.ts`)
   - Custom hook for components to react to new data
   - Provides refresh trigger and manual refresh function

## Usage

### Basic Setup

The sync service is automatically initialized when the app starts. It's integrated into the app through the `SyncProvider`:

```tsx
// App.tsx
import { AuthProvider } from './contexts/AuthContext';
import { SyncProvider } from './contexts/SyncContext';

function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        {/* Your app components */}
      </SyncProvider>
    </AuthProvider>
  );
}
```

### Using in Components

#### Option 1: useDataRefresh Hook (Recommended)

Use this hook to automatically refresh data when sync detects changes:

```tsx
import { useDataRefresh } from '../hooks/useDataRefresh';
import { apiService } from '../services/api.service';

function SessionList() {
  const refreshKey = useDataRefresh();
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    // This will re-run whenever new data is detected
    const fetchSessions = async () => {
      const data = await apiService.getSessions(userId);
      setSessions(data);
    };
    
    fetchSessions();
  }, [refreshKey]); // Re-fetch when refreshKey changes

  return (
    <div>
      {sessions.map(session => (
        <SessionCard key={session.sessionId} session={session} />
      ))}
    </div>
  );
}
```

#### Option 2: useDataRefreshWithControl Hook

Use this when you need both automatic refresh and manual refresh control:

```tsx
import { useDataRefreshWithControl } from '../hooks/useDataRefresh';

function SessionList() {
  const { refreshKey, forceRefresh } = useDataRefreshWithControl();
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    fetchSessions();
  }, [refreshKey]);

  const handleManualRefresh = async () => {
    await forceRefresh(); // Manually trigger sync check
  };

  return (
    <div>
      <button onClick={handleManualRefresh}>Refresh Now</button>
      {/* ... */}
    </div>
  );
}
```

#### Option 3: useSync Hook

Use this to access sync state and controls directly:

```tsx
import { useSync } from '../contexts/SyncContext';

function SyncStatus() {
  const { syncState, forceSyncNow, isSyncing } = useSync();

  return (
    <div>
      <p>Syncing: {isSyncing ? 'Yes' : 'No'}</p>
      <p>Tab Active: {syncState.isTabActive ? 'Yes' : 'No'}</p>
      <p>Last Sync: {new Date(syncState.lastSyncTime).toLocaleString()}</p>
      <button onClick={forceSyncNow}>Force Sync</button>
    </div>
  );
}
```

## How It Works

### Polling Mechanism

1. **Active Tab**: Polls every 30 seconds
2. **Inactive Tab**: Polls every 5 minutes
3. **Tab Becomes Active**: Immediately checks for updates

### Data Detection

The service fetches the latest sessions and creates a hash of the data. If the hash differs from the previous check, new data is detected.

### Cache Invalidation

When new data is detected, the service invalidates cache entries matching these patterns:
- `sessions:*` - All session lists
- `session:*` - Individual sessions
- `retrospective:*` - Session retrospectives
- `skills:*` - Skill metrics
- `risks:*` - Risk data
- `insights:*` - Learning insights
- `recommendations:*` - Recommendations
- `achievements:*` - Achievements

### Retry Logic

Failed sync requests are retried with exponential backoff:
- Attempt 1: Immediate
- Attempt 2: After 1 second
- Attempt 3: After 2 seconds
- Attempt 4: After 4 seconds
- After 3 retries: Give up and log error

### Activity Tracking

The service tracks user activity (mouse, keyboard, clicks, scrolls) to determine if the user is actively using the dashboard. After 5 minutes of inactivity, polling frequency is reduced.

## Sync Indicator

A visual indicator appears in the bottom-right corner when data is being synchronized:

```
┌─────────────────┐
│ 🔄 Syncing...   │
└─────────────────┘
```

The indicator:
- Appears automatically when sync starts
- Disappears when sync completes
- Uses an animated spinner icon
- Is accessible (includes ARIA attributes)

## API Integration

The sync service integrates with the API service and cache service:

```
┌──────────────┐
│ SyncService  │
└──────┬───────┘
       │
       ├─────> APIService (fetch data)
       │
       └─────> CacheService (invalidate cache)
                     │
                     └─────> Components (re-fetch data)
```

## Configuration

You can customize the sync service configuration:

```typescript
import { syncService } from './services/sync.service';

// Custom configuration
const customConfig = {
  activePollingInterval: 60 * 1000, // 1 minute
  inactivePollingInterval: 10 * 60 * 1000, // 10 minutes
  inactivityThreshold: 10 * 60 * 1000, // 10 minutes
  maxRetries: 5,
};

// Note: Configuration must be set before starting polling
```

## Testing

See `SyncExample.tsx` for a complete example demonstrating:
- Sync status display
- Manual refresh trigger
- Force sync now
- Automatic data refresh
- Error handling

## Best Practices

1. **Use useDataRefresh in data-fetching components**: This ensures components automatically update when new data is available

2. **Don't poll in components**: Let the sync service handle polling centrally

3. **Trust the cache**: The sync service invalidates cache when needed, so always use the cache service

4. **Handle loading states**: Show loading indicators while data is being fetched

5. **Handle errors gracefully**: Use the API service's error handling utilities

## Troubleshooting

### Sync not working
- Check that user is authenticated
- Verify API Gateway URL is configured
- Check browser console for errors

### Polling too frequent/infrequent
- Check tab visibility state
- Verify activity tracking is working
- Review configuration values

### Cache not invalidating
- Check cache service is working
- Verify cache keys match patterns
- Review invalidation logic

## Performance Considerations

- **Network Usage**: Polling every 30 seconds is reasonable for most use cases
- **Memory Usage**: Cache entries expire after 5 minutes automatically
- **CPU Usage**: Minimal - only runs when polling interval triggers
- **Battery Impact**: Reduced polling for inactive tabs minimizes battery drain

## Future Enhancements

Potential improvements for future versions:
- WebSocket support for real-time updates
- Configurable polling intervals per user
- Selective sync (only specific data types)
- Offline support with sync queue
- Conflict resolution for concurrent updates
