# Design Document: Web Dashboard

## Overview

The Web Dashboard is a comprehensive React-based single-page application (SPA) that provides CodePartner users with a centralized interface to view coding session history, track skill progression, analyze productivity trends, review detected risks, and manage preferences. Built with modern web technologies (React 18, Vite, TypeScript, Tailwind CSS), the dashboard integrates seamlessly with the existing AWS backend infrastructure, sharing authentication (AWS Cognito) and data sources (DynamoDB tables) with the VS Code extension.

### Key Design Goals

1. **Seamless Integration**: Share authentication and data infrastructure with the VS Code extension
2. **Real-time Synchronization**: Keep dashboard data current with extension activity through polling
3. **Responsive Design**: Support desktop, tablet, and mobile devices with adaptive layouts
4. **Performance**: Achieve fast load times through lazy loading, caching, and optimization
5. **Accessibility**: Ensure WCAG 2.1 AA compliance with keyboard navigation and screen reader support
6. **Multilingual Support**: Provide UI in English, Hindi, Tamil, and Telugu
7. **Data Visualization**: Present complex metrics through interactive charts and graphs
8. **Security**: Implement secure authentication, HTTPS, and input validation

### Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5 for fast development and optimized production builds
- **Styling**: Tailwind CSS 3 for utility-first responsive design
- **State Management**: React Context API with custom hooks for global state
- **Data Fetching**: Axios with custom hooks for API integration
- **Charts**: Recharts for interactive data visualizations
- **Authentication**: AWS Amplify Auth for Cognito integration
- **Internationalization**: react-i18next for multilingual support
- **Export**: jsPDF for PDF generation, Papa Parse for CSV export
- **Testing**: Vitest for unit tests, React Testing Library for component tests

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Browser"
        UI[React SPA]
        Auth[Auth Module]
        State[State Management]
        Cache[Response Cache]
        Sync[Sync Service]
    end
    
    subgraph "AWS Cloud"
        APIGW[API Gateway]
        Cognito[AWS Cognito]
        
        subgraph "Lambda Functions"
            SessionLambda[Session Analyzer]
            SkillLambda[Adaptive Mentor]
            RiskLambda[Production Predictor]
            SignalLambda[Signal Detector]
            FeedbackLambda[Feedback]
        end
        
        subgraph "Data Layer"
            SessionsDB[(Sessions Table)]
            SkillsDB[(Skills Table)]
            RisksDB[(Risks Table)]
            SignalsDB[(Signals Table)]
            UsersDB[(Users Table)]
            FeedbackDB[(Feedback Table)]
        end
        
        S3[S3 Audio Bucket]
    end
    
    UI --> Auth
    UI --> State
    UI --> Sync
    Auth --> Cognito
    UI --> APIGW
    APIGW --> SessionLambda
    APIGW --> SkillLambda
    APIGW --> RiskLambda
    APIGW --> SignalLambda
    APIGW --> FeedbackLambda
    SessionLambda --> SessionsDB
    SessionLambda --> SignalsDB
    SkillLambda --> SkillsDB
    SkillLambda --> UsersDB
    RiskLambda --> RisksDB
    SignalLambda --> SignalsDB
    FeedbackLambda --> FeedbackDB
    Sync --> APIGW
    State --> Cache
```

### Component Architecture

```mermaid
graph TB
    subgraph "Application Shell"
        App[App Component]
        Router[React Router]
        Layout[Layout Component]
        Nav[Navigation]
    end
    
    subgraph "Feature Modules"
        Auth[Authentication]
        Sessions[Session History]
        Skills[Skill Tracking]
        Productivity[Productivity Analytics]
        Risks[Risk Management]
        Insights[Learning Insights]
        Achievements[Achievements]
        Settings[Settings]
    end
    
    subgraph "Shared Components"
        Charts[Chart Components]
        Tables[Data Tables]
        Filters[Filter Components]
        Export[Export Service]
        ErrorBoundary[Error Boundary]
    end
    
    subgraph "Services"
        API[API Service]
        AuthService[Auth Service]
        SyncService[Sync Service]
        CacheService[Cache Service]
        I18n[i18n Service]
    end
    
    App --> Router
    Router --> Layout
    Layout --> Nav
    Layout --> Auth
    Layout --> Sessions
    Layout --> Skills
    Layout --> Productivity
    Layout --> Risks
    Layout --> Insights
    Layout --> Achievements
    Layout --> Settings
    
    Sessions --> Charts
    Skills --> Charts
    Productivity --> Charts
    Risks --> Tables
    
    Sessions --> Filters
    Risks --> Filters
    
    Sessions --> Export
    Skills --> Export
    Productivity --> Export
    
    Auth --> AuthService
    Sessions --> API
    Skills --> API
    Risks --> API
    
    API --> CacheService
    Layout --> SyncService
    App --> I18n
```

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant AuthService
    participant APIService
    participant Cache
    participant SyncService
    participant Backend
    
    User->>UI: Navigate to Dashboard
    UI->>AuthService: Check Auth Status
    AuthService->>Backend: Validate Token
    Backend-->>AuthService: Token Valid
    AuthService-->>UI: Authenticated
    
    UI->>APIService: Request Sessions
    APIService->>Cache: Check Cache
    Cache-->>APIService: Cache Miss
    APIService->>Backend: GET /sessions
    Backend-->>APIService: Session Data
    APIService->>Cache: Store Response
    APIService-->>UI: Render Sessions
    
    SyncService->>Backend: Poll for Updates
    Backend-->>SyncService: New Data Available
    SyncService->>Cache: Invalidate Cache
    SyncService->>UI: Trigger Refresh
    UI->>APIService: Request Updated Data
    APIService->>Backend: GET /sessions
    Backend-->>APIService: Updated Data
    APIService-->>UI: Update Display
```

## Components and Interfaces

### Core Components

#### 1. Authentication Module

**Purpose**: Manage user authentication with AWS Cognito

**Key Components**:
- `LoginPage`: Login form with email/password inputs
- `AuthProvider`: Context provider for authentication state
- `useAuth`: Custom hook for accessing auth state and methods
- `ProtectedRoute`: Route wrapper requiring authentication

**Interface**:
```typescript
interface AuthContextType {
  user: CognitoUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

interface CognitoUser {
  userId: string;
  email: string;
  preferredLanguage: string;
  skillLevel: string;
  sessionToken: string;
  tokenExpiry: number;
}
```

#### 2. Session History Module

**Purpose**: Display and manage coding session history

**Key Components**:
- `SessionList`: Paginated list of sessions
- `SessionCard`: Individual session summary card
- `SessionDetail`: Detailed session view with retrospective
- `SessionFilters`: Search and filter controls

**Interface**:
```typescript
interface Session {
  sessionId: string;
  userId: string;
  startTime: string;
  endTime: string;
  duration: number;
  filesModified: string[];
  summary: string;
  retrospective: string;
  metrics: SessionMetrics;
}

interface SessionMetrics {
  linesAdded: number;
  linesDeleted: number;
  commits: number;
  signalsReceived: number;
  risksDetected: number;
}

interface SessionFilters {
  searchTerm: string;
  dateRange: { start: Date; end: Date } | null;
  durationRange: { min: number; max: number } | null;
}
```

#### 3. Skill Tracking Module

**Purpose**: Visualize skill progression over time

**Key Components**:
- `SkillDashboard`: Overview of all skill metrics
- `SkillChart`: Line chart showing skill progression
- `SkillCard`: Individual skill metric card
- `TimeRangeSelector`: Control for selecting time periods

**Interface**:
```typescript
interface SkillMetric {
  userId: string;
  skillArea: string;
  level: number;
  timestamp: string;
  evidence: string[];
}

interface SkillData {
  codeQuality: SkillMetric[];
  testing: SkillMetric[];
  architecture: SkillMetric[];
  security: SkillMetric[];
  performance: SkillMetric[];
}

interface TimeRange {
  type: 'week' | 'month' | 'quarter' | 'year';
  start: Date;
  end: Date;
}
```

#### 4. Productivity Analytics Module

**Purpose**: Analyze and visualize productivity trends

**Key Components**:
- `ProductivityDashboard`: Overview of productivity metrics
- `ActivityHeatmap`: Heatmap of coding activity by day/time
- `TrendChart`: Line/bar charts for various metrics
- `ProductivityInsights`: Calculated insights and recommendations

**Interface**:
```typescript
interface ProductivityMetrics {
  sessionFrequency: number;
  averageDuration: number;
  totalSessions: number;
  peakHours: number[];
  peakDays: string[];
  trends: {
    commits: TrendData[];
    filesModified: TrendData[];
    linesChanged: TrendData[];
  };
}

interface TrendData {
  date: string;
  value: number;
}

interface ActivityData {
  day: string;
  hour: number;
  intensity: number;
}
```

#### 5. Risk Management Module

**Purpose**: Display and manage detected production risks

**Key Components**:
- `RiskDashboard`: Overview of risks by severity
- `RiskList`: Filterable list of risks
- `RiskDetail`: Detailed risk analysis and recommendations
- `RiskTrendChart`: Chart showing risk trends over time

**Interface**:
```typescript
interface Risk {
  riskId: string;
  userId: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  detectionDate: string;
  affectedFiles: string[];
  description: string;
  analysis: string;
  recommendations: string[];
  status: 'open' | 'acknowledged' | 'resolved';
}

interface RiskSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}
```

#### 6. Learning Insights Module

**Purpose**: Provide personalized learning recommendations

**Key Components**:
- `InsightsDashboard`: Overview of learning insights
- `RecommendationCard`: Individual recommendation display
- `InsightCategories`: Categorized insights by topic
- `SavedInsights`: User-saved insights for later review

**Interface**:
```typescript
interface LearningInsight {
  insightId: string;
  userId: string;
  category: 'testing' | 'architecture' | 'performance' | 'security';
  title: string;
  description: string;
  frequency: number;
  resources: Resource[];
  saved: boolean;
  timestamp: string;
}

interface Resource {
  title: string;
  url: string;
  type: 'article' | 'video' | 'documentation';
}

interface Recommendation {
  recommendationId: string;
  skillGap: string;
  priority: number;
  suggestedActions: string[];
  resources: Resource[];
}
```

#### 7. Achievements Module

**Purpose**: Display user achievements and milestones

**Key Components**:
- `AchievementsDashboard`: Grid of achievements
- `AchievementCard`: Individual achievement display
- `MilestoneProgress`: Progress bars for ongoing goals
- `AchievementCategories`: Categorized achievement view

**Interface**:
```typescript
interface Achievement {
  achievementId: string;
  title: string;
  description: string;
  icon: string;
  category: 'sessions' | 'skills' | 'quality' | 'consistency';
  earned: boolean;
  earnedDate: string | null;
  requirements: string[];
  progress: number;
}

interface AchievementSummary {
  totalAchievements: number;
  earnedAchievements: number;
  completionPercentage: number;
  byCategory: Record<string, number>;
}
```

#### 8. Settings Module

**Purpose**: Manage user preferences and configuration

**Key Components**:
- `SettingsPage`: Main settings interface
- `LanguageSelector`: Language preference control
- `NotificationSettings`: Notification preferences
- `VisualizationSettings`: Chart and display preferences

**Interface**:
```typescript
interface UserSettings {
  userId: string;
  language: 'en' | 'hi' | 'ta' | 'te';
  timezone: string;
  notifications: NotificationPreferences;
  visualization: VisualizationPreferences;
}

interface NotificationPreferences {
  emailNotifications: boolean;
  riskAlerts: boolean;
  achievementNotifications: boolean;
  weeklyReports: boolean;
}

interface VisualizationPreferences {
  colorScheme: 'default' | 'colorblind' | 'dark';
  chartType: 'line' | 'bar';
  defaultTimeRange: 'week' | 'month' | 'quarter';
  dashboardMetrics: string[];
}
```

### Shared Components

#### Chart Components

**Purpose**: Reusable chart components for data visualization

**Components**:
- `LineChart`: Time-series line chart
- `BarChart`: Categorical bar chart
- `PieChart`: Proportional pie chart
- `Heatmap`: Activity heatmap
- `ChartTooltip`: Custom tooltip for charts
- `ChartLegend`: Custom legend component

**Interface**:
```typescript
interface ChartProps {
  data: any[];
  xKey: string;
  yKey: string;
  title?: string;
  height?: number;
  responsive?: boolean;
  onDataPointClick?: (data: any) => void;
}

interface HeatmapProps {
  data: ActivityData[];
  colorScale: string[];
  onCellClick?: (day: string, hour: number) => void;
}
```

#### Filter Components

**Purpose**: Reusable filtering and search components

**Components**:
- `SearchInput`: Debounced search input
- `DateRangePicker`: Date range selection
- `MultiSelect`: Multi-select dropdown
- `RangeSlider`: Numeric range slider

#### Export Service

**Purpose**: Generate downloadable reports

**Components**:
- `ExportButton`: Trigger export action
- `PDFExporter`: Generate PDF reports
- `CSVExporter`: Generate CSV files

**Interface**:
```typescript
interface ExportOptions {
  format: 'pdf' | 'csv';
  data: any[];
  filename: string;
  includeCharts?: boolean;
  metadata?: ExportMetadata;
}

interface ExportMetadata {
  exportDate: string;
  userId: string;
  dateRange: { start: string; end: string };
}
```

### Services

#### API Service

**Purpose**: Centralized API communication layer

**Methods**:
```typescript
class APIService {
  // Session endpoints
  getSessions(userId: string, filters?: SessionFilters): Promise<Session[]>
  getSession(sessionId: string): Promise<Session>
  getRetrospective(sessionId: string): Promise<string>
  
  // Skill endpoints
  getSkillMetrics(userId: string, timeRange?: TimeRange): Promise<SkillData>
  
  // Risk endpoints
  getRisks(userId: string, filters?: RiskFilters): Promise<Risk[]>
  updateRiskStatus(riskId: string, status: string): Promise<void>
  
  // Insights endpoints
  getInsights(userId: string): Promise<LearningInsight[]>
  saveInsight(insightId: string): Promise<void>
  getRecommendations(userId: string): Promise<Recommendation[]>
  
  // Achievement endpoints
  getAchievements(userId: string): Promise<Achievement[]>
  
  // Settings endpoints
  getSettings(userId: string): Promise<UserSettings>
  updateSettings(userId: string, settings: Partial<UserSettings>): Promise<void>
  
  // Feedback endpoint
  submitFeedback(feedback: Feedback): Promise<void>
}
```

#### Sync Service

**Purpose**: Maintain real-time data synchronization

**Methods**:
```typescript
class SyncService {
  startPolling(): void
  stopPolling(): void
  checkForUpdates(): Promise<boolean>
  handleVisibilityChange(): void
  retryWithBackoff(fn: () => Promise<any>, maxRetries: number): Promise<any>
}

interface SyncConfig {
  activePollingInterval: number; // 30 seconds
  inactivePollingInterval: number; // 5 minutes
  inactivityThreshold: number; // 5 minutes
  maxRetries: number; // 3
}
```

#### Cache Service

**Purpose**: Cache API responses to reduce backend load

**Methods**:
```typescript
class CacheService {
  get<T>(key: string): T | null
  set<T>(key: string, value: T, ttl: number): void
  invalidate(key: string): void
  invalidatePattern(pattern: string): void
  clear(): void
}

interface CacheEntry<T> {
  value: T;
  expiry: number;
}
```

#### i18n Service

**Purpose**: Manage internationalization and localization

**Configuration**:
```typescript
interface I18nConfig {
  supportedLanguages: ['en', 'hi', 'ta', 'te'];
  fallbackLanguage: 'en';
  resources: Record<string, Record<string, string>>;
}

// Translation keys structure
interface TranslationKeys {
  common: {
    loading: string;
    error: string;
    retry: string;
    save: string;
    cancel: string;
  };
  auth: {
    login: string;
    logout: string;
    email: string;
    password: string;
  };
  sessions: {
    title: string;
    duration: string;
    filesModified: string;
  };
  // ... more namespaces
}
```

## Data Models

### User Model

```typescript
interface User {
  userId: string;
  email: string;
  preferredLanguage: 'en' | 'hi' | 'ta' | 'te';
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  timezone: string;
  createdAt: string;
  lastLoginAt: string;
  settings: UserSettings;
}
```

### Session Model

```typescript
interface Session {
  sessionId: string;
  userId: string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  duration: number; // seconds
  filesModified: string[];
  summary: string;
  retrospective: string;
  metrics: {
    linesAdded: number;
    linesDeleted: number;
    commits: number;
    signalsReceived: number;
    risksDetected: number;
  };
  signals: Signal[];
}
```

### Signal Model

```typescript
interface Signal {
  signalId: string;
  sessionId: string;
  timestamp: string;
  type: 'time_wasting' | 'pattern_detected' | 'suggestion';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  context: {
    file: string;
    line: number;
    code: string;
  };
}
```

### Risk Model

```typescript
interface Risk {
  riskId: string;
  userId: string;
  sessionId: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'security' | 'performance' | 'reliability' | 'maintainability';
  detectionDate: string;
  affectedFiles: string[];
  description: string;
  analysis: string;
  recommendations: string[];
  status: 'open' | 'acknowledged' | 'resolved';
  resolvedDate: string | null;
}
```

### Skill Model

```typescript
interface SkillMetric {
  userId: string;
  skillArea: 'code_quality' | 'testing' | 'architecture' | 'security' | 'performance';
  level: number; // 0-100
  timestamp: string;
  evidence: string[];
  trend: 'improving' | 'stable' | 'declining';
}
```

### Achievement Model

```typescript
interface Achievement {
  achievementId: string;
  userId: string;
  title: string;
  description: string;
  icon: string;
  category: 'sessions' | 'skills' | 'quality' | 'consistency';
  earned: boolean;
  earnedDate: string | null;
  requirements: AchievementRequirement[];
  progress: number; // 0-100
}

interface AchievementRequirement {
  description: string;
  target: number;
  current: number;
  completed: boolean;
}
```

### Feedback Model

```typescript
interface Feedback {
  feedbackId: string;
  userId: string;
  feedbackType: 'signal' | 'risk' | 'retrospective' | 'general';
  rating: number; // 1-5
  comment: string;
  context: Record<string, any>;
  createdAt: string;
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid Credentials Authenticate Successfully

*For any* valid user credentials (email and password), when submitted to the Auth_Service, authentication should succeed and grant access to the dashboard.

**Validates: Requirements 1.2**

### Property 2: Invalid Credentials Display Error

*For any* invalid user credentials, when submitted to the Auth_Service, authentication should fail and display a descriptive error message without granting access.

**Validates: Requirements 1.3**

### Property 3: Logout Clears Authentication State

*For any* authenticated user session, when the logout function is called, the session token should be cleared and subsequent API requests should require re-authentication.

**Validates: Requirements 1.7**

### Property 4: Sessions Display in Reverse Chronological Order

*For any* set of sessions retrieved from the Session_Store, they should be displayed with the most recent session first (sorted by start_time descending).

**Validates: Requirements 2.2**

### Property 5: Session Display Contains Required Fields

*For any* session displayed in the session list, the rendered output should include date, duration, files modified, and summary.

**Validates: Requirements 2.3**

### Property 6: Session Detail Shows Full Information

*For any* session, when clicked, the detail view should display the full retrospective and detailed metrics.

**Validates: Requirements 2.4**

### Property 7: API Errors Display User-Friendly Messages

*For any* Backend_API error response, the Web_Dashboard should display a user-friendly error message (not raw error codes or stack traces).

**Validates: Requirements 2.7, 14.1**

### Property 8: Search Filters Sessions Correctly

*For any* search term entered, the filtered session list should only include sessions where the search term appears in file names, dates, or content.

**Validates: Requirements 3.2**

### Property 9: Date Range Filters Sessions

*For any* date range filter applied, the filtered session list should only include sessions with start_time within the specified range.

**Validates: Requirements 3.3**

### Property 10: Duration Range Filters Sessions

*For any* duration range filter applied, the filtered session list should only include sessions with duration within the specified range.

**Validates: Requirements 3.4**

### Property 11: Filter Result Count Matches Actual Results

*For any* active filters, the displayed result count should equal the number of sessions in the filtered list.

**Validates: Requirements 3.6**

### Property 12: Clear Filters Restores Original State

*For any* set of applied filters, when the clear filters button is clicked, the session list should return to its original unfiltered state.

**Validates: Requirements 3.7**

### Property 13: Skill Metrics Include All Dimensions

*For any* skill data retrieved, the display should include metrics for code quality, testing, and architecture dimensions.

**Validates: Requirements 4.3**

### Property 14: Chart Tooltips Display Exact Values

*For any* data point on a chart, when hovered, the tooltip should display the exact metric value and date.

**Validates: Requirements 4.4**

### Property 15: Time Range Selection Filters Skill Data

*For any* time range selected (week, month, quarter, year), the skill chart should display only data points within that range.

**Validates: Requirements 4.5**

### Property 16: Significant Improvements Have Visual Indicators

*For any* skill metric showing significant improvement (defined threshold), the chart should display a visual indicator at that point.

**Validates: Requirements 4.6**

### Property 17: Average Session Duration Calculated Correctly

*For any* set of sessions, the displayed average session duration should equal the sum of all durations divided by the count of sessions.

**Validates: Requirements 5.4**

### Property 18: Peak Productivity Periods Identified Correctly

*For any* activity data, the identified peak productivity periods should be the time ranges with the highest activity intensity.

**Validates: Requirements 5.5**

### Property 19: Productivity Trends Display Multiple Metrics

*For any* productivity view, the trends should include data for code commits, files modified, and lines changed.

**Validates: Requirements 5.6**

### Property 20: View Toggle Updates Chart Display

*For any* chart with view toggle (daily, weekly, monthly), changing the view should update the chart to aggregate data according to the selected period.

**Validates: Requirements 5.7**

### Property 21: Risks Categorized by Severity

*For any* set of risks retrieved, they should be grouped and displayed by severity levels (critical, high, medium, low).

**Validates: Requirements 6.2**

### Property 22: Risk Display Contains Required Fields

*For any* risk displayed, the rendered output should include detection date, affected files, and description.

**Validates: Requirements 6.3**

### Property 23: Risk Counts Match Actual Risks

*For any* risk category, the displayed count should equal the number of risks with that severity level.

**Validates: Requirements 6.4**

### Property 24: Risk Detail Shows Analysis and Recommendations

*For any* risk, when clicked, the detail view should display detailed analysis and recommended actions.

**Validates: Requirements 6.5**

### Property 25: Risk Status Update Persists

*For any* risk, when marked as acknowledged or resolved, the status change should persist and be reflected in subsequent retrievals.

**Validates: Requirements 6.7**

### Property 26: Insights Categorized by Topic

*For any* set of learning insights, they should be grouped by topic (testing, architecture, performance, security).

**Validates: Requirements 7.4**

### Property 27: Pattern Frequency Calculated Correctly

*For any* specific pattern or issue, the displayed frequency should equal the count of occurrences in the data.

**Validates: Requirements 7.5**

### Property 28: Resource Links Included When Available

*For any* insight with available learning resources, the display should include links to those resources.

**Validates: Requirements 7.6**

### Property 29: Saved Insights Persist and Retrieve

*For any* insight, when saved for later review, it should be retrievable in the saved insights view.

**Validates: Requirements 7.7**

### Property 30: Language Change Updates All UI Text

*For any* language selection change, all UI text content should update to the selected language.

**Validates: Requirements 8.3**

### Property 31: Settings Changes Persist

*For any* user setting change, when saved, the new value should persist and be reflected when settings are retrieved again.

**Validates: Requirements 8.2, 8.4, 8.5, 8.6**

### Property 32: Achievement Display Contains Required Elements

*For any* earned achievement, the display should include icon, title, and description.

**Validates: Requirements 9.2**

### Property 33: Locked Achievements Show Requirements

*For any* locked achievement, the display should include requirements for unlocking.

**Validates: Requirements 9.3**

### Property 34: Milestone Progress Bars Display

*For any* ongoing milestone goal, a progress bar should be displayed showing completion percentage.

**Validates: Requirements 9.4**

### Property 35: Achievement Dates Display for Earned

*For any* earned achievement, the display should show the date when it was earned.

**Validates: Requirements 9.5**

### Property 36: Achievements Categorized by Type

*For any* set of achievements, they should be grouped by type (sessions, skills, quality, consistency).

**Validates: Requirements 9.6**

### Property 37: Achievement Completion Percentage Calculated Correctly

*For any* user, the displayed completion percentage should equal (earned achievements / total achievements) * 100.

**Validates: Requirements 9.7**

### Property 38: Export Generates Correct Format

*For any* export request with format selection (PDF or CSV), the generated file should be in the requested format.

**Validates: Requirements 10.2**

### Property 39: Export Contains Visible Data

*For any* export operation, the generated report should include all data currently visible in the view.

**Validates: Requirements 10.3**

### Property 40: Export Triggers Download

*For any* successful export operation, a browser download should be triggered with the generated file.

**Validates: Requirements 10.5**

### Property 41: Export Includes Metadata

*For any* exported report, it should include metadata (export date, user, date range).

**Validates: Requirements 10.6**

### Property 42: Export Errors Provide Retry Option

*For any* failed export operation, the error message should include a retry button.

**Validates: Requirements 10.7**


### Property 43: Charts Adapt to Screen Width

*For any* chart component, when the viewport width changes, the chart should resize to fit the available width while maintaining aspect ratio.

**Validates: Requirements 11.6**

### Property 44: Sync Updates Display Without Refresh

*For any* new data detected by the Sync_Service, the Web_Dashboard should update the display without requiring a page refresh.

**Validates: Requirements 12.2**

### Property 45: Sync Indicator Displays During Synchronization

*For any* active synchronization operation, a visual indicator should be displayed to inform the user.

**Validates: Requirements 12.6**

### Property 46: Sync Retry Uses Exponential Backoff

*For any* failed synchronization attempt, retries should use exponential backoff (retry 1: 1s, retry 2: 2s, retry 3: 4s) up to 3 attempts.

**Validates: Requirements 12.7**

### Property 47: API Responses Cached for Duration

*For any* API response, it should be cached for 5 minutes, and subsequent requests within that period should return cached data.

**Validates: Requirements 13.3**

### Property 48: Error Types Distinguished

*For any* error, the Web_Dashboard should distinguish between network errors, authentication errors, and data errors with different messages.

**Validates: Requirements 14.2**

### Property 49: Recoverable Errors Provide Retry

*For any* recoverable error (network timeout, temporary server error), the error message should include a retry button.

**Validates: Requirements 14.3**

### Property 50: Errors Logged to Console

*For any* error that occurs, it should be logged to the browser console with relevant context for debugging.

**Validates: Requirements 14.4**

### Property 51: Success Messages Display and Auto-Dismiss

*For any* successful user action, a success message should display and automatically dismiss after 3 seconds.

**Validates: Requirements 14.5, 14.6**

### Property 52: Error Messages Include Help Links When Available

*For any* error with available additional guidance, the error message should include a help link.

**Validates: Requirements 14.7**

### Property 53: All Interactive Elements Keyboard Accessible

*For any* interactive element (button, link, input, select), it should be accessible and operable via keyboard navigation.

**Validates: Requirements 15.1**

### Property 54: Tab Order Follows Logical Sequence

*For any* view, the tab order should follow a logical sequence (top to bottom, left to right).

**Validates: Requirements 15.2**

### Property 55: Interactive Components Have ARIA Labels

*For any* interactive component, it should have appropriate ARIA labels for screen reader accessibility.

**Validates: Requirements 15.3**

### Property 56: Charts Provide Text Alternatives

*For any* chart visualization, a text alternative should be available describing the data.

**Validates: Requirements 15.4**

### Property 57: Text Contrast Meets Minimum Ratio

*For any* text content, the contrast ratio between text and background should be at least 4.5:1.

**Validates: Requirements 15.5**

### Property 58: Dynamic Updates Announced to Screen Readers

*For any* dynamic content update, screen readers should receive an announcement via ARIA live regions.

**Validates: Requirements 15.6**

### Property 59: All Features Operable by Keyboard Only

*For any* feature or function, it should be fully operable using only keyboard input (no mouse required).

**Validates: Requirements 15.7**

### Property 60: Language Preference Read from Profile

*For any* authenticated user, the Web_Dashboard should detect and apply the preferred language from their profile settings.

**Validates: Requirements 16.2**

### Property 61: Locale Formatting Applied to Dates and Numbers

*For any* date, time, or number displayed, it should be formatted according to the selected language locale.

**Validates: Requirements 16.5**

### Property 62: Chart Text Translated to Selected Language

*For any* chart, axis labels and legends should be displayed in the selected language.

**Validates: Requirements 16.6**

### Property 63: Missing Translations Fall Back to English

*For any* missing translation, the Web_Dashboard should display English text with a visual indicator.

**Validates: Requirements 16.7**

### Property 64: Active Navigation Section Highlighted

*For any* current view, the corresponding navigation menu item should be highlighted as active.

**Validates: Requirements 17.2**

### Property 65: Breadcrumbs Display for Nested Views

*For any* nested view (detail pages, sub-sections), breadcrumb navigation should be displayed showing the path.

**Validates: Requirements 17.4**

### Property 66: Navigation State Persists Across Refresh

*For any* navigation state, when the page is refreshed, the user should remain on the same view.

**Validates: Requirements 17.7**

### Property 67: Metric Selection Customizes Dashboard

*For any* metric selection change on the overview dashboard, the displayed metrics should update to match the selection.

**Validates: Requirements 18.1**

### Property 68: Chart Type Switching Updates Visualization

*For any* chart with type options (line, bar, pie), switching the type should update the visualization while preserving the data.

**Validates: Requirements 18.2**

### Property 69: Time Range Adjustment Updates All Visualizations

*For any* time range adjustment, all time-based visualizations should update to display data for the new range.

**Validates: Requirements 18.3**

### Property 70: Visualization Preferences Persist

*For any* visualization preference change, when saved, it should persist and be applied on subsequent visits.

**Validates: Requirements 18.4**

### Property 71: Preference Reset Restores Defaults

*For any* customized preference, when reset is triggered, the default visualization settings should be restored.

**Validates: Requirements 18.5**

### Property 72: Zoom and Pan Controls Function

*For any* chart with zoom/pan controls, using these controls should allow detailed data exploration.

**Validates: Requirements 18.6**

### Property 73: Metric Comparison Across Periods Works

*For any* metric with comparison enabled, data from different time periods should be displayed side-by-side or overlaid.

**Validates: Requirements 18.7**

### Property 74: Risk Resolution Updates Persist Across Platforms

*For any* risk marked as resolved in the Web_Dashboard, the status should be updated in the Risk_Store and visible in the CodePartner_Extension.

**Validates: Requirements 19.2**

### Property 75: Preference Updates Available to Extension

*For any* preference updated in the Web_Dashboard, it should be available to the CodePartner_Extension via the Backend_API.

**Validates: Requirements 19.3**

### Property 76: Retrospectives Consistent Across Platforms

*For any* session retrospective, the content displayed in the Web_Dashboard should match the retrospective generated by the CodePartner_Extension.

**Validates: Requirements 19.4**

### Property 77: Auth Tokens Included in API Requests

*For any* Backend_API request, the authentication token should be included in the request headers.

**Validates: Requirements 20.2**

### Property 78: Sensitive Data Not in Local Storage

*For any* sensitive data (passwords, full tokens), it should not be stored in browser local storage.

**Validates: Requirements 20.3**

### Property 79: User Inputs Validated and Sanitized

*For any* user input, it should be validated and sanitized before processing to prevent injection attacks.

**Validates: Requirements 20.5**


## Error Handling

### Error Classification

The Web Dashboard implements a comprehensive error handling strategy that classifies errors into distinct categories:

1. **Network Errors**: Connection failures, timeouts, DNS resolution failures
2. **Authentication Errors**: Invalid credentials, expired tokens, insufficient permissions
3. **Data Errors**: Invalid data format, missing required fields, constraint violations
4. **Client Errors**: Invalid user input, unsupported operations, state conflicts
5. **Server Errors**: Backend service failures, database errors, third-party service failures

### Error Handling Strategy

#### Global Error Boundary

```typescript
class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Display user-friendly error page
    this.setState({ hasError: true, error });
    
    // Optionally send to error tracking service
    // trackError(error, errorInfo);
  }
}
```

#### API Error Handling

```typescript
class APIError extends Error {
  constructor(
    public statusCode: number,
    public type: ErrorType,
    message: string,
    public recoverable: boolean = false
  ) {
    super(message);
  }
}

function handleAPIError(error: any): APIError {
  if (error.response) {
    // Server responded with error status
    const status = error.response.status;
    
    if (status === 401 || status === 403) {
      return new APIError(status, 'authentication', 'Please log in again', true);
    } else if (status >= 500) {
      return new APIError(status, 'server', 'Service temporarily unavailable', true);
    } else if (status >= 400) {
      return new APIError(status, 'client', error.response.data.message, false);
    }
  } else if (error.request) {
    // Request made but no response
    return new APIError(0, 'network', 'Network connection failed', true);
  }
  
  // Something else went wrong
  return new APIError(0, 'unknown', 'An unexpected error occurred', false);
}
```

#### User Feedback

All errors are presented to users through a consistent notification system:

```typescript
interface ErrorNotification {
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  recoverable: boolean;
  helpLink?: string;
  onRetry?: () => void;
}
```

Error messages follow these principles:
- Clear and concise language
- Avoid technical jargon
- Provide actionable guidance
- Include retry options for recoverable errors
- Link to help documentation when available

#### Retry Logic

For recoverable errors, the dashboard implements exponential backoff retry:

```typescript
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === maxRetries - 1) throw error;
      
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
}
```

#### Graceful Degradation

When non-critical features fail, the dashboard continues to function:

- If charts fail to load, display data in table format
- If real-time sync fails, allow manual refresh
- If export fails, provide alternative data access methods
- If translations are missing, fall back to English

### Logging Strategy

All errors are logged to the browser console with structured information:

```typescript
interface ErrorLog {
  timestamp: string;
  userId: string;
  errorType: string;
  message: string;
  stack?: string;
  context: Record<string, any>;
}

function logError(error: Error, context: Record<string, any>) {
  const log: ErrorLog = {
    timestamp: new Date().toISOString(),
    userId: getCurrentUserId(),
    errorType: error.constructor.name,
    message: error.message,
    stack: error.stack,
    context
  };
  
  console.error('[Dashboard Error]', log);
}
```

## Testing Strategy

### Dual Testing Approach

The Web Dashboard employs both unit testing and property-based testing to ensure comprehensive coverage:

**Unit Tests**: Focus on specific examples, edge cases, and integration points
**Property Tests**: Verify universal properties across all inputs through randomization

This dual approach ensures both concrete bug detection (unit tests) and general correctness verification (property tests).

### Testing Framework Configuration

**Unit Testing Stack**:
- Vitest for test runner and assertions
- React Testing Library for component testing
- MSW (Mock Service Worker) for API mocking
- @testing-library/user-event for user interaction simulation

**Property-Based Testing**:
- fast-check library for property-based testing in TypeScript
- Minimum 100 iterations per property test
- Each property test tagged with reference to design document property

### Unit Testing Strategy

#### Component Tests

Test individual React components in isolation:

```typescript
describe('SessionCard', () => {
  it('displays session date, duration, and summary', () => {
    const session = createMockSession();
    render(<SessionCard session={session} />);
    
    expect(screen.getByText(formatDate(session.startTime))).toBeInTheDocument();
    expect(screen.getByText(formatDuration(session.duration))).toBeInTheDocument();
    expect(screen.getByText(session.summary)).toBeInTheDocument();
  });
  
  it('navigates to detail view when clicked', async () => {
    const session = createMockSession();
    const onClickMock = vi.fn();
    render(<SessionCard session={session} onClick={onClickMock} />);
    
    await userEvent.click(screen.getByRole('button'));
    expect(onClickMock).toHaveBeenCalledWith(session.sessionId);
  });
});
```

#### Service Tests

Test API service methods with mocked responses:

```typescript
describe('APIService', () => {
  it('retrieves sessions for user', async () => {
    const mockSessions = [createMockSession(), createMockSession()];
    server.use(
      rest.get('/sessions', (req, res, ctx) => {
        return res(ctx.json(mockSessions));
      })
    );
    
    const sessions = await apiService.getSessions('user123');
    expect(sessions).toEqual(mockSessions);
  });
  
  it('handles API errors gracefully', async () => {
    server.use(
      rest.get('/sessions', (req, res, ctx) => {
        return res(ctx.status(500));
      })
    );
    
    await expect(apiService.getSessions('user123')).rejects.toThrow();
  });
});
```

#### Integration Tests

Test feature workflows end-to-end:

```typescript
describe('Session History Workflow', () => {
  it('loads, filters, and displays sessions', async () => {
    render(<SessionHistory />);
    
    // Wait for sessions to load
    await waitFor(() => {
      expect(screen.getByText('Session 1')).toBeInTheDocument();
    });
    
    // Apply search filter
    const searchInput = screen.getByPlaceholderText('Search sessions...');
    await userEvent.type(searchInput, 'test.ts');
    
    // Verify filtered results
    await waitFor(() => {
      expect(screen.queryByText('Session 1')).not.toBeInTheDocument();
      expect(screen.getByText('Session 2')).toBeInTheDocument();
    });
  });
});
```

### Property-Based Testing Strategy

Property tests verify universal properties across many generated inputs:

```typescript
import fc from 'fast-check';

describe('Session Filtering Properties', () => {
  /**
   * Feature: web-dashboard, Property 8: Search Filters Sessions Correctly
   * For any search term entered, the filtered session list should only include
   * sessions where the search term appears in file names, dates, or content.
   */
  it('search filters sessions correctly', () => {
    fc.assert(
      fc.property(
        fc.array(sessionArbitrary()),
        fc.string(),
        (sessions, searchTerm) => {
          const filtered = filterSessions(sessions, searchTerm);
          
          // All filtered sessions should match search term
          filtered.forEach(session => {
            const matchesSearch = 
              session.filesModified.some(f => f.includes(searchTerm)) ||
              session.startTime.includes(searchTerm) ||
              session.summary.includes(searchTerm);
            
            expect(matchesSearch).toBe(true);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
  
  /**
   * Feature: web-dashboard, Property 11: Filter Result Count Matches Actual Results
   * For any active filters, the displayed result count should equal the number
   * of sessions in the filtered list.
   */
  it('filter count matches filtered results', () => {
    fc.assert(
      fc.property(
        fc.array(sessionArbitrary()),
        fc.record({
          searchTerm: fc.string(),
          dateRange: fc.option(dateRangeArbitrary()),
          durationRange: fc.option(durationRangeArbitrary())
        }),
        (sessions, filters) => {
          const result = applyFilters(sessions, filters);
          
          expect(result.count).toBe(result.sessions.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

#### Custom Arbitraries

Define generators for domain objects:

```typescript
function sessionArbitrary(): fc.Arbitrary<Session> {
  return fc.record({
    sessionId: fc.uuid(),
    userId: fc.uuid(),
    startTime: fc.date().map(d => d.toISOString()),
    endTime: fc.date().map(d => d.toISOString()),
    duration: fc.integer({ min: 60, max: 7200 }),
    filesModified: fc.array(fc.string(), { minLength: 1, maxLength: 10 }),
    summary: fc.lorem({ maxCount: 1 }),
    retrospective: fc.lorem({ maxCount: 3 }),
    metrics: fc.record({
      linesAdded: fc.nat(),
      linesDeleted: fc.nat(),
      commits: fc.nat(),
      signalsReceived: fc.nat(),
      risksDetected: fc.nat()
    })
  });
}

function dateRangeArbitrary(): fc.Arbitrary<DateRange> {
  return fc.tuple(fc.date(), fc.date()).map(([d1, d2]) => ({
    start: d1 < d2 ? d1 : d2,
    end: d1 < d2 ? d2 : d1
  }));
}
```

### Test Coverage Goals

- Unit test coverage: 80% minimum
- Property test coverage: All correctness properties from design document
- Integration test coverage: All critical user workflows
- Accessibility test coverage: All interactive components

### Continuous Testing

Tests run automatically:
- On every commit (pre-commit hook)
- On pull requests (CI pipeline)
- Before deployment (deployment gate)


## Implementation Details

### Project Structure

```
web-dashboard/
├── public/
│   ├── index.html
│   ├── favicon.ico
│   └── assets/
│       └── icons/
├── src/
│   ├── main.tsx                 # Application entry point
│   ├── App.tsx                  # Root component
│   ├── components/              # Reusable components
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── Spinner.tsx
│   │   ├── charts/
│   │   │   ├── LineChart.tsx
│   │   │   ├── BarChart.tsx
│   │   │   ├── PieChart.tsx
│   │   │   └── Heatmap.tsx
│   │   ├── filters/
│   │   │   ├── SearchInput.tsx
│   │   │   ├── DateRangePicker.tsx
│   │   │   └── RangeSlider.tsx
│   │   └── layout/
│   │       ├── Header.tsx
│   │       ├── Navigation.tsx
│   │       ├── Sidebar.tsx
│   │       └── Footer.tsx
│   ├── features/                # Feature modules
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── context/
│   │   │   └── types.ts
│   │   ├── sessions/
│   │   ├── skills/
│   │   ├── productivity/
│   │   ├── risks/
│   │   ├── insights/
│   │   ├── achievements/
│   │   └── settings/
│   ├── services/                # Service layer
│   │   ├── api.service.ts
│   │   ├── auth.service.ts
│   │   ├── sync.service.ts
│   │   ├── cache.service.ts
│   │   └── export.service.ts
│   ├── hooks/                   # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── useAPI.ts
│   │   ├── useSync.ts
│   │   └── useLocalStorage.ts
│   ├── utils/                   # Utility functions
│   │   ├── date.utils.ts
│   │   ├── format.utils.ts
│   │   └── validation.utils.ts
│   ├── i18n/                    # Internationalization
│   │   ├── config.ts
│   │   └── locales/
│   │       ├── en.json
│   │       ├── hi.json
│   │       ├── ta.json
│   │       └── te.json
│   ├── types/                   # TypeScript types
│   │   ├── api.types.ts
│   │   ├── domain.types.ts
│   │   └── ui.types.ts
│   └── styles/                  # Global styles
│       └── index.css
├── tests/
│   ├── unit/
│   ├── integration/
│   └── property/
├── .env.example
├── .env.local
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginPage
    participant AuthService
    participant Cognito
    participant Dashboard
    
    User->>LoginPage: Enter credentials
    LoginPage->>AuthService: login(email, password)
    AuthService->>Cognito: authenticateUser()
    Cognito-->>AuthService: Session tokens
    AuthService->>AuthService: Store tokens securely
    AuthService-->>LoginPage: Success
    LoginPage->>Dashboard: Redirect to dashboard
    Dashboard->>AuthService: Get current user
    AuthService-->>Dashboard: User data
    Dashboard->>Dashboard: Render user content
```

### API Integration Pattern

All API calls follow a consistent pattern using custom hooks:

```typescript
// Custom hook for data fetching
function useAPI<T>(
  endpoint: string,
  options?: RequestOptions
): {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiService.get<T>(endpoint, options);
      setData(response);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [endpoint, options]);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  return { data, loading, error, refetch: fetchData };
}

// Usage in components
function SessionHistory() {
  const { data: sessions, loading, error, refetch } = useAPI<Session[]>('/sessions');
  
  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} onRetry={refetch} />;
  
  return <SessionList sessions={sessions} />;
}
```

### State Management Pattern

Global state managed through React Context with custom hooks:

```typescript
// Auth Context
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  
  const login = async (email: string, password: string) => {
    const userData = await authService.login(email, password);
    setUser(userData);
  };
  
  const logout = async () => {
    await authService.logout();
    setUser(null);
  };
  
  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
```

### Real-Time Synchronization Implementation

```typescript
class SyncService {
  private pollingInterval: NodeJS.Timeout | null = null;
  private isActive = true;
  private lastSyncTime = Date.now();
  
  constructor(
    private apiService: APIService,
    private onUpdate: (data: any) => void
  ) {
    this.setupVisibilityListener();
  }
  
  startPolling() {
    this.pollingInterval = setInterval(
      () => this.checkForUpdates(),
      this.isActive ? 30000 : 300000 // 30s active, 5min inactive
    );
  }
  
  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }
  
  async checkForUpdates() {
    try {
      const updates = await this.apiService.getUpdatesSince(this.lastSyncTime);
      if (updates.length > 0) {
        this.lastSyncTime = Date.now();
        this.onUpdate(updates);
      }
    } catch (error) {
      await this.retryWithBackoff(() => this.checkForUpdates(), 3);
    }
  }
  
  private setupVisibilityListener() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isActive = false;
        // Reduce polling frequency
      } else {
        this.isActive = true;
        // Immediately check for updates
        this.checkForUpdates();
      }
    });
  }
  
  private async retryWithBackoff(fn: () => Promise<void>, maxRetries: number) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await fn();
        return;
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
      }
    }
  }
}
```

### Responsive Design Implementation

Tailwind CSS breakpoints:
- `sm`: 640px (mobile landscape)
- `md`: 768px (tablet)
- `lg`: 1024px (desktop)
- `xl`: 1280px (large desktop)
- `2xl`: 1536px (extra large desktop)

Example responsive component:

```typescript
function SessionCard({ session }: { session: Session }) {
  return (
    <div className="
      p-4 
      sm:p-6 
      md:p-8 
      bg-white 
      rounded-lg 
      shadow-md
      grid 
      grid-cols-1 
      md:grid-cols-2 
      lg:grid-cols-3 
      gap-4
    ">
      <div className="col-span-1">
        <h3 className="text-lg md:text-xl font-semibold">
          {formatDate(session.startTime)}
        </h3>
      </div>
      <div className="col-span-1 md:col-span-2">
        <p className="text-sm md:text-base text-gray-600">
          {session.summary}
        </p>
      </div>
    </div>
  );
}
```

### Internationalization Implementation

```typescript
// i18n configuration
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: require('./locales/en.json') },
      hi: { translation: require('./locales/hi.json') },
      ta: { translation: require('./locales/ta.json') },
      te: { translation: require('./locales/te.json') }
    },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

// Usage in components
import { useTranslation } from 'react-i18next';

function SessionHistory() {
  const { t, i18n } = useTranslation();
  
  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };
  
  return (
    <div>
      <h1>{t('sessions.title')}</h1>
      <p>{t('sessions.description')}</p>
    </div>
  );
}
```

### Export Service Implementation

```typescript
class ExportService {
  async exportToPDF(data: any[], options: ExportOptions): Promise<void> {
    const doc = new jsPDF();
    
    // Add metadata
    doc.setProperties({
      title: options.filename,
      author: options.metadata?.userId,
      subject: 'CodePartner Dashboard Export'
    });
    
    // Add content
    doc.text(`Export Date: ${options.metadata?.exportDate}`, 10, 10);
    doc.text(`Date Range: ${options.metadata?.dateRange.start} - ${options.metadata?.dateRange.end}`, 10, 20);
    
    // Add data table
    const tableData = data.map(item => Object.values(item));
    doc.autoTable({
      head: [Object.keys(data[0])],
      body: tableData,
      startY: 30
    });
    
    // Add charts if requested
    if (options.includeCharts) {
      // Convert charts to images and add to PDF
    }
    
    // Trigger download
    doc.save(options.filename);
  }
  
  async exportToCSV(data: any[], options: ExportOptions): Promise<void> {
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = options.filename;
    link.click();
  }
}
```

### Performance Optimization Techniques

1. **Code Splitting**: Lazy load routes and heavy components
```typescript
const SessionHistory = lazy(() => import('./features/sessions/SessionHistory'));
const SkillTracking = lazy(() => import('./features/skills/SkillTracking'));

function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/sessions" element={<SessionHistory />} />
        <Route path="/skills" element={<SkillTracking />} />
      </Routes>
    </Suspense>
  );
}
```

2. **Memoization**: Prevent unnecessary re-renders
```typescript
const SessionCard = memo(({ session }: { session: Session }) => {
  return <div>{/* ... */}</div>;
});

const filteredSessions = useMemo(
  () => sessions.filter(s => s.summary.includes(searchTerm)),
  [sessions, searchTerm]
);
```

3. **Virtual Scrolling**: Handle large lists efficiently
```typescript
import { FixedSizeList } from 'react-window';

function SessionList({ sessions }: { sessions: Session[] }) {
  return (
    <FixedSizeList
      height={600}
      itemCount={sessions.length}
      itemSize={100}
      width="100%"
    >
      {({ index, style }) => (
        <div style={style}>
          <SessionCard session={sessions[index]} />
        </div>
      )}
    </FixedSizeList>
  );
}
```

4. **Response Caching**: Reduce API calls
```typescript
const cache = new Map<string, { data: any; expiry: number }>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && entry.expiry > Date.now()) {
    return entry.data;
  }
  cache.delete(key);
  return null;
}

function setCache<T>(key: string, data: T, ttl: number = 300000) {
  cache.set(key, { data, expiry: Date.now() + ttl });
}
```

### Security Implementation

1. **HTTPS Enforcement**: Configure in deployment
2. **Content Security Policy**: Set headers
```typescript
// vite.config.ts
export default defineConfig({
  server: {
    headers: {
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';"
    }
  }
});
```

3. **Input Sanitization**:
```typescript
import DOMPurify from 'dompurify';

function sanitizeInput(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
}
```

4. **Token Management**:
```typescript
// Store tokens in memory, not localStorage
let authToken: string | null = null;

function setAuthToken(token: string) {
  authToken = token;
}

function getAuthToken(): string | null {
  return authToken;
}

// Auto-logout on inactivity
let inactivityTimer: NodeJS.Timeout;

function resetInactivityTimer() {
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(() => {
    authService.logout();
  }, 60 * 60 * 1000); // 60 minutes
}

document.addEventListener('mousemove', resetInactivityTimer);
document.addEventListener('keypress', resetInactivityTimer);
```


## Deployment Architecture

### Hosting Options

The Web Dashboard can be deployed using several AWS services:

#### Option 1: S3 + CloudFront (Recommended)

```mermaid
graph LR
    User[User Browser] --> CF[CloudFront CDN]
    CF --> S3[S3 Static Hosting]
    CF --> APIGW[API Gateway]
    APIGW --> Lambda[Lambda Functions]
    Lambda --> DDB[(DynamoDB)]
```

**Advantages**:
- Low cost for static hosting
- Global CDN distribution
- High availability
- Simple deployment

**Configuration**:
```bash
# Build production bundle
npm run build

# Deploy to S3
aws s3 sync dist/ s3://codepartner-dashboard-prod --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id E1234567890 --paths "/*"
```

#### Option 2: Amplify Hosting

**Advantages**:
- Automated CI/CD from Git
- Preview deployments for branches
- Built-in SSL certificates
- Easy rollback

**Configuration**:
```yaml
# amplify.yml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

### Environment Configuration

```typescript
// .env.example
VITE_API_BASE_URL=https://api.codepartner.com/dev
VITE_COGNITO_USER_POOL_ID=ap-south-1_XXXXXXXXX
VITE_COGNITO_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_COGNITO_REGION=ap-south-1
VITE_ENVIRONMENT=development
```

```typescript
// config.ts
export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  cognito: {
    userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
    clientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
    region: import.meta.env.VITE_COGNITO_REGION
  },
  environment: import.meta.env.VITE_ENVIRONMENT,
  sync: {
    activePollingInterval: 30000,
    inactivePollingInterval: 300000,
    maxRetries: 3
  },
  cache: {
    ttl: 300000 // 5 minutes
  }
};
```

### Build Configuration

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({ open: true, gzipSize: true })
  ],
  build: {
    target: 'es2015',
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'chart-vendor': ['recharts'],
          'aws-vendor': ['aws-amplify']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'https://api.codepartner.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
});
```

### CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy Dashboard

on:
  push:
    branches: [main, develop]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test
      - run: npm run test:property
      
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v3
        with:
          name: dist
          path: dist/
          
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v3
        with:
          name: dist
          path: dist/
      - uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ap-south-1
      - run: |
          aws s3 sync dist/ s3://codepartner-dashboard-${{ github.ref_name }} --delete
          aws cloudfront create-invalidation --distribution-id ${{ secrets.CLOUDFRONT_DISTRIBUTION_ID }} --paths "/*"
```

### Monitoring and Analytics

#### Performance Monitoring

```typescript
// Performance tracking
function trackPerformance() {
  if ('performance' in window) {
    window.addEventListener('load', () => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      console.log('Performance Metrics:', {
        dns: perfData.domainLookupEnd - perfData.domainLookupStart,
        tcp: perfData.connectEnd - perfData.connectStart,
        ttfb: perfData.responseStart - perfData.requestStart,
        download: perfData.responseEnd - perfData.responseStart,
        domInteractive: perfData.domInteractive - perfData.fetchStart,
        domComplete: perfData.domComplete - perfData.fetchStart,
        loadComplete: perfData.loadEventEnd - perfData.fetchStart
      });
    });
  }
}
```

#### Error Tracking

```typescript
// Global error handler
window.addEventListener('error', (event) => {
  console.error('Global error:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error
  });
  
  // Send to error tracking service
  // trackError(event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  
  // Send to error tracking service
  // trackError(event.reason);
});
```

### Accessibility Testing

```typescript
// Automated accessibility testing with axe-core
import { axe } from 'jest-axe';

describe('Accessibility', () => {
  it('SessionHistory has no accessibility violations', async () => {
    const { container } = render(<SessionHistory />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
  
  it('SkillDashboard has no accessibility violations', async () => {
    const { container } = render(<SkillDashboard />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
```

### Browser Compatibility

Target browsers:
- Chrome/Edge: Last 2 versions
- Firefox: Last 2 versions
- Safari: Last 2 versions
- Mobile Safari: iOS 13+
- Chrome Mobile: Android 8+

Polyfills included for:
- Promise
- Fetch API
- IntersectionObserver
- ResizeObserver

### Performance Budgets

```json
{
  "budgets": [
    {
      "type": "bundle",
      "maximumSize": "500kb",
      "maximumWarning": "400kb"
    },
    {
      "type": "initial",
      "maximumSize": "300kb",
      "maximumWarning": "250kb"
    }
  ]
}
```

Target metrics:
- First Contentful Paint (FCP): < 1.8s
- Largest Contentful Paint (LCP): < 2.5s
- Time to Interactive (TTI): < 3.8s
- Cumulative Layout Shift (CLS): < 0.1
- First Input Delay (FID): < 100ms
- Lighthouse Performance Score: ≥ 90

## Integration with Existing Infrastructure

### API Gateway Integration

The dashboard uses the existing API Gateway endpoints defined in the backend SAM template:

```typescript
// API endpoints mapping
const API_ENDPOINTS = {
  // Session endpoints
  getSessions: 'GET /sessions',
  getSession: 'GET /session/{sessionId}',
  getRetrospective: 'POST /session/retrospective',
  
  // Analysis endpoints
  analyzeCode: 'POST /analyze',
  predictRisks: 'POST /predict',
  
  // Context endpoints
  getContext: 'GET /context/{projectId}',
  updateContext: 'POST /context/{projectId}',
  
  // Progress endpoints
  getProgress: 'GET /progress/{userId}',
  
  // Voice endpoints
  generateExplanation: 'POST /explain',
  
  // Feedback endpoints
  submitFeedback: 'POST /feedback'
};
```

### DynamoDB Table Access

The dashboard reads from the same DynamoDB tables as the VS Code extension:

- **UsersTable**: User profiles and preferences
- **SessionsTable**: Coding session records
- **SignalsTable**: Progressive signals during sessions
- **RisksTable**: Detected production risks
- **SkillsTable**: Skill progression metrics
- **FeedbackTable**: User feedback data

### Cognito Integration

```typescript
import { Amplify, Auth } from 'aws-amplify';

Amplify.configure({
  Auth: {
    region: config.cognito.region,
    userPoolId: config.cognito.userPoolId,
    userPoolWebClientId: config.cognito.clientId,
    authenticationFlowType: 'USER_PASSWORD_AUTH'
  }
});

// Authentication methods
export const authService = {
  async login(email: string, password: string) {
    const user = await Auth.signIn(email, password);
    return user;
  },
  
  async logout() {
    await Auth.signOut();
  },
  
  async getCurrentUser() {
    return await Auth.currentAuthenticatedUser();
  },
  
  async refreshToken() {
    const session = await Auth.currentSession();
    return session.getAccessToken().getJwtToken();
  }
};
```

### Cross-Platform Data Consistency

To ensure data consistency between the dashboard and VS Code extension:

1. **Shared Data Models**: Both platforms use identical data structures
2. **Atomic Updates**: All writes go through the same Lambda functions
3. **Optimistic Locking**: Use DynamoDB conditional writes to prevent conflicts
4. **Event-Driven Sync**: DynamoDB Streams trigger updates across platforms
5. **Cache Invalidation**: Sync service invalidates cache when updates detected

## Future Enhancements

### Phase 2 Features

1. **Real-time Collaboration**: WebSocket support for live session sharing
2. **Advanced Analytics**: Machine learning insights and predictions
3. **Custom Dashboards**: User-configurable dashboard layouts
4. **Team Features**: Multi-user workspaces and team analytics
5. **Mobile App**: Native iOS and Android applications
6. **Offline Support**: Progressive Web App with offline capabilities
7. **Integration Hub**: Connect with GitHub, Jira, Slack, etc.
8. **AI Assistant**: Chatbot for querying data and getting insights

### Scalability Considerations

1. **Database Optimization**: Implement read replicas and caching layers
2. **API Rate Limiting**: Protect backend from excessive requests
3. **CDN Optimization**: Serve static assets from edge locations
4. **Lazy Loading**: Load data on-demand as user navigates
5. **Pagination**: Implement cursor-based pagination for large datasets
6. **Background Jobs**: Move heavy processing to background workers

## Conclusion

The Web Dashboard design provides a comprehensive, scalable, and maintainable solution for CodePartner users to access their coding insights through a web interface. By leveraging modern web technologies, integrating seamlessly with existing AWS infrastructure, and following best practices for performance, accessibility, and security, the dashboard delivers a high-quality user experience across all devices and platforms.

The dual testing approach ensures both concrete correctness (unit tests) and general correctness (property-based tests), while the modular architecture allows for easy extension and maintenance. The design prioritizes user experience through responsive layouts, real-time synchronization, multilingual support, and comprehensive error handling.

