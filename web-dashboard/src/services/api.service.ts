import axios, { AxiosInstance, AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { cacheService } from './cache.service';
import {
  Session,
  SessionFilters,
  SkillData,
  TimeRange,
  Risk,
  RiskFilters,
  LearningInsight,
  Recommendation,
  Achievement,
  UserSettings,
  Feedback,
} from '../types';

/**
 * API Service
 * 
 * Centralized API communication layer for the web dashboard.
 * Handles authentication, error handling, and request/response interceptors.
 * Integrates cache service with all GET requests.
 * 
 * Requirements: 19.5, 20.1, 20.2, 2.1, 4.1, 5.1, 6.1, 7.1, 8.1, 9.1, 19.1
 */

// Error types for classification
export enum ErrorType {
  NETWORK = 'NETWORK',
  AUTHENTICATION = 'AUTHENTICATION',
  DATA = 'DATA',
  UNKNOWN = 'UNKNOWN'
}

export interface APIError {
  type: ErrorType;
  message: string;
  originalError: any;
  statusCode?: number;
}

export class APIService {
  private axiosInstance: AxiosInstance;
  private readonly baseURL: string;
  private readonly timeout: number = 30000; // 30 seconds

  constructor() {
    this.baseURL = import.meta.env.VITE_API_GATEWAY_URL || '';
    
    if (!this.baseURL) {
      console.error('VITE_API_GATEWAY_URL is not configured');
    }

    // Create axios instance with base configuration
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Setup interceptors
    this.setupRequestInterceptor();
    this.setupResponseInterceptor();
  }

  /**
   * Setup request interceptor to add authentication token
   */
  private setupRequestInterceptor(): void {
    this.axiosInstance.interceptors.request.use(
      async (config) => {
        try {
          const { AuthService } = await import('./auth.service');
          const token = AuthService.getSessionToken();
          if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.warn('No authentication token available');
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
  }

  /**
   * Setup response interceptor for error handling
   */
  private setupResponseInterceptor(): void {
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const apiError = this.classifyError(error);
        
        // Log error to console for debugging
        console.error('API Error:', {
          type: apiError.type,
          message: apiError.message,
          statusCode: apiError.statusCode,
          url: error.config?.url,
          method: error.config?.method,
        });

        return Promise.reject(apiError);
      }
    );
  }

  /**
   * Classify error into specific types
   */
  private classifyError(error: AxiosError): APIError {
    // Network errors (no response from server)
    if (!error.response) {
      return {
        type: ErrorType.NETWORK,
        message: 'Network error. Please check your internet connection and try again.',
        originalError: error,
      };
    }

    const statusCode = error.response.status;

    // Authentication errors (401, 403)
    if (statusCode === 401 || statusCode === 403) {
      return {
        type: ErrorType.AUTHENTICATION,
        message: 'Authentication failed. Please log in again.',
        originalError: error,
        statusCode,
      };
    }

    // Data errors (400, 404, 422)
    if (statusCode >= 400 && statusCode < 500) {
      const responseData: any = error.response.data;
      return {
        type: ErrorType.DATA,
        message: responseData?.message || 'Invalid request. Please check your input and try again.',
        originalError: error,
        statusCode,
      };
    }

    // Server errors (500+)
    if (statusCode >= 500) {
      return {
        type: ErrorType.DATA,
        message: 'Server error. Please try again later.',
        originalError: error,
        statusCode,
      };
    }

    // Unknown errors
    return {
      type: ErrorType.UNKNOWN,
      message: 'An unexpected error occurred. Please try again.',
      originalError: error,
      statusCode,
    };
  }

  /**
   * GET request
   */
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.get(url, config);
    return response.data;
  }

  /**
   * POST request
   */
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.post(url, data, config);
    return response.data;
  }

  /**
   * PUT request
   */
  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.put(url, data, config);
    return response.data;
  }

  /**
   * PATCH request
   */
  async patch<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.patch(url, data, config);
    return response.data;
  }

  /**
   * DELETE request
   */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.delete(url, config);
    return response.data;
  }

  /**
   * Get user-friendly error message from APIError
   */
  static getErrorMessage(error: any): string {
    if (error && typeof error === 'object' && 'type' in error && 'message' in error) {
      return (error as APIError).message;
    }
    return 'An unexpected error occurred. Please try again.';
  }

  /**
   * Check if error is recoverable (can retry)
   */
  static isRecoverableError(error: any): boolean {
    if (error && typeof error === 'object' && 'type' in error) {
      const apiError = error as APIError;
      return apiError.type === ErrorType.NETWORK || 
             (apiError.statusCode !== undefined && apiError.statusCode >= 500);
    }
    return false;
  }

  // ============================================
  // Session Endpoints
  // ============================================

  /**
   * Get sessions for a user with optional filters
   * @param userId User ID
   * @param filters Optional session filters
   * @returns Array of sessions
   */
  async getSessions(userId: string, filters?: SessionFilters): Promise<Session[]> {
    const cacheKey = `sessions:${userId}:${JSON.stringify(filters || {})}`;
    
    // Check cache first
    const cached = cacheService.get<Session[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const params: any = { userId };
    if (filters?.searchTerm) params.search = filters.searchTerm;
    if (filters?.dateRange) {
      params.startDate = filters.dateRange.start.toISOString();
      params.endDate = filters.dateRange.end.toISOString();
    }
    if (filters?.durationRange) {
      params.minDuration = filters.durationRange.min;
      params.maxDuration = filters.durationRange.max;
    }

    const sessions = await this.get<Session[]>('/sessions', { params });
    
    // Cache the result
    cacheService.set(cacheKey, sessions);
    
    return sessions;
  }

  /**
   * Get a single session by ID
   * @param sessionId Session ID
   * @returns Session details
   */
  async getSession(sessionId: string): Promise<Session> {
    const cacheKey = `session:${sessionId}`;
    
    // Check cache first
    const cached = cacheService.get<Session>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const session = await this.get<Session>(`/sessions/${sessionId}`);
    
    // Cache the result
    cacheService.set(cacheKey, session);
    
    return session;
  }

  /**
   * Get retrospective for a session
   * @param sessionId Session ID
   * @returns Retrospective text
   */
  async getRetrospective(sessionId: string): Promise<string> {
    const cacheKey = `retrospective:${sessionId}`;
    
    // Check cache first
    const cached = cacheService.get<string>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const response = await this.get<{ retrospective: string }>(`/sessions/${sessionId}/retrospective`);
    
    // Cache the result
    cacheService.set(cacheKey, response.retrospective);
    
    return response.retrospective;
  }

  // ============================================
  // Skill Endpoints
  // ============================================

  /**
   * Get skill metrics for a user with optional time range
   * @param userId User ID
   * @param timeRange Optional time range filter
   * @returns Skill data across all dimensions
   */
  async getSkillMetrics(userId: string, timeRange?: TimeRange): Promise<SkillData> {
    const cacheKey = `skills:${userId}:${JSON.stringify(timeRange || {})}`;
    
    // Check cache first
    const cached = cacheService.get<SkillData>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const params: any = { userId };
    if (timeRange) {
      params.startDate = timeRange.start.toISOString();
      params.endDate = timeRange.end.toISOString();
      params.rangeType = timeRange.type;
    }

    const skillData = await this.get<SkillData>('/skills', { params });
    
    // Cache the result
    cacheService.set(cacheKey, skillData);
    
    return skillData;
  }

  // ============================================
  // Productivity Endpoints
  // ============================================

  /**
   * Get productivity metrics for a user
   * @param userId User ID
   * @returns Productivity metrics
   */
  async getProductivityMetrics(userId: string): Promise<import('../types').ProductivityMetrics> {
    const cacheKey = `productivity:${userId}`;
    
    // Check cache first
    const cached = cacheService.get<import('../types').ProductivityMetrics>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const metrics = await this.get<import('../types').ProductivityMetrics>('/productivity', { params: { userId } });
    
    // Cache the result
    cacheService.set(cacheKey, metrics);
    
    return metrics;
  }

  // ============================================
  // Risk Endpoints
  // ============================================

  /**
   * Get risks for a user with optional filters
   * @param userId User ID
   * @param filters Optional risk filters
   * @returns Array of risks
   */
  async getRisks(userId: string, filters?: RiskFilters): Promise<Risk[]> {
    const cacheKey = `risks:${userId}:${JSON.stringify(filters || {})}`;
    
    // Check cache first
    const cached = cacheService.get<Risk[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const params: any = { userId };
    if (filters?.severity) params.severity = filters.severity.join(',');
    if (filters?.status) params.status = filters.status.join(',');
    if (filters?.category) params.category = filters.category.join(',');

    const risks = await this.get<Risk[]>('/risks', { params });
    
    // Cache the result
    cacheService.set(cacheKey, risks);
    
    return risks;
  }

  /**
   * Update risk status
   * @param riskId Risk ID
   * @param status New status
   */
  async updateRiskStatus(riskId: string, status: string): Promise<void> {
    await this.patch(`/risks/${riskId}`, { status });
    
    // Invalidate risk caches
    cacheService.invalidatePattern('risks:.*');
  }

  // ============================================
  // Insights Endpoints
  // ============================================

  /**
   * Get learning insights for a user
   * @param userId User ID
   * @returns Array of learning insights
   */
  async getInsights(userId: string): Promise<LearningInsight[]> {
    const cacheKey = `insights:${userId}`;
    
    // Check cache first
    const cached = cacheService.get<LearningInsight[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const insights = await this.get<LearningInsight[]>('/insights', { params: { userId } });
    
    // Cache the result
    cacheService.set(cacheKey, insights);
    
    return insights;
  }

  /**
   * Save an insight for later review
   * @param insightId Insight ID
   */
  async saveInsight(insightId: string): Promise<void> {
    await this.post(`/insights/${insightId}/save`);
    
    // Invalidate insights cache
    cacheService.invalidatePattern('insights:.*');
  }

  /**
   * Get personalized recommendations for a user
   * @param userId User ID
   * @returns Array of recommendations
   */
  async getRecommendations(userId: string): Promise<Recommendation[]> {
    const cacheKey = `recommendations:${userId}`;
    
    // Check cache first
    const cached = cacheService.get<Recommendation[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const recommendations = await this.get<Recommendation[]>('/recommendations', { params: { userId } });
    
    // Cache the result
    cacheService.set(cacheKey, recommendations);
    
    return recommendations;
  }

  // ============================================
  // Achievement Endpoints
  // ============================================

  /**
   * Get achievements for a user
   * @param userId User ID
   * @returns Array of achievements
   */
  async getAchievements(userId: string): Promise<Achievement[]> {
    const cacheKey = `achievements:${userId}`;
    
    // Check cache first
    const cached = cacheService.get<Achievement[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const achievements = await this.get<Achievement[]>('/achievements', { params: { userId } });
    
    // Cache the result
    cacheService.set(cacheKey, achievements);
    
    return achievements;
  }

  // ============================================
  // Settings Endpoints
  // ============================================

  /**
   * Get user settings
   * @param userId User ID
   * @returns User settings
   */
  async getSettings(userId: string): Promise<UserSettings> {
    const cacheKey = `settings:${userId}`;
    
    // Check cache first
    const cached = cacheService.get<UserSettings>(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from API
    const settings = await this.get<UserSettings>(`/settings/${userId}`);
    
    // Cache the result
    cacheService.set(cacheKey, settings);
    
    return settings;
  }

  /**
   * Update user settings
   * @param userId User ID
   * @param settings Partial settings to update
   */
  async updateSettings(userId: string, settings: Partial<UserSettings>): Promise<void> {
    await this.patch(`/settings/${userId}`, settings);
    
    // Invalidate settings cache
    cacheService.invalidate(`settings:${userId}`);
  }

  // ============================================
  // Feedback Endpoint
  // ============================================

  /**
   * Submit user feedback
   * @param feedback Feedback data
   */
  async submitFeedback(feedback: Feedback): Promise<void> {
    await this.post('/feedback', feedback);
  }

  // ============================================
  // Activity Endpoints (Extension Sync)
  // ============================================

  async postActivity(activity: { userId: string; type: string; data: any; timestamp: string }): Promise<void> {
    await this.post('/api/activity', activity)
  }

  async getActivities(userId: string): Promise<any[]> {
    const cacheKey = `activities:${userId}`
    const cached = cacheService.get<any[]>(cacheKey)
    if (cached) return cached

    // TODO: Replace with real API endpoint when backend supports it
    const stored = localStorage.getItem(`codepartner_activities_${userId}`)
    const activities = stored ? JSON.parse(stored) : []
    cacheService.set(cacheKey, activities)
    return activities
  }

  // ============================================
  // User Token Endpoints
  // ============================================

  generateUserToken(userId: string): string {
    const token = 'cptkn_' + userId + '_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 8)
    localStorage.setItem(`codepartner_user_token_${userId}`, token)
    return token
  }

  getUserToken(userId: string): string | null {
    return localStorage.getItem(`codepartner_user_token_${userId}`)
  }
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;
