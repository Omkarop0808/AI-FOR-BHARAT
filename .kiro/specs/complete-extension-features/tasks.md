# Implementation Plan: Complete Extension Features

## Overview

This implementation plan covers completing ALL remaining features for the CodePartner VS Code extension to make it production-ready for VS Code Marketplace. The extension provides AI-powered coding assistance through progressive signals, production failure prediction, multilingual voice explanations, and adaptive mentoring.

The implementation follows an incremental approach where each task builds on previous work, with checkpoints to ensure quality and allow for user feedback.

## Tasks

- [x] 1. Complete Signal Detector Lambda with AI Integration
  - [x] 1.1 Implement Bedrock Claude integration for contextual message generation
    - Add Bedrock client initialization with Claude 3 Sonnet model
    - Create prompt template for skill-level-aware message generation
    - Implement message generation with 200 token limit and 0.7 temperature
    - _Requirements: 1.1_
  
  - [x] 1.2 Implement efficiency tracking algorithm
    - Create calculate_intervention_timing function with skill-level multipliers
    - Add historical data tracking for signal acceptance rates
    - Implement adaptive timing adjustment based on user response patterns
    - _Requirements: 1.2, 1.8_
  
  - [x] 1.3 Add signal storage to DynamoDB
    - Implement signal creation with UUID generation
    - Store signals with timestamp, context, and intervention timing
    - Add error handling with exponential backoff retry
    - _Requirements: 1.4_
  
  - [ ]* 1.4 Write unit tests for Signal Detector
    - Test intervention timing calculation for all skill levels
    - Test Bedrock integration with mock responses
    - Test DynamoDB storage with error scenarios
    - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. Complete Production Predictor Lambda with Enhanced Detection
  - [x] 2.1 Implement comprehensive vulnerability detection patterns
    - Add SQL injection detection with regex patterns for string concatenation
    - Add XSS detection for innerHTML, document.write, eval usage
    - Add hardcoded secrets detection for password, api_key, secret, token patterns
    - Add authentication issue detection for missing auth checks
    - _Requirements: 2.1, 2.2, 2.3_
  
  - [x] 2.2 Implement performance and reliability detection
    - Add N+1 query detection for database queries in loops
    - Add blocking I/O detection for synchronous operations
    - Add missing error handling detection for risky operations
    - Add null pointer risk detection for method calls without checks
    - _Requirements: 2.4, 2.5_
  
  - [x] 2.3 Implement production readiness score calculation
    - Create calculate_readiness_score function with severity weights
    - Calculate category breakdown for security, performance, reliability
    - Ensure score stays in 0-100 range with proper clamping
    - _Requirements: 6.1, 6.2, 6.3_
  
  - [x] 2.4 Integrate Bedrock Claude for intelligent code analysis
    - Add Bedrock client for risk analysis and fix suggestions
    - Generate detailed fix suggestions with code examples
    - Add best practice recommendations with learning resources
    - _Requirements: 2.6_
  
  - [x] 2.5 Add risk storage to DynamoDB with severity classification
    - Store risks with all metadata (type, category, severity, line number)
    - Add fix suggestions, code examples, and best practices
    - Implement risk status tracking (pending, acknowledged, fixed)
    - _Requirements: 2.8_
  
  - [ ]* 2.6 Write unit tests for Production Predictor
    - Test SQL injection detection with vulnerable code samples
    - Test XSS detection with innerHTML and eval patterns
    - Test readiness score calculation with various risk combinations
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 3. Complete Voice Explainer Lambda with Multilingual Support
  - [x] 3.1 Implement Bedrock Claude integration for explanation generation
    - Create prompt template for culturally relevant Indian examples
    - Generate explanations adapted to skill level
    - Link concepts to broader programming principles
    - _Requirements: 3.1, 3.2, 3.10_
  
  - [x] 3.2 Integrate Amazon Polly for multilingual text-to-speech
    - Configure voice mapping for Hindi (Aditi), English (Joanna), Tamil, Telugu
    - Implement text-to-speech conversion with proper language codes
    - Handle audio generation with quality settings
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.7_
  
  - [x] 3.3 Implement S3 audio storage with presigned URLs
    - Store audio files with naming convention: explanation_{language}_{session_id}_{timestamp}.mp3
    - Generate presigned URLs with 1-hour expiration
    - Configure S3 lifecycle policy for 7-day automatic deletion
    - Enable CORS for browser access
    - _Requirements: 3.8, 3.9_
  
  - [x] 3.4 Implement text explanation generation
    - Generate friendly, humanized text explanations using Bedrock Claude
    - Format explanations like a teacher explaining with code examples
    - Write explanations as if a software engineer is explaining nicely and simply
    - Include practical code examples with proper formatting
    - Return text explanation immediately alongside audio URL
    - _Requirements: 3.13, 3.14, 3.15, 3.16_
  
  - [ ]* 3.5 Write unit tests for Voice Explainer
    - Test explanation generation with Bedrock for all skill levels
    - Test Polly integration for all four languages
    - Test S3 storage and presigned URL generation
    - Test text explanation formatting and quality
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.7, 3.8, 3.13, 3.14_

- [x] 4. Checkpoint - Test all Lambda functions
  - Ensure all tests pass, ask the user if questions arise.
  - Verify Signal Detector, Production Predictor, and Voice Explainer work end-to-end
  - Test text explanations display correctly with code examples
  - Test audio generation for all languages

- [-] 5. Implement Feedback Lambda Function
  - [x] 5.1 Create Feedback Lambda with DynamoDB storage
    - Implement feedback collection endpoint POST /feedback
    - Store feedback with user_id, session_id, feedback_type, rating
    - Support thumbs_up/thumbs_down quick feedback
    - Support optional detailed feedback text
    - _Requirements: 21.7, 21.8_
  
  - [x] 5.2 Implement feedback categorization
    - Categorize feedback as positive, negative, or neutral
    - Flag valid feedback for system improvement analysis
    - Extract insights from detailed feedback using AI
    - _Requirements: 21.9, 21.10_
  
  - [x] 5.3 Create Feedback DynamoDB table
    - Define table schema with partition key user_id, sort key feedback_id
    - Add GSI for querying by feedback_type
    - Store context information (feature_id, feature_type, timestamp)
    - _Requirements: 21.8_
  
  - [ ]* 5.4 Write unit tests for Feedback Lambda
    - Test feedback storage with various feedback types
    - Test categorization logic
    - Test valid feedback flagging
    - _Requirements: 21.7, 21.8, 21.9_

- [x] 6. Checkpoint - Test Feedback System
  - Verify feedback is stored correctly in DynamoDB
  - Test feedback categorization accuracy
  - Ensure feedback collection doesn't block user workflow

- [x] 7. Complete Context Analyzer Lambda
  - [x] 5.1 Implement project structure scanning
    - Scan project files up to 1000 files efficiently
    - Extract file paths and directory structure
    - Handle large codebases with streaming approach
    - _Requirements: 8.1, 8.8_
  
  - [x] 5.2 Implement naming convention detection
    - Detect variable naming patterns (camelCase, snake_case, PascalCase)
    - Detect function naming patterns
    - Detect class naming patterns
    - Detect file naming patterns (kebab-case, camelCase)
    - _Requirements: 8.2_
  
  - [x] 5.3 Implement framework and library detection
    - Detect state management approach (Redux, Context API, MobX, Zustand)
    - Detect styling methodology (CSS modules, styled-components, Tailwind)
    - Detect testing framework (Jest, Vitest, Mocha, Pytest)
    - _Requirements: 8.3, 8.4, 8.6_
  
  - [x] 5.4 Implement component pattern extraction
    - Extract common component patterns from codebase
    - Calculate pattern frequency and usage
    - Store pattern examples for reference
    - _Requirements: 8.5_
  
  - [x] 5.5 Implement similar code detection
    - Use AST-based similarity detection
    - Calculate Levenshtein distance for function bodies
    - Return matches with similarity score > 0.7
    - _Requirements: 8.9_
  
  - [x] 5.6 Add context storage to DynamoDB
    - Store patterns by project_id and context_type
    - Store scan statistics (files scanned, duration, last updated)
    - Implement efficient querying for pattern retrieval
    - _Requirements: 8.7_
  
  - [ ]* 5.7 Write unit tests for Context Analyzer
    - Test naming convention detection with sample projects
    - Test framework detection for React and Node.js projects
    - Test similar code detection with known duplicates
    - _Requirements: 8.2, 8.3, 8.4, 8.9_

- [x] 8. Checkpoint - Test Context Analyzer
  - Verify codebase scanning works for large projects
  - Test pattern detection accuracy
  - Ensure similar code detection finds relevant matches

- [x] 9. Complete Session Analyzer Lambda
  - [x] 6.1 Implement session data collection and processing
    - Collect time allocation data (productive, debugging, stuck, idle)
    - Calculate productivity metrics and scores
    - Track file changes and intervention statistics
    - _Requirements: 9.1, 9.2, 9.3_
  
  - [x] 6.2 Implement habit pattern detection
    - Detect repetitive patterns across sessions
    - Classify patterns as positive, negative, or neutral
    - Calculate pattern frequency and impact
    - _Requirements: 9.4_
  
  - [x] 6.3 Integrate Bedrock Claude for AI-powered insights
    - Generate session summary with AI analysis
    - Identify achievements with descriptions and emojis
    - Detect improvement areas with priority levels
    - Generate actionable recommendations with learning resources
    - _Requirements: 9.5, 9.6, 9.7, 9.8_
  
  - [x] 6.4 Implement growth tracking metrics
    - Calculate debugging speed with trend analysis
    - Calculate code quality score with historical comparison
    - Generate star ratings (1-5) for each metric
    - _Requirements: 9.9, 9.10_
  
  - [x] 6.5 Add retrospective storage to DynamoDB
    - Store complete retrospective with all sections
    - Link retrospective to session_id
    - Mark session as retrospective_generated
    - _Requirements: 9.11_
  
  - [ ]* 6.6 Write unit tests for Session Analyzer
    - Test productivity score calculation with various time allocations
    - Test habit pattern detection with sample session data
    - Test AI insight generation with Bedrock mock
    - _Requirements: 9.2, 9.3, 9.4, 9.5_

- [-] 10. Checkpoint - Test Session Analyzer
  - Verify retrospective generation quality
  - Test growth metrics calculation
  - Ensure recommendations are actionable

- [x] 11. Complete Adaptive Mentor Lambda
  - [x] 7.1 Implement multi-dimensional skill evaluation
    - Evaluate debugging skill based on problem-solving speed
    - Evaluate architecture skill based on code structure quality
    - Evaluate best practices skill based on error patterns
    - _Requirements: 10.1, 10.2, 10.3_
  
  - [x] 7.2 Implement skill progression tracking
    - Track problem-solving speed over time
    - Track code quality improvements
    - Detect concept mastery from error reduction
    - Track reduction in basic syntax errors
    - _Requirements: 10.2, 10.3, 10.4, 10.5_
  
  - [x] 7.3 Implement adaptive guidance system
    - Adjust guidance complexity based on skill level
    - Implement progressive challenge system
    - Generate learning path recommendations
    - _Requirements: 10.7, 10.8, 10.9_
  
  - [x] 7.4 Implement milestone recognition
    - Define skill milestones for each dimension
    - Detect milestone achievements
    - Generate celebration triggers
    - _Requirements: 10.10_
  
  - [x] 7.5 Add skill data storage to DynamoDB
    - Store skill levels with scores and progress
    - Store skill history with timestamps and events
    - Store concept mastery scores
    - _Requirements: 10.6_
  
  - [ ]* 7.6 Write unit tests for Adaptive Mentor
    - Test skill evaluation with sample user history
    - Test progression tracking with multiple sessions
    - Test milestone detection with achievement scenarios
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.10_

- [x] 12. Checkpoint - Test all Lambda functions end-to-end
  - Ensure all tests pass, ask the user if questions arise.
  - Verify all 7 Lambda functions (Signal, Production, Voice, Feedback, Context, Session, Adaptive) work correctly
  - Test integration between Lambda functions

- [-] 13. Implement File Monitor Service in Extension
  - [x] 9.1 Create FileMonitor class with VS Code file watcher
    - Initialize file system watcher for code files (js, ts, py, java, go)
    - Implement file change event handlers
    - Add watcher lifecycle management (start, stop, dispose)
    - _Requirements: 5.1_
  
  - [x] 9.2 Implement 30-second debouncing logic
    - Add debounce timer with 30-second delay
    - Clear existing timer on new file changes
    - Process file change after debounce period
    - _Requirements: 5.2_
  
  - [x] 9.3 Implement code context extraction
    - Extract file path, function name, line number
    - Use VS Code symbol provider for context
    - Extract code snippets around changes
    - _Requirements: 5.3_
  
  - [x] 9.4 Implement activity tracking
    - Track file change events with timestamps
    - Monitor typing activity
    - Monitor debugging activity
    - Detect idle time
    - Detect repetitive actions indicating time-waste
    - _Requirements: 5.4, 5.5, 5.6_
  
  - [ ]* 9.5 Write unit tests for File Monitor
    - Test debouncing with rapid file changes
    - Test context extraction with sample documents
    - Test activity tracking with simulated events
    - _Requirements: 5.2, 5.3, 5.4_

- [x] 14. Checkpoint - Test File Monitor
  - Verify file watching works without performance issues
  - Test debouncing prevents excessive API calls
  - Ensure context extraction is accurate

- [-] 15. Implement Time Tracker Service in Extension
  - [x] 10.1 Create TimeTracker class with session management
    - Initialize session tracking with start time
    - Track productive, debugging, stuck, and idle time
    - Implement state transitions between activity types
    - _Requirements: 13.1, 13.2_
  
  - [x] 10.2 Implement activity monitoring
    - Monitor text document changes for productive coding
    - Monitor debug session starts for debugging time
    - Detect stuck state (no activity for 5 minutes on same issue)
    - Track idle time with inactivity detection
    - _Requirements: 13.2, 13.5_
  
  - [x] 10.3 Implement real-time metrics display
    - Display current session duration in status bar
    - Show productivity metrics in sidebar panel
    - Update metrics in real-time
    - _Requirements: 13.3, 13.4_
  
  - [x] 10.4 Implement session data collection for backend
    - Collect all session metrics
    - Track interventions and learning moments
    - Send session data to Session Analyzer on session end
    - _Requirements: 13.6, 13.7_
  
  - [ ]* 10.5 Write unit tests for Time Tracker
    - Test state transitions with activity events
    - Test stuck state detection with timing
    - Test session data collection accuracy
    - _Requirements: 13.2, 13.5, 13.7_

- [x] 16. Checkpoint - Test Time Tracker
  - Verify time tracking accuracy
  - Test state transitions work correctly
  - Ensure session data is collected properly

- [x] 17. Implement Audio Player Component with Text Display in Extension
  - [x] 17.1 Create AudioPlayer class with playback controls
    - Initialize HTML audio element
    - Implement play, pause, and replay controls
    - Handle audio loading and buffering states
    - _Requirements: 4.1_
  
  - [x] 17.2 Implement text explanation display
    - Display text explanation immediately when requested
    - Format text in friendly, humanized teacher style
    - Include code examples with syntax highlighting
    - Show text alongside audio player
    - _Requirements: 4.8, 4.9, 4.10, 4.11, 4.13_
  
  - [x] 17.3 Implement language selection dropdown
    - Create dropdown with Hindi, English, Tamil, Telugu options
    - Handle language switching without re-requesting
    - Implement audio caching by language
    - _Requirements: 4.2, 4.7_
  
  - [x] 17.4 Implement audio streaming from S3
    - Stream audio from presigned URLs
    - Handle network errors with retry logic
    - Display loading indicators during fetch
    - _Requirements: 4.3, 4.5_
  
  - [x] 17.5 Implement playback progress UI
    - Display progress bar with current position
    - Show time display (current / total duration)
    - Update progress in real-time during playback
    - _Requirements: 4.4_
  
  - [x] 17.6 Implement error handling with text fallback
    - Display user-friendly error messages for playback failures
    - Ensure text explanation is visible when audio fails
    - Handle network timeouts gracefully
    - _Requirements: 4.6, 4.12_
  
  - [x] 17.7 Implement feedback collection in audio player
    - Add thumbs up/thumbs down buttons
    - Send feedback to Feedback Lambda
    - Thank user after feedback submission
    - _Requirements: 21.1, 21.2, 21.12_
  
  - [ ]* 17.8 Write unit tests for Audio Player
    - Test playback controls (play, pause, replay)
    - Test language switching with cache
    - Test error handling with network failures
    - Test text explanation display
    - Test feedback collection
    - _Requirements: 4.1, 4.2, 4.6, 4.8, 4.9_

- [x] 18. Checkpoint - Test Audio Player with Text Display
  - Verify text explanations display immediately
  - Test audio playback for all languages
  - Ensure fallback to text works when audio fails
  - Test feedback collection integration

- [x] 19. Implement Session Management with Manual Controls
  - [x] 19.1 Create SessionManager class with state management
    - Implement session states: inactive, active, paused, ended
    - Create status bar item showing session status
    - Handle state transitions
    - _Requirements: 22.8_
  
  - [x] 19.2 Implement Start Session button
    - Display "Start Session" button when no session is active
    - Create new session on button click
    - Start time tracking and file monitoring
    - Show confirmation message
    - _Requirements: 22.1, 22.2, 22.3_
  
  - [x] 19.3 Implement End Session button
    - Display "End Session" button when session is active
    - Confirm before ending if significant work was done
    - Stop tracking and send session data
    - Generate retrospective
    - _Requirements: 22.4, 22.5, 22.12_
  
  - [x] 19.4 Implement window close handler
    - Auto-end session when VS Code closes
    - Save session data before close
    - Handle extension deactivation
    - _Requirements: 22.6, 22.7_
  
  - [x] 19.5 Implement pause/resume functionality
    - Add pause button to temporarily stop tracking
    - Add resume button to continue session
    - Maintain session data during pause
    - _Requirements: 22.9_
  
  - [x] 19.6 Prevent tracking when no session is active
    - Disable file monitoring when session is inactive
    - Disable time tracking when session is inactive
    - Don't send data to backend when no session
    - _Requirements: 22.10_
  
  - [x] 19.7 Make session controls accessible
    - Add session controls to status bar
    - Add session controls to command palette
    - Show session status clearly
    - _Requirements: 22.11_
  
  - [ ]* 19.8 Write unit tests for Session Management
    - Test session state transitions
    - Test start/end/pause/resume functionality
    - Test window close handler
    - Test tracking prevention when inactive
    - _Requirements: 22.2, 22.3, 22.5, 22.6, 22.10_

- [x] 20. Checkpoint - Test Session Management
  - Verify extension doesn't auto-start sessions
  - Test Start Session button works correctly
  - Test End Session button with confirmation
  - Test window close auto-ends session
  - Ensure no tracking when session is inactive

- [x] 21. Implement Signal Display UI Component
  - [x] 12.1 Create progressive signal notification component
    - Display signal with clear message and severity indicator
    - Add action buttons: "Click for Help", "Dismiss", "Remind Later"
    - Implement non-intrusive positioning
    - _Requirements: 7.1, 7.2, 7.8_
  
  - [x] 12.2 Implement signal interaction handlers
    - Handle "Click for Help" to show detailed explanation
    - Handle "Dismiss" to close signal
    - Handle "Remind Later" to snooze signal
    - Track user response for analytics
    - _Requirements: 7.2_
  
  - [x] 12.3 Add feedback collection to signals
    - Add thumbs up/thumbs down buttons after signal interaction
    - Send feedback to Feedback Lambda
    - Thank user after feedback submission
    - Don't block workflow while collecting feedback
    - _Requirements: 21.1, 21.2, 21.11, 21.12_
  
  - [x] 12.4 Style signals with consistent design
    - Use VS Code theme colors
    - Ensure proper contrast and readability
    - Add smooth animations for show/hide
    - _Requirements: 7.7_
  
  - [ ]* 12.5 Write unit tests for Signal Display
    - Test signal rendering with different severity levels
    - Test button interactions and callbacks
    - Test dismissal and snooze functionality
    - Test feedback collection
    - _Requirements: 7.1, 7.2, 7.8, 21.1_

- [x] 22. Checkpoint - Test Signal Display with Feedback
  - Verify signals display correctly
  - Test feedback collection doesn't block workflow
  - Ensure feedback is sent to backend

- [x] 23. Implement Production Risk Alert UI Component
  - [x] 13.1 Create risk alert component with severity-based styling
    - Style Critical risks with red color
    - Style High risks with orange color
    - Style Medium risks with yellow color
    - Style Low risks with blue color
    - _Requirements: 7.3_
  
  - [x] 13.2 Display fix suggestions with code examples
    - Show fix suggestions with syntax highlighting
    - Display code examples with proper indentation
    - Show best practices and learning resources
    - _Requirements: 7.4_
  
  - [x] 13.3 Implement production readiness score display
    - Display overall score prominently (0-100)
    - Show score breakdown by category (security, performance, reliability)
    - Display warning indicator for score < 70
    - Display success indicator for score > 90
    - _Requirements: 6.4, 6.5, 6.6, 6.7_
  
  - [x] 13.4 Add feedback collection to risk alerts
    - Add thumbs up/thumbs down buttons after viewing fix
    - Send feedback to Feedback Lambda
    - Thank user after feedback submission
    - _Requirements: 21.1, 21.2, 21.12_
  
  - [ ]* 13.5 Write unit tests for Production Risk Alert
    - Test severity-based styling for all levels
    - Test score display with various values
    - Test fix suggestion rendering
    - Test feedback collection
    - _Requirements: 7.3, 7.4, 6.4, 21.1_

- [x] 24. Checkpoint - Test Production Risk Alert with Feedback
  - Verify risk alerts display with correct severity styling
  - Test production readiness score calculation
  - Test feedback collection integration

- [ ] 25. Implement Contextual Hints UI Component
  - [ ] 14.1 Create contextual hint display
    - Display hints when code conflicts with detected patterns
    - Show inline code suggestions for consistency
    - Display references to similar existing code
    - _Requirements: 11.1, 11.2, 11.5_
  
  - [ ] 14.2 Implement real-time pattern inconsistency detection
    - Detect pattern conflicts as user types
    - Show hints without blocking workflow
    - Provide architectural guidance based on project structure
    - _Requirements: 11.3, 11.6_
  
  - [ ] 14.3 Implement code reuse suggestions
    - Detect similar functionality in existing code
    - Show reuse opportunities with code references
    - Allow quick navigation to similar code
    - _Requirements: 11.4, 11.5_
  
  - [ ] 14.4 Implement hint interaction handlers
    - Allow hint dismissal
    - Allow hint acceptance with code insertion
    - Track hint acceptance rate
    - _Requirements: 11.7, 11.8_
  
  - [ ]* 14.5 Write unit tests for Contextual Hints
    - Test hint display with pattern conflicts
    - Test code reuse suggestions
    - Test hint acceptance and dismissal
    - _Requirements: 11.1, 11.4, 11.7_

- [ ] 26. Checkpoint - Test Contextual Hints
  - Verify hints display for pattern conflicts
  - Test code reuse suggestions accuracy
  - Ensure hints don't block workflow

- [ ] 27. Implement Skill Progress Tracking UI
  - [ ] 15.1 Create skill progress sidebar view
    - Create tree view provider for skill progress
    - Register view in extension sidebar
    - Implement view refresh on skill updates
    - _Requirements: 12.1_
  
  - [ ] 15.2 Display skill level indicators
    - Show skill levels for debugging, architecture, best practices
    - Display levels as beginner, intermediate, or advanced
    - Show star ratings (1-5) for each skill
    - _Requirements: 12.2, 12.3, 12.7_
  
  - [ ] 15.3 Implement progress charts
    - Display progress bars showing improvement over time
    - Show progress to next skill level
    - Visualize historical skill progression
    - _Requirements: 12.4, 12.7_
  
  - [ ] 15.4 Implement milestone notifications
    - Show notifications when skill levels increase
    - Display next learning milestones and goals
    - Celebrate achievements with visual feedback
    - _Requirements: 12.5, 12.6_
  
  - [ ] 15.5 Implement auto-refresh on skill updates
    - Listen for skill data updates from backend
    - Refresh view automatically when data changes
    - Handle loading states during refresh
    - _Requirements: 12.8_
  
  - [ ]* 15.6 Write unit tests for Skill Progress UI
    - Test skill level display with sample data
    - Test progress chart rendering
    - Test milestone notifications
    - _Requirements: 12.2, 12.4, 12.5_

- [ ] 28. Checkpoint - Test Skill Progress UI
  - Verify skill levels display correctly
  - Test progress charts show improvement over time
  - Test milestone notifications appear correctly

- [ ] 29. Implement Session End Feedback Prompt
  - [ ] 29.1 Create session feedback dialog
    - Display feedback prompt when session ends
    - Show thumbs up/thumbs down quick feedback
    - Allow optional detailed feedback text
    - _Requirements: 21.3, 21.4, 21.5_
  
  - [ ] 29.2 Integrate with retrospective display
    - Show feedback prompt after retrospective
    - Don't block retrospective display
    - Thank user after feedback submission
    - _Requirements: 21.3, 21.11, 21.12_
  
  - [ ]* 29.3 Write unit tests for session feedback
    - Test feedback prompt display
    - Test feedback submission
    - Test integration with retrospective
    - _Requirements: 21.3, 21.4_

- [ ] 30. Checkpoint - Test all extension UI components with feedback
  - Ensure all tests pass, ask the user if questions arise.
  - Verify feedback collection works across all features
  - Test feedback doesn't block user workflow

- [x] 31. Implement Guardian API Client in Extension
  - [x] 17.1 Create GuardianAPIClient class with authentication
    - Initialize API client with base URL and auth token
    - Implement JWT token management
    - Handle token refresh on expiration
    - _Requirements: 19.1, 19.2, 19.8_
  
  - [x] 17.2 Implement API methods for all Lambda functions
    - Implement analyzeCode method for Signal Detector
    - Implement predictRisks method for Production Predictor
    - Implement getVoiceExplanation method for Voice Explainer
    - Implement getContext method for Context Analyzer
    - Implement getSessionRetrospective method for Session Analyzer
    - Implement getSkillProgress method for Adaptive Mentor
    - Implement submitFeedback method for Feedback Lambda
    - _Requirements: 1.1, 2.1, 3.1, 8.1, 9.1, 10.1, 21.7_
  
  - [x] 17.3 Implement retry logic for transient failures
    - Add exponential backoff for failed requests
    - Retry up to 3 times for network errors
    - Handle rate limiting with backoff
    - _Requirements: 16.3_
  
  - [x] 17.4 Implement error handling
    - Parse error responses from backend
    - Display user-friendly error messages
    - Log errors for debugging
    - _Requirements: 16.2, 16.8_
  
  - [x] 17.5 Implement loading indicators
    - Show loading state during API calls
    - Display progress for long-running operations
    - Handle timeouts gracefully
    - _Requirements: 7.5, 17.2_
  
  - [ ]* 17.6 Write unit tests for Guardian API Client
    - Test all API methods with mock responses
    - Test retry logic with simulated failures
    - Test error handling with various error types
    - _Requirements: 16.2, 16.3, 16.8_

- [x] 32. Checkpoint - Test Guardian API Client
  - Verify all API methods work correctly
  - Test retry logic with network failures
  - Test feedback submission endpoint

- [x] 33. Final Integration Testing
  - [x] 33.1 Test complete signal detection flow
    - Test file change triggers signal detection
    - Verify Bedrock generates contextual messages
    - Test signal display in extension
    - Test feedback collection on signals
    - _Requirements: 1.1, 1.4, 7.1, 21.1_
  
  - [x] 33.2 Test complete production risk flow
    - Test code analysis triggers risk detection
    - Verify production readiness score calculation
    - Test risk alert display with severity styling
    - Test feedback collection on risk alerts
    - _Requirements: 2.1, 2.3, 6.1, 21.1_
  
  - [x] 33.3 Test complete voice explanation flow
    - Test explanation request generates text immediately
    - Verify audio generation for all languages
    - Test text display alongside audio player
    - Test fallback to text when audio fails
    - Test feedback collection on explanations
    - _Requirements: 3.1, 3.13, 4.8, 4.12, 21.1_
  
  - [x] 33.4 Test complete session management flow
    - Test extension doesn't auto-start session
    - Test Start Session button creates session
    - Test End Session button with confirmation
    - Test window close auto-ends session
    - Test session feedback prompt
    - _Requirements: 22.1, 22.2, 22.5, 22.6, 21.3_
  
  - [x] 33.5 Test complete retrospective flow
    - Test session end triggers retrospective generation
    - Verify AI insights are actionable
    - Test retrospective display
    - Test session feedback collection
    - _Requirements: 9.5, 9.11, 21.3_
  
  - [x] 33.6 Test feedback system end-to-end
    - Test feedback collection across all features
    - Verify feedback stored in DynamoDB
    - Test feedback categorization
    - Ensure feedback doesn't block workflow
    - _Requirements: 21.7, 21.8, 21.9, 21.11_

- [ ] 34. Checkpoint - Final Integration Testing Complete
  - Ensure all integration tests pass
  - Verify all features work together seamlessly
  - Test user workflows end-to-end
  - Ask user if any issues or questions arise
