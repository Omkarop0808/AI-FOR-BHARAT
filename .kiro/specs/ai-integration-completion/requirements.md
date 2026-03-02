# Requirements Document: AI System Integration Completion

## Introduction

This feature completes the AI system integration for the CodePartner VS Code extension. The integration enables developers to receive contextual AI-powered explanations when they get stuck, with support for voice explanations in multiple languages. The work involves completing function name extraction in SignalUI.ts, comprehensive testing of all AI features, and fixing any issues discovered during testing.

## Glossary

- **SignalUI**: The UI component that displays progressive signals and handles user interactions with stuck detection alerts
- **GuardianAPI**: The API client that communicates with backend Lambda functions and Claude AI
- **AudioPlayer**: The component that displays text explanations and plays voice audio
- **Claude_API**: AWS Bedrock API using Claude Sonnet 3 model for generating code explanations
- **Function_Name_Extractor**: A utility that parses code to identify the function or method name at a given position
- **Stuck_Detection**: The system that identifies when a developer is stuck based on patterns like repetitive edits, minimal progress, debugging loops, or context switching
- **Voice_Explanation**: An AI-generated explanation with both text and audio components in the user's preferred language
- **Extension**: The CodePartner VS Code extension

## Requirements

### Requirement 1: Function Name Extraction

**User Story:** As a developer, I want the AI to know which function I'm working on, so that the explanation is more contextual and relevant.

#### Acceptance Criteria

1. WHEN code is provided to the Function_Name_Extractor, THE Function_Name_Extractor SHALL parse the code and identify the function or method name at the cursor position
2. WHEN no function is found at the cursor position, THE Function_Name_Extractor SHALL search outward to find the containing function
3. WHEN multiple nested functions exist, THE Function_Name_Extractor SHALL return the innermost function name
4. WHEN the code is a class method, THE Function_Name_Extractor SHALL return the format "ClassName.methodName"
5. WHEN no function can be identified, THE Function_Name_Extractor SHALL return an empty string
6. THE Function_Name_Extractor SHALL support JavaScript, TypeScript, Python, Java, C++, and C# syntax
7. WHEN the extracted function name is available, THE SignalUI SHALL include it in the context sent to Claude_API

### Requirement 2: AI Help Button Testing

**User Story:** As a developer, I want the "Get AI Help" button to work reliably, so that I can get assistance when I'm stuck.

#### Acceptance Criteria

1. WHEN stuck detection triggers, THE SignalUI SHALL display a notification with the "Get AI Help" button
2. WHEN the user clicks "Get AI Help", THE Extension SHALL retrieve the active editor's code
3. WHEN no code is selected, THE Extension SHALL retrieve 20 lines of context around the cursor
4. WHEN code is selected, THE Extension SHALL use the selected code for explanation
5. THE Extension SHALL display a loading indicator while generating the explanation
6. WHEN the explanation is ready, THE AudioPlayer SHALL display the explanation with audio controls
7. WHEN an error occurs, THE Extension SHALL display an error message and keep any partial explanation visible

### Requirement 3: Claude API Integration Testing

**User Story:** As a developer, I want Claude AI to provide accurate and helpful explanations, so that I can understand my code better.

#### Acceptance Criteria

1. WHEN the GuardianAPI calls Claude_API, THE GuardianAPI SHALL include the code, context, style preference, and language preference
2. WHEN Claude_API responds, THE GuardianAPI SHALL parse the response into structured sections (problem, why_issue, solution, code_examples, best_practices)
3. WHEN the Lambda endpoint fails, THE GuardianAPI SHALL fall back to direct Bedrock API calls
4. WHEN the direct Bedrock call fails, THE GuardianAPI SHALL return a fallback explanation
5. THE Claude_API SHALL generate explanations in the user's preferred style (teacher, expert, or simple)
6. THE Claude_API SHALL generate explanations in the user's preferred language (English, Hindi, Tamil, or Telugu)
7. FOR ALL valid code inputs, calling Claude_API twice with the same parameters SHALL produce semantically equivalent explanations (idempotence)

### Requirement 4: Voice Explanation Testing

**User Story:** As a developer, I want to hear explanations in my preferred language, so that I can learn more effectively.

#### Acceptance Criteria

1. WHEN an explanation is generated, THE AudioPlayer SHALL display the text explanation immediately
2. WHEN audio is available, THE AudioPlayer SHALL display audio controls (play, pause, progress bar)
3. WHEN the user changes language, THE AudioPlayer SHALL regenerate the explanation in the new language
4. WHEN the user changes style, THE AudioPlayer SHALL regenerate the explanation in the new style
5. WHEN audio playback fails, THE AudioPlayer SHALL display an error message but keep the text explanation visible
6. THE AudioPlayer SHALL support format selection (text-only, voice-only, or both)
7. THE AudioPlayer SHALL cache explanations to avoid redundant API calls

### Requirement 5: Feedback Submission Testing

**User Story:** As a developer, I want to provide feedback on AI explanations, so that the system can improve over time.

#### Acceptance Criteria

1. WHEN an explanation is displayed, THE AudioPlayer SHALL show thumbs up and thumbs down buttons
2. WHEN the user clicks a feedback button, THE Extension SHALL submit feedback to the GuardianAPI
3. WHEN feedback is submitted successfully, THE AudioPlayer SHALL display a thank you message
4. WHEN feedback submission fails, THE Extension SHALL display an error message
5. WHEN feedback is submitted, THE AudioPlayer SHALL disable the feedback buttons
6. THE Extension SHALL include context (feature_id, feature_type, timestamp) with feedback submissions

### Requirement 6: Signal Type Testing

**User Story:** As a developer, I want different types of stuck patterns to be detected accurately, so that I receive appropriate help.

#### Acceptance Criteria

1. WHEN repetitive edits are detected, THE SignalUI SHALL display a signal with custom instructions about identifying patterns
2. WHEN minimal progress is detected, THE SignalUI SHALL display a signal with custom instructions about breaking down problems
3. WHEN a debugging loop is detected, THE SignalUI SHALL display a signal with custom instructions about root cause analysis
4. WHEN context switching is detected, THE SignalUI SHALL display a signal with custom instructions about code relationships
5. FOR ALL signal types, THE SignalUI SHALL include the stuck pattern details in the Claude_API request
6. THE SignalUI SHALL track user responses (ai_help_accepted, dismissed, remind_later) for analytics

### Requirement 7: Error Handling Testing

**User Story:** As a developer, I want the extension to handle errors gracefully, so that I can continue working even when issues occur.

#### Acceptance Criteria

1. WHEN no active editor is found, THE Extension SHALL display an error message asking the user to open a file
2. WHEN the GuardianAPI request times out, THE Extension SHALL display a timeout error message
3. WHEN authentication fails, THE GuardianAPI SHALL attempt to refresh the token and retry
4. WHEN the retry limit is exceeded, THE Extension SHALL display a connection error message
5. WHEN audio loading fails, THE AudioPlayer SHALL display the text explanation with an audio unavailable message
6. WHEN an unexpected error occurs, THE Extension SHALL log the error and display a generic error message

### Requirement 8: Loading Indicator Testing

**User Story:** As a developer, I want to see loading indicators during API calls, so that I know the system is working.

#### Acceptance Criteria

1. WHEN an API call starts, THE GuardianAPI SHALL display a loading indicator with a descriptive message
2. WHEN the API call completes, THE GuardianAPI SHALL hide the loading indicator
3. WHEN an error occurs, THE GuardianAPI SHALL hide the loading indicator before showing the error
4. THE GuardianAPI SHALL support multiple concurrent loading indicators with unique operation IDs
5. WHEN language is changed, THE AudioPlayer SHALL display a loading message while regenerating

### Requirement 9: Explanation Relevance Testing

**User Story:** As a developer, I want AI explanations to be relevant to my specific code, so that they are actually helpful.

#### Acceptance Criteria

1. WHEN code context is provided, THE Claude_API SHALL reference specific variable names, function names, and line numbers in the explanation
2. WHEN a stuck pattern is provided, THE Claude_API SHALL tailor the explanation to address that specific pattern
3. WHEN the explanation style is "teacher", THE Claude_API SHALL use beginner-friendly language with examples
4. WHEN the explanation style is "expert", THE Claude_API SHALL use technical terminology and focus on architecture
5. WHEN the explanation style is "simple", THE Claude_API SHALL use minimal jargon and everyday analogies
6. THE explanation SHALL include problem description, why it's important, solution approach, code examples, and best practices

### Requirement 10: Audio Playback Testing

**User Story:** As a developer, I want audio playback to work smoothly, so that I can listen to explanations while coding.

#### Acceptance Criteria

1. WHEN the play button is clicked, THE AudioPlayer SHALL start playing the audio
2. WHEN the pause button is clicked, THE AudioPlayer SHALL pause the audio
3. WHEN audio is playing, THE AudioPlayer SHALL update the progress bar in real-time
4. WHEN the user clicks on the progress bar, THE AudioPlayer SHALL seek to that position
5. WHEN audio playback completes, THE AudioPlayer SHALL reset the play button
6. WHEN audio fails to load, THE AudioPlayer SHALL emit an audioError event with error details
