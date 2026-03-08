// User Types
export interface User {
  userId: string
  email: string
  preferredLanguage: 'en' | 'hi' | 'ta' | 'te'
  skillLevel: 'beginner' | 'intermediate' | 'advanced'
  timezone: string
  createdAt: string
  lastLoginAt: string
  settings: UserSettings
}

export interface UserSettings {
  userId: string
  language: 'en' | 'hi' | 'ta' | 'te'
  timezone: string
  notifications: NotificationPreferences
  visualization: VisualizationPreferences
}

export interface NotificationPreferences {
  emailNotifications: boolean
  riskAlerts: boolean
  achievementNotifications: boolean
  weeklyReports: boolean
}

export interface VisualizationPreferences {
  colorScheme: 'default' | 'colorblind' | 'dark'
  chartType: 'line' | 'bar'
  defaultTimeRange: 'week' | 'month' | 'quarter'
  dashboardMetrics: string[]
}

// Session Types
export interface Session {
  sessionId: string
  userId: string
  startTime: string
  endTime: string
  duration: number
  filesModified: string[]
  summary: string
  retrospective: string
  metrics: SessionMetrics
  signals?: Signal[]
}

export interface SessionMetrics {
  linesAdded: number
  linesDeleted: number
  commits: number
  signalsReceived: number
  risksDetected: number
}

export interface SessionFilters {
  searchTerm: string
  dateRange: { start: Date; end: Date } | null
  durationRange: { min: number; max: number } | null
}

// Signal Types
export interface Signal {
  signalId: string
  sessionId: string
  timestamp: string
  type: 'time_wasting' | 'pattern_detected' | 'suggestion'
  severity: 'info' | 'warning' | 'critical'
  message: string
  context: {
    file: string
    line: number
    code: string
  }
}

// Risk Types
export interface Risk {
  riskId: string
  userId: string
  sessionId: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  category: 'security' | 'performance' | 'reliability' | 'maintainability'
  detectionDate: string
  affectedFiles: string[]
  description: string
  analysis: string
  recommendations: string[]
  status: 'open' | 'acknowledged' | 'resolved'
  resolvedDate: string | null
}

export interface RiskSummary {
  critical: number
  high: number
  medium: number
  low: number
  total: number
}

export interface RiskFilters {
  severity?: Risk['severity'][]
  status?: Risk['status'][]
  category?: Risk['category'][]
}

// Skill Types
export interface SkillMetric {
  userId: string
  skillArea: 'code_quality' | 'testing' | 'architecture' | 'security' | 'performance'
  level: number
  timestamp: string
  evidence: string[]
  trend?: 'improving' | 'stable' | 'declining'
}

export interface SkillData {
  codeQuality: SkillMetric[]
  testing: SkillMetric[]
  architecture: SkillMetric[]
  security: SkillMetric[]
  performance: SkillMetric[]
}

export interface TimeRange {
  type: 'week' | 'month' | 'quarter' | 'year'
  start: Date
  end: Date
}

// Achievement Types
export interface Achievement {
  achievementId: string
  userId: string
  title: string
  description: string
  icon: string
  category: 'sessions' | 'skills' | 'quality' | 'consistency'
  earned: boolean
  earnedDate: string | null
  requirements: AchievementRequirement[]
  progress: number
}

export interface AchievementRequirement {
  description: string
  target: number
  current: number
  completed: boolean
}

export interface AchievementSummary {
  totalAchievements: number
  earnedAchievements: number
  completionPercentage: number
  byCategory: Record<string, number>
}

// Learning Insights Types
export interface LearningInsight {
  insightId: string
  userId: string
  category: 'testing' | 'architecture' | 'performance' | 'security'
  title: string
  description: string
  frequency: number
  resources: Resource[]
  saved: boolean
  timestamp: string
}

export interface Resource {
  title: string
  url: string
  type: 'article' | 'video' | 'documentation'
}

export interface Recommendation {
  recommendationId: string
  skillGap: string
  priority: number
  suggestedActions: string[]
  resources: Resource[]
}

// Productivity Types
export interface ProductivityMetrics {
  sessionFrequency: number
  averageDuration: number
  totalSessions: number
  peakHours: number[]
  peakDays: string[]
  trends: {
    commits: TrendData[]
    filesModified: TrendData[]
    linesChanged: TrendData[]
  }
}

export interface TrendData {
  date: string
  value: number
}

export interface ActivityData {
  day: string
  hour: number
  intensity: number
}

// Feedback Types
export interface Feedback {
  feedbackId: string
  userId: string
  feedbackType: 'signal' | 'risk' | 'retrospective' | 'general'
  rating: number
  comment: string
  context: Record<string, any>
  createdAt: string
}

// Export Types
export interface ExportOptions {
  format: 'pdf' | 'csv'
  data: any[]
  filename: string
  includeCharts?: boolean
  metadata?: ExportMetadata
}

export interface ExportMetadata {
  exportDate: string
  userId: string
  dateRange: { start: string; end: string }
}

// Auth Types
export interface CognitoUser {
  userId: string
  email: string
  fullName: string
  preferredLanguage: string
  skillLevel: string
  sessionToken: string
  tokenExpiry: number
}

export interface AuthContextType {
  user: CognitoUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (fullName: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshToken: () => Promise<void>
}
