/**
 * Sync Service
 * 
 * Maintains real-time data synchronization with the backend through polling.
 * Adjusts polling frequency based on tab visibility (active vs inactive).
 * Implements exponential backoff retry logic for failed requests.
 * 
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7
 */

import { apiService } from './api.service';
import { cacheService } from './cache.service';

export interface SyncConfig {
  activePollingInterval: number; // 30 seconds
  inactivePollingInterval: number; // 5 minutes
  inactivityThreshold: number; // 5 minutes
  maxRetries: number; // 3
}

export interface SyncState {
  isSyncing: boolean;
  lastSyncTime: number | null;
  isTabActive: boolean;
  error: string | null;
}

type SyncCallback = (hasNewData: boolean) => void;

class SyncService {
  private config: SyncConfig;
  private pollingTimer: NodeJS.Timeout | null = null;
  private lastActivityTime: number = Date.now();
  private isTabActive: boolean = true;
  private isSyncing: boolean = false;
  private lastSyncTime: number | null = null;
  private syncCallbacks: Set<SyncCallback> = new Set();
  private userId: string | null = null;
  private lastDataHash: string | null = null;

  constructor(config?: Partial<SyncConfig>) {
    this.config = {
      activePollingInterval: 30 * 1000, // 30 seconds
      inactivePollingInterval: 5 * 60 * 1000, // 5 minutes
      inactivityThreshold: 5 * 60 * 1000, // 5 minutes
      maxRetries: 3,
      ...config,
    };

    this.setupVisibilityChangeListener();
  }

  /**
   * Setup visibility change listener to adjust polling frequency
   */
  private setupVisibilityChangeListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.handleVisibilityChange();
      });
    }
  }

  /**
   * Handle visibility change event
   * Requirements: 12.4, 12.5
   */
  handleVisibilityChange(): void {
    const wasActive = this.isTabActive;
    this.isTabActive = !document.hidden;

    if (this.isTabActive && !wasActive) {
      // Tab became active - immediately check for updates
      console.log('Tab became active, checking for updates immediately');
      this.checkForUpdates();
      
      // Restart polling with active interval
      this.restartPolling();
    } else if (!this.isTabActive && wasActive) {
      // Tab became inactive - switch to inactive polling interval
      console.log('Tab became inactive, reducing polling frequency');
      this.restartPolling();
    }
  }

  /**
   * Start polling for updates
   * Requirements: 12.3
   */
  startPolling(userId: string): void {
    this.userId = userId;
    
    if (this.pollingTimer) {
      console.warn('Polling already started');
      return;
    }

    console.log('Starting sync service polling');
    this.lastActivityTime = Date.now();
    this.scheduleNextPoll();
  }

  /**
   * Stop polling for updates
   */
  stopPolling(): void {
    if (this.pollingTimer) {
      clearTimeout(this.pollingTimer);
      this.pollingTimer = null;
      console.log('Stopped sync service polling');
    }
    
    this.userId = null;
    this.lastDataHash = null;
  }

  /**
   * Restart polling with current configuration
   */
  private restartPolling(): void {
    if (this.pollingTimer) {
      clearTimeout(this.pollingTimer);
      this.pollingTimer = null;
    }
    
    if (this.userId) {
      this.scheduleNextPoll();
    }
  }

  /**
   * Schedule the next poll based on current state
   */
  private scheduleNextPoll(): void {
    const interval = this.getPollingInterval();
    
    this.pollingTimer = setTimeout(() => {
      this.checkForUpdates();
      this.scheduleNextPoll();
    }, interval);
  }

  /**
   * Get polling interval based on tab visibility and inactivity
   * Requirements: 12.3, 12.4
   */
  private getPollingInterval(): number {
    // If tab is not active, use inactive interval
    if (!this.isTabActive) {
      return this.config.inactivePollingInterval;
    }

    // Check if tab has been inactive for too long
    const timeSinceActivity = Date.now() - this.lastActivityTime;
    if (timeSinceActivity > this.config.inactivityThreshold) {
      return this.config.inactivePollingInterval;
    }

    // Use active interval
    return this.config.activePollingInterval;
  }

  /**
   * Check for updates from the backend
   * Requirements: 12.1, 12.2
   */
  async checkForUpdates(): Promise<boolean> {
    if (!this.userId) {
      console.warn('Cannot check for updates: userId not set');
      return false;
    }

    if (this.isSyncing) {
      console.log('Sync already in progress, skipping');
      return false;
    }

    this.isSyncing = true;
    this.notifyCallbacks(false); // Notify that sync started

    try {
      // Fetch latest data with retry logic
      const hasNewData = await this.retryWithBackoff(
        () => this.fetchAndCompareData(),
        this.config.maxRetries
      );

      this.lastSyncTime = Date.now();
      this.isSyncing = false;

      if (hasNewData) {
        console.log('New data detected, invalidating cache');
        this.invalidateRelevantCaches();
        this.notifyCallbacks(true);
      }

      return hasNewData;
    } catch (error) {
      console.error('Sync failed after retries:', error);
      this.isSyncing = false;
      this.notifyCallbacks(false);
      return false;
    }
  }

  /**
   * Fetch data and compare with last known state
   */
  private async fetchAndCompareData(): Promise<boolean> {
    if (!this.userId) {
      return false;
    }

    // Fetch latest session to check for new data
    // We use a lightweight endpoint to minimize data transfer
    const sessions = await apiService.getSessions(this.userId);
    
    // Create a hash of the data to detect changes
    const currentHash = this.createDataHash(sessions);
    
    if (this.lastDataHash === null) {
      // First sync
      this.lastDataHash = currentHash;
      return false;
    }

    const hasNewData = currentHash !== this.lastDataHash;
    this.lastDataHash = currentHash;
    
    return hasNewData;
  }

  /**
   * Create a simple hash of data for comparison
   */
  private createDataHash(data: any): string {
    return JSON.stringify(data);
  }

  /**
   * Invalidate relevant cache entries when new data is detected
   * Requirements: 12.2
   */
  private invalidateRelevantCaches(): void {
    // Invalidate all session-related caches
    cacheService.invalidatePattern('sessions:.*');
    cacheService.invalidatePattern('session:.*');
    cacheService.invalidatePattern('retrospective:.*');
    
    // Invalidate skill caches (sessions may affect skills)
    cacheService.invalidatePattern('skills:.*');
    
    // Invalidate risk caches (new sessions may have new risks)
    cacheService.invalidatePattern('risks:.*');
    
    // Invalidate insights and recommendations
    cacheService.invalidatePattern('insights:.*');
    cacheService.invalidatePattern('recommendations:.*');
    
    // Invalidate achievements (new sessions may unlock achievements)
    cacheService.invalidatePattern('achievements:.*');
  }

  /**
   * Retry a function with exponential backoff
   * Requirements: 12.7
   * 
   * @param fn Function to retry
   * @param maxRetries Maximum number of retries (default: 3)
   * @returns Result of the function
   */
  async retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3
  ): Promise<T> {
    let lastError: any;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          // Calculate backoff delay: 1s, 2s, 4s
          const delay = Math.pow(2, attempt) * 1000;
          console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
          
          await this.sleep(delay);
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Sleep for a specified duration
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Register a callback to be notified of sync events
   */
  onSync(callback: SyncCallback): () => void {
    this.syncCallbacks.add(callback);
    
    // Return unsubscribe function
    return () => {
      this.syncCallbacks.delete(callback);
    };
  }

  /**
   * Notify all registered callbacks
   */
  private notifyCallbacks(hasNewData: boolean): void {
    this.syncCallbacks.forEach(callback => {
      try {
        callback(hasNewData);
      } catch (error) {
        console.error('Error in sync callback:', error);
      }
    });
  }

  /**
   * Update last activity time (call this on user interactions)
   */
  updateActivity(): void {
    this.lastActivityTime = Date.now();
  }

  /**
   * Get current sync state
   */
  getState(): SyncState {
    return {
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
      isTabActive: this.isTabActive,
      error: null,
    };
  }

  /**
   * Force an immediate sync check
   */
  async forceSyncNow(): Promise<boolean> {
    return this.checkForUpdates();
  }
}

// Export singleton instance
export const syncService = new SyncService();
export default syncService;
