# Implementation Plan: Web Dashboard

## Overview

This plan implements a React-based web dashboard for the CodePartner VS Code extension. The dashboard provides session history, skill tracking, productivity analytics, risk management, and learning insights. It integrates with existing AWS backend (Lambda, DynamoDB, Cognito) and shares authentication with the extension.

The implementation follows a bottom-up approach: core infrastructure first, then data services, followed by UI components, and finally integration and polish.

## Tasks

- [x] 1. Set up project structure and core infrastructure
  - Initialize Vite + React + TypeScript project with Tailwind CSS
  - Configure build tools, linting (ESLint), and formatting (Prettier)
  - Set up folder structure: src/{components, services, contexts, hooks, types, utils, pages}
  - Install dependencies: axios, recharts, aws-amplify, react-i18next, jspdf, papaparse, react-router-dom
  - Create base TypeScript interfaces in src/types/index.ts for User, Session, Risk, Skill, Achievement
  - Configure Tailwind CSS with custom theme colors and responsive breakpoints
  - _Requirements: 11.1, 11.2, 11.3, 13.1_

- [ ]* 1.1 Set up testing framework
  - Configure Vitest and React Testing Library
  - Create test utilities and custom render functions
  - _Requirements: 13.7_

- [x] 2. Implement authentication module
  - [x] 2.1 Create AWS Amplify Auth configuration
    - Configure Amplify with Cognito user pool (shared with extension)
    - Create src/services/auth.service.ts with Amplify Auth integration
    - Implement token storage using sessionStorage (not localStorage for security)
    - _Requirements: 1.4, 20.3_

  - [x] 2.2 Create AuthContext and useAuth hook
    - Implement AuthProvider with login, logout, refreshToken methods
    - Create useAuth hook exposing authentication state and methods
    - Handle token expiry and automatic re-authentication prompts
    - _Requirements: 1.2, 1.5, 1.6_

  - [x] 2.3 Build LoginPage component
    - Create login form with email and password inputs
    - Implement form validation and error display
    - Add loading states during authentication
    - Display user-friendly error messages for invalid credentials
    - _Requirements: 1.1, 1.3_

  - [ ]* 2.4 Write property test for authentication
    - **Property 1: Valid Credentials Authenticate Successfully**
    - **Property 2: Invalid Credentials Display Error**
    - **Property 3: Logout Clears Authentication State**
    - **Validates: Requirements 1.2, 1.3, 1.7**

  - [x] 2.4 Create ProtectedRoute component
    - Implement route wrapper that checks authentication status
    - Redirect to login page if not authenticated
    - _Requirements: 1.1, 1.7_

- [x] 3. Implement API service layer
  - [x] 3.1 Create base API service
    - Implement src/services/api.service.ts with axios instance
    - Configure base URL, timeout, and request/response interceptors
    - Add authentication token to all requests automatically
    - Implement error handling and error type classification
    - _Requirements: 19.5, 20.1, 20.2_

  - [x] 3.2 Implement cache service
    - Create src/services/cache.service.ts with get, set, invalidate methods
    - Implement 5-minute TTL for cached responses
    - Add pattern-based cache invalidation
    - _Requirements: 13.3_

  - [ ]* 3.3 Write property test for caching
    - **Property 47: API Responses Cached for Duration**
    - **Validates: Requirements 13.3**

  - [x] 3.3 Create API methods for all endpoints
    - Implement getSessions, getSession, getRetrospective methods
    - Implement getSkillMetrics, getRisks, updateRiskStatus methods
    - Implement getInsights, saveInsight, getRecommendations methods
    - Implement getAchievements, getSettings, updateSettings methods
    - Implement submitFeedback method
    - Integrate cache service with all GET requests
    - _Requirements: 2.1, 4.1, 5.1, 6.1, 7.1, 8.1, 9.1, 19.1_

  - [ ]* 3.4 Write unit tests for API service
    - Test error handling for network, auth, and data errors
    - Test cache integration and invalidation
    - Mock axios responses for testing
    - _Requirements: 14.1, 14.2_

- [x] 4. Implement sync service for real-time updates
  - [x] 4.1 Create sync service with polling logic
    - Implement src/services/sync.service.ts with startPolling, stopPolling methods
    - Configure 30-second polling interval for active tabs
    - Configure 5-minute polling interval for inactive tabs
    - Implement visibility change detection to adjust polling frequency
    - Implement exponential backoff retry logic (1s, 2s, 4s) with max 3 retries
    - _Requirements: 12.1, 12.3, 12.4, 12.5, 12.7_

  - [ ]* 4.2 Write property test for sync service
    - **Property 44: Sync Updates Display Without Refresh**
    - **Property 46: Sync Retry Uses Exponential Backoff**
    - **Validates: Requirements 12.2, 12.7**

  - [x] 4.2 Integrate sync service with cache invalidation
    - Detect new data and invalidate relevant cache entries
    - Trigger UI updates through context state changes
    - Display sync indicator during synchronization
    - _Requirements: 12.2, 12.6_

- [x] 5. Checkpoint - Ensure core services work
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement internationalization (i18n)
  - [x] 6.1 Configure react-i18next
    - Set up i18n configuration with English, Hindi, Tamil, Telugu
    - Create translation files in src/locales/{en,hi,ta,te}/translation.json
    - Configure fallback language as English
    - Implement language detection from user settings
    - _Requirements: 8.2, 16.1, 16.2, 16.7_

  - [x] 6.2 Create translation keys for all UI text
    - Define translation namespaces: common, auth, sessions, skills, risks, insights, settings
    - Add translations for all static UI text, labels, buttons, messages
    - Add translations for chart labels and legends
    - Implement date, time, and number formatting per locale
    - _Requirements: 16.3, 16.4, 16.5, 16.6_

  - [ ]* 6.3 Write property test for i18n
    - **Property 30: Language Change Updates All UI Text**
    - **Validates: Requirements 8.3**

- [x] 7. Build shared UI components
  - [x] 7.1 Create chart components
    - Implement LineChart component using Recharts with responsive sizing
    - Implement BarChart component with customizable colors
    - Implement PieChart component for proportional data
    - Implement Heatmap component for activity visualization
    - Add custom tooltips showing exact values and dates
    - Ensure charts adapt to screen width while maintaining aspect ratio
    - _Requirements: 4.2, 4.4, 11.6_

  - [ ]* 7.2 Write property tests for charts
    - **Property 14: Chart Tooltips Display Exact Values**
    - **Property 43: Charts Adapt to Screen Width**
    - **Validates: Requirements 4.4, 11.6**

  - [x] 7.2 Create filter components
    - Implement SearchInput with debouncing (300ms delay)
    - Implement DateRangePicker for date range selection
    - Implement MultiSelect dropdown for category filtering
    - Implement RangeSlider for numeric range filtering
    - _Requirements: 3.1, 3.3, 3.4_

  - [x] 7.3 Create export components
    - Implement ExportButton with format selection (PDF/CSV)
    - Implement PDFExporter using jsPDF with charts and metadata
    - Implement CSVExporter using Papa Parse
    - Add loading states and error handling with retry option
    - Trigger browser download on successful export
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

  - [ ]* 7.4 Write property tests for export
    - **Property 38: Export Generates Correct Format**
    - **Property 39: Export Contains Visible Data**
    - **Property 40: Export Triggers Download**
    - **Property 41: Export Includes Metadata**
    - **Property 42: Export Errors Provide Retry Option**
    - **Validates: Requirements 10.2, 10.3, 10.5, 10.6, 10.7**

  - [x] 7.4 Create error boundary and feedback components
    - Implement ErrorBoundary component to catch React errors
    - Create Toast component for success/error messages
    - Implement auto-dismiss for success messages (3 seconds)
    - Add retry buttons for recoverable errors
    - _Requirements: 14.1, 14.3, 14.5, 14.6_

- [x] 8. Implement session history module
  - [x] 8.1 Create SessionList component
    - Fetch sessions from API service on mount
    - Display sessions in reverse chronological order
    - Show date, duration, files modified, and summary for each session
    - Implement pagination for >50 sessions
    - Add loading states and error handling
    - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.6, 2.7_

  - [ ]* 8.2 Write property tests for session display
    - **Property 4: Sessions Display in Reverse Chronological Order**
    - **Property 5: Session Display Contains Required Fields**
    - **Property 7: API Errors Display User-Friendly Messages**
    - **Validates: Requirements 2.2, 2.3, 2.7**

  - [x] 8.2 Create SessionDetail component
    - Display full retrospective and detailed metrics
    - Show signals received during session
    - Render as modal or separate view
    - _Requirements: 2.4_

  - [ ]* 8.3 Write property test for session detail
    - **Property 6: Session Detail Shows Full Information**
    - **Validates: Requirements 2.4**

  - [x] 8.3 Implement session filtering
    - Add SearchInput for filtering by file name, date, or content
    - Add DateRangePicker for date range filtering
    - Add RangeSlider for duration filtering
    - Update session list within 500ms of filter changes
    - Display filtered result count
    - Add clear filters button to reset all filters
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

  - [ ]* 8.4 Write property tests for filtering
    - **Property 8: Search Filters Sessions Correctly**
    - **Property 9: Date Range Filters Sessions**
    - **Property 10: Duration Range Filters Sessions**
    - **Property 11: Filter Result Count Matches Actual Results**
    - **Property 12: Clear Filters Restores Original State**
    - **Validates: Requirements 3.2, 3.3, 3.4, 3.6, 3.7**

- [ ] 9. Implement skill tracking module
  - [x] 9.1 Create SkillDashboard component
    - Fetch skill metrics from API service
    - Display overview cards for each skill dimension
    - Show current level and trend indicator (improving/stable/declining)
    - _Requirements: 4.1, 4.3_

  - [ ] 9.2 Create SkillChart component
    - Display skill progression as line chart over time
    - Support multiple skill dimensions on same chart
    - Add time range selector (week, month, quarter, year)
    - Filter data based on selected time range
    - Highlight significant improvements with visual indicators
    - Handle insufficient data with appropriate message
    - _Requirements: 4.2, 4.3, 4.5, 4.6, 4.7_

  - [ ]* 9.3 Write property tests for skills
    - **Property 13: Skill Metrics Include All Dimensions**
    - **Property 15: Time Range Selection Filters Skill Data**
    - **Property 16: Significant Improvements Have Visual Indicators**
    - **Validates: Requirements 4.3, 4.5, 4.6**

- [ ] 10. Implement productivity analytics module
  - [ ] 10.1 Create ProductivityDashboard component
    - Fetch session metrics from API service
    - Calculate and display average session duration
    - Display total sessions count
    - Show session frequency metrics
    - _Requirements: 5.1, 5.4_

  - [ ]* 10.2 Write property test for productivity calculations
    - **Property 17: Average Session Duration Calculated Correctly**
    - **Validates: Requirements 5.4**

  - [ ] 10.2 Create ActivityHeatmap component
    - Display coding activity by day and time using heatmap
    - Identify and highlight peak productivity periods
    - Make cells clickable to show details
    - _Requirements: 5.3, 5.5_

  - [ ]* 10.3 Write property test for peak periods
    - **Property 18: Peak Productivity Periods Identified Correctly**
    - **Validates: Requirements 5.5**

  - [ ] 10.3 Create TrendChart component
    - Display trends for commits, files modified, lines changed
    - Support toggling between daily, weekly, monthly views
    - Update chart when view toggle changes
    - _Requirements: 5.2, 5.6, 5.7_

  - [ ]* 10.4 Write property test for trend views
    - **Property 19: Productivity Trends Display Multiple Metrics**
    - **Property 20: View Toggle Updates Chart Display**
    - **Validates: Requirements 5.6, 5.7**

- [ ] 11. Checkpoint - Ensure data visualization works
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Implement risk management module
  - [ ] 12.1 Create RiskDashboard component
    - Fetch risks from API service
    - Display risk summary cards by severity (critical, high, medium, low)
    - Show total count for each severity level
    - Display risk trend chart over time
    - _Requirements: 6.1, 6.2, 6.4, 6.6_

  - [ ]* 12.2 Write property tests for risk display
    - **Property 21: Risks Categorized by Severity**
    - **Property 23: Risk Counts Match Actual Risks**
    - **Validates: Requirements 6.2, 6.4**

  - [ ] 12.2 Create RiskList component
    - Display filterable list of risks
    - Show detection date, affected files, description for each risk
    - Implement filtering by severity and status
    - _Requirements: 6.3_

  - [ ]* 12.3 Write property test for risk fields
    - **Property 22: Risk Display Contains Required Fields**
    - **Validates: Requirements 6.3**

  - [ ] 12.3 Create RiskDetail component
    - Display detailed analysis and recommendations
    - Add buttons to mark risk as acknowledged or resolved
    - Update risk status via API service
    - Persist status changes to backend
    - _Requirements: 6.5, 6.7_

  - [ ]* 12.4 Write property test for risk status
    - **Property 25: Risk Status Update Persists**
    - **Validates: Requirements 6.7**

- [ ] 13. Implement learning insights module
  - [ ] 13.1 Create InsightsDashboard component
    - Fetch learning insights and recommendations from API service
    - Display personalized recommendations based on skill gaps
    - Categorize insights by topic (testing, architecture, performance, security)
    - _Requirements: 7.1, 7.2, 7.4_

  - [ ]* 13.2 Write property test for insights categorization
    - **Property 26: Insights Categorized by Topic**
    - **Validates: Requirements 7.4**

  - [ ] 13.2 Create RecommendationCard component
    - Display individual recommendation with title and description
    - Show pattern frequency count
    - Include links to learning resources when available
    - Add save button for later review
    - _Requirements: 7.3, 7.5, 7.6, 7.7_

  - [ ]* 13.3 Write property tests for recommendations
    - **Property 27: Pattern Frequency Calculated Correctly**
    - **Property 28: Resource Links Included When Available**
    - **Property 29: Saved Insights Persist and Retrieve**
    - **Validates: Requirements 7.5, 7.6, 7.7**

- [ ] 14. Implement achievements module
  - [ ] 14.1 Create AchievementsDashboard component
    - Fetch achievements from API service
    - Display achievement summary with total count and completion percentage
    - Categorize achievements by type (sessions, skills, quality, consistency)
    - _Requirements: 9.1, 9.6, 9.7_

  - [ ]* 14.2 Write property tests for achievements
    - **Property 36: Achievements Categorized by Type**
    - **Property 37: Achievement Completion Percentage Calculated Correctly**
    - **Validates: Requirements 9.6, 9.7**

  - [ ] 14.2 Create AchievementCard component
    - Display earned achievements with icon, title, description, and earned date
    - Display locked achievements with requirements for unlocking
    - Show milestone progress bars for ongoing goals
    - _Requirements: 9.2, 9.3, 9.4, 9.5_

  - [ ]* 14.3 Write property tests for achievement display
    - **Property 32: Achievement Display Contains Required Elements**
    - **Property 33: Locked Achievements Show Requirements**
    - **Property 34: Milestone Progress Bars Display**
    - **Property 35: Achievement Dates Display for Earned**
    - **Validates: Requirements 9.2, 9.3, 9.4, 9.5**

- [ ] 15. Implement settings module
  - [ ] 15.1 Create SettingsPage component
    - Create settings form with sections for language, notifications, timezone, visualization
    - Fetch current settings from API service on mount
    - Display current values in form fields
    - _Requirements: 8.1_

  - [ ] 15.2 Implement settings update functionality
    - Handle form submission and validation
    - Update settings via API service within 1 second
    - Persist changes to backend
    - Apply language change immediately to all UI text
    - Apply timezone to session timestamps
    - Apply chart color scheme preferences
    - Display success message on save
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

  - [ ]* 15.3 Write property test for settings persistence
    - **Property 31: Settings Changes Persist**
    - **Validates: Requirements 8.2, 8.4, 8.5, 8.6**

- [ ] 16. Implement navigation and layout
  - [ ] 16.1 Create Layout component
    - Implement persistent navigation menu with links to all sections
    - Highlight current active section
    - Add home button returning to overview
    - Implement responsive hamburger menu for mobile (<768px)
    - Add breadcrumb navigation for nested views
    - Maintain navigation state on page refresh
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_

  - [ ] 16.2 Create routing structure
    - Set up React Router with routes for all pages
    - Implement protected routes requiring authentication
    - Configure route-based code splitting for performance
    - _Requirements: 13.2_

  - [ ] 16.3 Create overview dashboard page
    - Display summary cards for key metrics
    - Show recent sessions, current skill levels, open risks
    - Allow users to customize which metrics appear
    - Save dashboard preferences to user profile
    - _Requirements: 18.1, 18.4_

- [ ] 17. Implement responsive design
  - [ ] 17.1 Add responsive breakpoints and mobile layouts
    - Configure Tailwind breakpoints: mobile (<768px), tablet (768-1024px), desktop (>1024px)
    - Implement mobile-first responsive classes for all components
    - Test layouts on 375x667 (mobile), 768x1024 (tablet), 1920x1080 (desktop)
    - Support portrait and landscape orientations
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.7_

  - [ ] 17.2 Optimize component rendering for mobile
    - Simplify charts for mobile screens
    - Stack cards vertically on mobile
    - Adjust font sizes and spacing for readability
    - _Requirements: 11.5_

- [ ] 18. Implement accessibility features
  - [ ] 18.1 Add keyboard navigation support
    - Ensure all interactive elements are keyboard accessible
    - Implement logical tab order throughout all views
    - Add visible focus indicators for keyboard navigation
    - Support keyboard-only operation for all features
    - _Requirements: 15.1, 15.2, 15.7_

  - [ ] 18.2 Add ARIA labels and screen reader support
    - Add ARIA labels to all interactive components
    - Implement screen reader announcements for dynamic updates
    - Provide text alternatives for chart visualizations
    - _Requirements: 15.3, 15.4, 15.6_

  - [ ] 18.3 Ensure color contrast compliance
    - Verify minimum 4.5:1 contrast ratio for all text
    - Test with color contrast analyzer tools
    - Provide alternative color schemes for colorblind users
    - _Requirements: 15.5_

- [ ] 19. Implement security measures
  - [ ] 19.1 Configure security headers and policies
    - Implement Content Security Policy headers
    - Configure HTTPS-only connections
    - Validate and sanitize all user inputs
    - _Requirements: 20.1, 20.4, 20.5_

  - [ ] 19.2 Implement session timeout
    - Add automatic logout after 60 minutes of inactivity
    - Track user activity (mouse, keyboard events)
    - Show warning before auto-logout
    - _Requirements: 20.6_

  - [ ] 19.3 Secure sensitive data handling
    - Use sessionStorage instead of localStorage for tokens
    - Ensure no API keys or secrets in client code
    - Clear sensitive data on logout
    - _Requirements: 20.3, 20.7_

- [ ] 20. Checkpoint - Ensure security and accessibility
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 21. Performance optimization
  - [ ] 21.1 Implement lazy loading and code splitting
    - Configure route-based code splitting with React.lazy
    - Lazy load chart components not immediately visible
    - Implement virtual scrolling for lists >100 items
    - _Requirements: 13.2, 13.6_

  - [ ] 21.2 Optimize rendering performance
    - Memoize expensive computations with useMemo
    - Prevent unnecessary re-renders with React.memo
    - Optimize chart rendering to complete within 1 second
    - Ensure view transitions complete within 300ms
    - _Requirements: 13.4, 13.5_

  - [ ] 21.3 Run Lighthouse performance audit
    - Test initial page load time (<3 seconds target)
    - Achieve Lighthouse performance score of 90+
    - Optimize bundle size and asset loading
    - _Requirements: 13.1, 13.7_

- [ ] 22. Error handling improvements
  - [ ] 22.1 Enhance error messages and recovery
    - Implement specific error messages for network, auth, and data errors
    - Add retry buttons for all recoverable errors
    - Log all errors to console with context
    - Add help links to error messages where applicable
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.7_

  - [ ]* 22.2 Write property tests for error handling
    - **Property 48: Error Types Distinguished**
    - **Property 49: Recoverable Errors Provide Retry**
    - **Property 50: Errors Logged to Console**
    - **Validates: Requirements 14.2, 14.3, 14.4**

- [ ] 23. Integration testing and polish
  - [ ] 23.1 Test authentication flow end-to-end
    - Test login with valid and invalid credentials
    - Test token refresh and expiry handling
    - Test logout and session clearing
    - _Requirements: 1.2, 1.3, 1.6, 1.7_

  - [ ] 23.2 Test data synchronization
    - Verify sync service polls at correct intervals
    - Test cache invalidation on new data
    - Test visibility change handling
    - Verify sync indicator displays correctly
    - _Requirements: 12.1, 12.3, 12.4, 12.5, 12.6_

  - [ ] 23.3 Test cross-component integration
    - Verify settings changes apply across all components
    - Test export functionality from all views
    - Verify filter state persists during navigation
    - Test responsive behavior at all breakpoints
    - _Requirements: 8.3, 10.1, 11.4_

  - [ ]* 23.4 Write integration tests
    - Test complete user flows: login → view sessions → filter → export
    - Test settings update flow: change language → verify UI updates
    - Test risk management flow: view risk → update status → verify persistence
    - _Requirements: 1.2, 6.7, 8.3_

- [ ] 24. Documentation and deployment preparation
  - [ ] 24.1 Create README with setup instructions
    - Document environment variables needed (Cognito pool ID, API Gateway URL)
    - Provide development setup instructions
    - Document build and deployment process
    - _Requirements: 19.1, 19.5_

  - [ ] 24.2 Create environment configuration
    - Set up .env.example with required variables
    - Document AWS resource configuration
    - Provide instructions for connecting to backend
    - _Requirements: 19.1, 19.5_

  - [ ] 24.3 Optimize production build
    - Configure Vite for production optimization
    - Minimize bundle size
    - Enable compression and caching headers
    - Test production build locally
    - _Requirements: 13.1, 13.7_

- [ ] 25. Final checkpoint - Complete testing
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties from the design document
- Unit and integration tests validate specific examples and edge cases
- The implementation uses TypeScript with React 18, Vite 5, and Tailwind CSS 3
- Authentication integrates with existing AWS Cognito user pool shared with VS Code extension
- All API calls go through existing AWS API Gateway endpoints
- Data is read from existing DynamoDB tables (sessions, skills, risks, signals, users, feedback)
