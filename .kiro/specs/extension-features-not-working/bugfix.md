# Bugfix Requirements Document

## Introduction

After successfully packaging and installing the CodePartner VS Code extension, multiple critical features are not working properly:

1. The Session Retrospective feature is not showing after session ends. When users click "End Session", they should see a comprehensive retrospective report with productivity metrics, achievements, recommendations, and growth insights, but this is not appearing.

2. The "Learn More" button in the Production Risk Alert UI shows a placeholder message instead of opening high-quality, relevant YouTube video tutorials about the specific risk type (e.g., error handling, security vulnerabilities, performance optimization).

3. The Voice and Text Explanation feature is not properly implemented:
   - No dedicated "Click for Help" button or command to get explanations for selected code
   - Cannot select a specific line or code block to get context-aware explanation
   - Voice explanation audio is poor quality ("babbling") and not properly explaining the issue
   - Text explanation is unclear, poorly formatted, and not helpful
   - No option to choose between text-only, voice-only, or both
   - No default explanation style (teacher mode) with option to customize
   - No chat/query section to refine the explanation based on user's needs
   - Explanations are not properly translated or context-aware for the selected code

4. The AI-powered assistance for stuck developers (after 10+ minutes on same code) is not triggering or providing helpful explanations in the user's preferred language and explanation style (teacher mode, expert mode, simple language).

5. Signal detection is not working reliably or may not be triggering at the right times.

These issues prevent users from getting the help they need when stuck on code problems and from understanding their productivity patterns.

## Bug Analysis

### Current Behavior (Defect)

### Current Behavior (Defect)

### Current Behavior (Defect)

**Issue 1: Session Retrospective Not Showing After Session End**

1.1 WHEN a user clicks "End Session" button THEN the system does not display the session retrospective report in a webview panel

1.2 WHEN a session ends THEN the system does not show productivity metrics, time allocation breakdown, achievements, improvement areas, or recommendations

1.3 WHEN the retrospective should be generated THEN the system may be failing to call the Session Analyzer Lambda function or failing to display the returned data

1.4 WHEN users want to see their session summary THEN they have no way to access the retrospective data that was collected during the session

**Issue 2: Learn More Button Shows Placeholder and Doesn't Open Quality Videos**

1.5 WHEN a user clicks the "Learn More" button on a production risk alert THEN the system shows an information message "Learning resources feature coming soon! You'll get curated resources to understand and prevent this issue." instead of opening learning resources

1.6 WHEN a user needs to understand a specific risk type (e.g., "Error Handling", "Security Vulnerability", "Performance Issue") THEN the system does not open high-quality, relevant YouTube video tutorials that explain the concept and how to fix it

1.7 WHEN the Learn More feature should work THEN it should search for and open the most relevant, highly-rated YouTube videos about the specific risk category and description, not just generic search results

**Issue 3: Voice and Text Explanation Feature Not Properly Implemented**

1.8 WHEN a user wants to get help for selected code THEN there is no dedicated "Click for Help" button or command available in the editor context menu or command palette

1.9 WHEN a user selects a specific line or code block THEN there is no way to request a context-aware explanation for just that selection

1.10 WHEN a user receives a voice explanation THEN the audio quality is poor ("babbling") and does not properly explain the code issue or fix in a clear, understandable way

1.11 WHEN a user receives a text explanation THEN the text is unclear, poorly formatted, lacks proper structure, and does not help the user understand the problem

1.12 WHEN a user wants to choose between text-only, voice-only, or both THEN there is no option to select the preferred explanation format

1.13 WHEN a user receives an explanation THEN there is no default explanation style (like "teacher mode") that provides clear, educational explanations

1.14 WHEN a user wants to refine or customize the explanation THEN there is no chat section or input field to type follow-up questions or request different explanation formats (e.g., "explain with examples", "make it simpler", "show me the fix")

1.15 WHEN explanations are generated for selected code THEN they are not properly context-aware (don't reference the actual code, function name, file path, or specific issue)

1.16 WHEN explanations are translated to different languages THEN the translation is poor quality or doesn't maintain technical accuracy

**Issue 4: AI-Powered Stuck Detection and Help Not Working**

1.17 WHEN a user is stuck on the same code for more than 10 minutes THEN the system does not automatically detect this pattern and offer AI-powered assistance

1.18 WHEN a user manually requests help THEN the system does not provide context-aware AI explanations using Claude API

1.19 WHEN a user requests explanation in a specific style (teacher mode, expert mode, simple language) THEN the system does not adapt the explanation to match the requested style

1.20 WHEN a user requests explanation in a specific language (English, Hindi, Tamil, Telugu) THEN the voice and text explanations are not properly generated in that language

**Issue 5: Signal Detection Not Reliable**

1.21 WHEN a user exhibits patterns indicating they are stuck (repetitive edits, long idle time, debugging loops) THEN the signal detection may not trigger or may trigger at incorrect times

1.22 WHEN signal detection triggers THEN the signals may not be relevant or helpful for the user's current situation

### Expected Behavior (Correct)

### Expected Behavior (Correct)

### Expected Behavior (Correct)

**Issue 1: Session Retrospective Should Display After Session End**

2.1 WHEN a user clicks "End Session" button THEN the system SHALL call the Session Analyzer Lambda function with complete session data (duration, productive time, debugging time, stuck time, idle time, file changes, signals, risks)

2.2 WHEN the Session Analyzer Lambda returns retrospective data THEN the system SHALL display a comprehensive webview panel showing the session retrospective with all metrics, achievements, and recommendations

2.3 WHEN the retrospective panel is displayed THEN it SHALL show: session summary (duration, productivity score, focus score, efficiency score), time allocation breakdown with visual progress bar, key achievements with icons, areas for improvement with priority levels, personalized recommendations with resources, habit patterns detected, and growth metrics with trends

2.4 WHEN the retrospective generation fails THEN the system SHALL show a local fallback retrospective generated from session data with basic metrics and recommendations

2.5 WHEN users want to review past sessions THEN the system SHALL provide a command "CodePartner: Show Last Session Retrospective" to view the most recent retrospective

**Issue 2: Learn More Should Open High-Quality YouTube Videos**

2.6 WHEN a user clicks the "Learn More" button on a production risk alert THEN the system SHALL construct a targeted YouTube search query based on the risk category and description

2.7 WHEN constructing the YouTube search query THEN the system SHALL use the format: "{risk.category} {risk.type} tutorial fix best practices" to find the most relevant, high-quality educational videos

2.8 WHEN opening YouTube search THEN the system SHALL use `vscode.env.openExternal()` to open the browser with the YouTube search URL: `https://www.youtube.com/results?search_query={encoded_query}`

2.9 WHEN the risk category is specific (e.g., "SQL Injection", "Memory Leak", "Race Condition") THEN the search query SHALL include these specific terms to find targeted tutorials

2.10 WHEN users want alternative resources THEN the system SHALL also provide an option to search Google for documentation using the format: "{risk.category} {risk.description} best practices documentation fix"

**Issue 3: Voice and Text Explanation Should Be Comprehensive and Interactive**

2.11 WHEN a user wants to get help for code THEN the system SHALL provide a "Click for Help" button in the editor context menu and a command in the command palette ("CodePartner: Explain Selected Code")

2.12 WHEN a user selects a specific line or code block and requests help THEN the system SHALL generate a context-aware explanation specifically for that selection, including the code, function name, file path, and surrounding context

2.13 WHEN generating voice explanation THEN the system SHALL produce clear, natural-sounding speech that properly explains the code issue, fix, and best practices in an understandable way

2.14 WHEN generating text explanation THEN the system SHALL format the text with proper structure (problem description, why it's an issue, solution, code examples, best practices) that helps users understand

2.15 WHEN displaying the explanation panel THEN the system SHALL provide options to choose between: "Text Only", "Voice Only", or "Both Text and Voice"

2.16 WHEN generating explanations THEN the system SHALL use a default "Teacher Mode" style that provides clear, educational explanations suitable for learning

2.17 WHEN the explanation panel is shown THEN the system SHALL include a chat/query section where users can type follow-up questions or refinement requests (e.g., "explain with examples", "make it simpler", "show me the fix", "explain like I'm 5")

2.18 WHEN a user types a query in the chat section THEN the system SHALL regenerate both text and voice explanations based on the user's custom instructions, maintaining context from the original code selection

2.19 WHEN generating explanations for selected code THEN the system SHALL include specific references to the actual code, function names, variable names, file paths, and line numbers to make explanations context-aware

2.20 WHEN translating explanations to different languages THEN the system SHALL maintain technical accuracy while providing natural-sounding translations that preserve the meaning and educational value

**Issue 4: AI-Powered Stuck Detection Should Work with Customization**

2.21 WHEN a user is stuck on the same code for more than 10 minutes (configurable threshold) THEN the system SHALL automatically detect this pattern using TimeTracker and FileMonitor data and offer AI-powered assistance

2.22 WHEN a user manually requests help THEN the system SHALL use Claude API (Anthropic) to generate context-aware explanations based on the selected code and surrounding context

2.23 WHEN a user selects an explanation style (teacher mode, expert mode, simple language) THEN the system SHALL include this style preference in the AI prompt to generate appropriately styled explanations

2.24 WHEN a user selects a language (English, Hindi, Tamil, Telugu) THEN the system SHALL generate both text and voice explanations in that language using the Voice Explainer Lambda with language-specific TTS

2.25 WHEN a user provides custom instructions for explanation THEN the system SHALL include these instructions in the Claude API prompt to customize the explanation

**Issue 5: Signal Detection Should Be Reliable and Timely**

2.26 WHEN a user exhibits stuck patterns (repetitive edits, long idle time, debugging loops) THEN the system SHALL reliably detect these patterns using the Signal Detector Lambda function

2.27 WHEN signal detection triggers THEN the system SHALL provide relevant, actionable suggestions based on the detected pattern and current code context

2.28 WHEN signal detection runs THEN the system SHALL use appropriate thresholds (10 minutes for stuck detection, 5 minutes for idle, 50+ repetitive actions in 5 minutes) to avoid false positives

### Unchanged Behavior (Regression Prevention)

### Unchanged Behavior (Regression Prevention)

**Session Management**

3.1 WHEN a user starts a session THEN the system SHALL CONTINUE TO initialize time tracking, file monitoring, and all session-dependent features correctly

3.2 WHEN a session is active THEN the system SHALL CONTINUE TO update the status bar to show "$(stop) End Session" with warning background color

3.3 WHEN a session is paused or resumed THEN the system SHALL CONTINUE TO update the status bar text and command appropriately

3.4 WHEN the "Start Session" button is displayed THEN the system SHALL CONTINUE TO show it in the status bar with proper text, command, and tooltip

**Production Risk Alerts**

3.5 WHEN production risks are detected THEN the system SHALL CONTINUE TO display the risk summary message with critical, high, and medium risk counts

3.6 WHEN a user clicks "View Details" on a risk THEN the system SHALL CONTINUE TO show the detailed fix recommendations in the HTML panel

3.7 WHEN a user clicks "Ignore" on a risk THEN the system SHALL CONTINUE TO dismiss the risk and show confirmation message

3.8 WHEN risks are displayed in the HTML panel THEN the system SHALL CONTINUE TO show all risk information (severity, category, description, fix recommendations) correctly

**Extension Activation**

3.9 WHEN the extension activates THEN the system SHALL CONTINUE TO initialize all services (GuardianAPI, AudioPlayer, SignalUI, ProductionAlertUI, TimeTracker, FileMonitor, SessionManager) in the correct order

3.10 WHEN commands are registered THEN the system SHALL CONTINUE TO register all extension commands (startSession, endSession, pauseSession, resumeSession, showRetrospective, checkProduction, showMetrics, testAudioPlayer) correctly

3.11 WHEN the extension shows the activation message THEN the system SHALL CONTINUE TO display "CodePartner Guardian activated! Click 'Start Session' in the status bar to begin."

**Voice Explanation and Audio Player**

3.12 WHEN the existing AudioPlayer is used THEN the system SHALL CONTINUE TO display the text explanation immediately while audio loads in background

3.13 WHEN the AudioPlayer webview is shown THEN the system SHALL CONTINUE TO support language selection dropdown for Hindi, Tamil, Telugu, and English

3.14 WHEN audio playback controls are used THEN the system SHALL CONTINUE TO provide Play, Pause, and Replay buttons with progress bar

**Signal Detection and TimeTracker**

3.15 WHEN TimeTracker records activities THEN the system SHALL CONTINUE TO track file changes, typing, debugging, idle time, and repetitive actions correctly

3.16 WHEN FileMonitor detects patterns THEN the system SHALL CONTINUE TO log activity data for signal detection analysis

3.17 WHEN signal detection analyzes session data THEN the system SHALL CONTINUE TO call the Signal Detector Lambda function with correct parameters

**AI API Integration**

3.18 WHEN GuardianAPI makes backend calls THEN the system SHALL CONTINUE TO use the correct API Gateway endpoint and handle authentication properly

3.19 WHEN Lambda functions are invoked THEN the system SHALL CONTINUE TO pass correct parameters and handle responses appropriately

3.20 WHEN API errors occur THEN the system SHALL CONTINUE TO handle them gracefully with user-friendly error messages and retry logic
