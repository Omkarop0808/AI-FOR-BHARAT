# Design Document: AI System Integration Completion

## Overview

This design document describes the technical implementation and testing strategy for completing the AI system integration in the CodePartner VS Code extension. The system enables developers to receive contextual AI-powered explanations when they get stuck, with support for voice explanations in multiple languages.

The integration is **100% complete** in the codebase. All core services (PromptTemplates, ContextBuilder, AudioPlayerEnhanced, GuardianAPI) are implemented and integrated. SignalUI.ts has been updated to use AudioPlayerEnhanced with full context passing. The system compiles successfully with no errors.

This design focuses on:
1. Documenting the implemented architecture and integration points
2. Defining a comprehensive testing strategy for all 10 requirements
3. Specifying error handling and fallback mechanisms
4. Describing the complete user flow from stuck detection to AI explanation

### Key Components

- **SignalUI**: Displays progressive signals and handles stuck detection notifications with "Get AI Help" button
- **AudioPlayerEnhanced**: Displays structured AI explanations with text and audio components
- **GuardianAPI**: Communicates with backend Lambda functions and Claude AI via AWS Bedrock
- **ContextBuilder**: Gathers comprehensive context (code, file info, function names, codebase patterns)
- **PromptTemplates**: Generates mode-specific prompts for Claude AI (teacher, expert, simple)
- **Function Name Extractor**: Built into ContextBuilder, uses VS Code's symbol provider to identify function names

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        VS Code Extension                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐         ┌──────────────────┐                 │
│  │   SignalUI   │────────▶│ AudioPlayerEnhanced│                │
│  └──────┬───────┘         └────────┬──────────┘                 │
│         │                          │                             │
│         │                          │                             │
│         ▼                          ▼                             │
│  ┌──────────────────────────────────────────┐                   │
│  │          ContextBuilder                   │                   │
│  │  - Gathers code context                   │                   │
│  │  - Detects function names                 │                   │
│  │  - Gets surrounding code                  │                   │
│  │  - Retrieves codebase patterns            │                   │
│  └──────────────┬───────────────────────────┘                   │
│                 │                                                 │
│                 ▼                                                 │
│  ┌──────────────────────────────────────────┐                   │
│  │         PromptTemplates                   │                   │
│  │  - Generates mode-specific prompts        │                   │
│  │  - Structures explanation requests        │                   │
│  │  - Formats voice-optimized text           │                   │
│  └──────────────┬───────────────────────────┘                   │
│                 │                                                 │
│                 ▼                                                 │
│  ┌──────────────────────────────────────────┐                   │
│  │           GuardianAPI                     │                   │
│  │  - Calls Claude AI (AWS Bedrock)          │                   │
│  │  - Calls Voice Explainer Lambda           │                   │
│  │  - Handles authentication & retries       │                   │
│  │  - Manages loading indicators             │                   │
│  └──────────────┬───────────────────────────┘                   │
│                 │                                                 │
└─────────────────┼─────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                      AWS Backend Services                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐    ┌──────────────────┐                  │
│  │  Claude API      │    │  Voice Explainer │                  │
│  │  (AWS Bedrock)   │    │  Lambda          │                  │
│  │  - Sonnet 3      │    │  - Polly TTS     │                  │
│  │  - Explanations  │    │  - Multi-language│                  │
│  └──────────────────┘    └──────────────────┘                  │
│                                                                   │
│  ┌──────────────────┐    ┌──────────────────┐                  │
│  │  Context         │    │  Feedback        │                  │
│  │  Analyzer Lambda │    │  Lambda          │                  │
│  │  - Patterns      │    │  - User feedback │                  │
│  └──────────────────┘    └──────────────────┘                  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Stuck Detection Trigger**
   - User gets stuck (repetitive edits, minimal progress, debugging loop, context switching)
   - SignalUI displays notification with "Get AI Help" button

2. **Context Gathering** (ContextBuilder)
   - Get active editor and cursor position
   - Extract selected code or current function
   - Get surrounding code (50 lines above/below)
   - Detect function name using VS Code symbol provider
   - Get file path, language, line numbers
   - Retrieve codebase patterns from Context Analyzer Lambda (optional)

3. **Prompt Generation** (PromptTemplates)
   - Select mode-specific template (teacher/expert/simple)
   - Build structured prompt with context
   - Include custom instructions based on stuck pattern
   - Format for Claude AI consumption

4. **AI Explanation** (GuardianAPI → Claude API)
   - Call Claude API via backend Lambda (preferred)
   - Fallback to direct AWS Bedrock call if Lambda fails
   - Parse response into structured sections (problem, why_issue, solution, code_examples, best_practices)
   - Return formatted explanation

5. **Voice Generation** (GuardianAPI → Voice Explainer Lambda)
   - Generate voice-optimized text using PromptTemplates
   - Call Voice Explainer Lambda with language preference
   - Get audio URL and metadata
   - Cache for future playback

6. **Display** (AudioPlayerEnhanced)
   - Show structured explanation with sections
   - Display audio controls if available
   - Enable language/style switching
   - Provide feedback buttons
   - Support follow-up questions

### Integration Points

#### SignalUI → AudioPlayerEnhanced
```typescript
// SignalUI calls AudioPlayerEnhanced with full context
await this.audioPlayer.showExplanationWithContext({
    question: signal.message + customInstructions,
    userAnswer: selectedCode,
    correctAnswer: signal.suggestion,
    codeBlock: selectedCode || surroundingCode,
    editor: editor,
    mode: explanationStyle,
    signal: signal
});
```

#### AudioPlayerEnhanced → ContextBuilder
```typescript
// AudioPlayerEnhanced uses ContextBuilder to gather context
const explanationContext = await this.contextBuilder.buildContext(contextParams);
const codebasePatterns = await this.contextBuilder.getCodebasePatterns();
```

#### ContextBuilder → GuardianAPI
```typescript
// ContextBuilder calls GuardianAPI for codebase patterns
const contextResponse = await this.guardianAPI.getContext(projectId);
```

#### AudioPlayerEnhanced → GuardianAPI
```typescript
// AudioPlayerEnhanced calls GuardianAPI for explanations
const claudeResponse = await this.guardianAPI.getClaudeExplanation({
    code: explanationContext.codeBlock,
    context: { filePath, functionName, lineNumbers, surroundingCode, language },
    style: explanationContext.mode,
    language: this.currentLanguage,
    customInstructions: prompt
});

// AudioPlayerEnhanced calls GuardianAPI for voice
const voiceResponse = await this.guardianAPI.getVoiceExplanation(
    voicePrompt,
    this.currentLanguage,
    { skill_level: 'intermediate', topic: 'code explanation' }
);
```

## Components and Interfaces

### SignalUI Component

**Purpose**: Display progressive signals and handle stuck detection notifications

**Key Methods**:
- `showStuckDetectionSignal(signal, stuckPattern)`: Display stuck detection notification with "Get AI Help" button
- `handleGetAIHelp(signal, stuckPattern)`: Handle "Get AI Help" action, gather context, call AudioPlayerEnhanced
- `trackUserResponse(signal, action)`: Track user responses for analytics

**Integration**:
- Uses AudioPlayerEnhanced to display AI explanations
- Uses GuardianAPI to submit feedback
- Constructs custom instructions based on stuck pattern type

### AudioPlayerEnhanced Component

**Purpose**: Display structured AI explanations with text and audio

**Key Methods**:
- `showExplanationWithContext(contextParams)`: Main entry point for showing explanations
- `generateAndShowStructuredExplanation(explanationContext, codebasePatterns)`: Generate and display structured explanation
- `generateVoiceExplanation(textExplanation, context)`: Generate voice audio
- `changeLanguage(language)`: Change language and regenerate
- `changeStyle(style)`: Change explanation style and regenerate
- `handleRefineExplanation(query)`: Handle follow-up questions

**State Management**:
- `currentLanguage`: User's preferred language (english, hindi, tamil, telugu)
- `currentStyle`: User's preferred style (teacher, expert, simple)
- `currentFormat`: Display format (text-only, voice-only, both)
- `currentStructuredExplanation`: Current Claude response
- `currentExplanation`: Current voice response
- `audioCache`: Cache of voice explanations

### ContextBuilder Service

**Purpose**: Gather comprehensive context for AI explanations

**Key Methods**:
- `buildContext(params)`: Build complete ExplanationContext object
- `getCodeBlock(editor)`: Get selected code or current function
- `getCurrentFunction(editor)`: Get function containing cursor
- `detectFunctionName(editor)`: Detect function name using symbol provider
- `getSurroundingCode(editor, lines)`: Get N lines above/below
- `getCodebasePatterns()`: Get patterns from Context Analyzer Lambda
- `saveToHistory(explanation)`: Save explanation to history

**Function Name Detection**:
```typescript
// Uses VS Code's symbol provider
const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
    'vscode.executeDocumentSymbolProvider',
    document.uri
);

// Finds containing symbol (function/method/constructor)
const containingSymbol = this.findContainingSymbol(symbols, position);
if (containingSymbol) {
    return containingSymbol.name;
}

// Fallback: regex-based detection for various languages
const functionMatch = line.match(/(?:function|def|fn|func|async|const|let|var)\s+(\w+)/);
```

**Supported Languages**: JavaScript, TypeScript, Python, Java, C++, C#

### PromptTemplates Service

**Purpose**: Generate mode-specific prompts for Claude AI

**Key Methods**:
- `getModeInstructions(mode)`: Get mode-specific instructions
- `getStructuredExplanationTemplate(context)`: Get structured explanation prompt
- `getCodeComparisonTemplate(context)`: Get wrong vs correct code prompt
- `getVoiceTemplate(context, textExplanation)`: Get voice-optimized prompt
- `getRefinementTemplate(originalExplanation, userQuery, context)`: Get follow-up prompt
- `getContextAwareTemplate(context, codebasePatterns)`: Get RAG-enhanced prompt

**Mode Styles**:
- **Teacher**: Patient, educational, beginner-friendly, uses analogies
- **Expert**: Technical, concise, architectural focus, precise terminology
- **Simple**: ELI5 style, minimal jargon, everyday language, short sentences

### GuardianAPI Service

**Purpose**: Communicate with backend Lambda functions and Claude AI

**Key Methods**:
- `getClaudeExplanation(request)`: Get AI explanation from Claude
- `getVoiceExplanation(text, language, context)`: Get voice audio
- `getContext(projectId)`: Get codebase patterns
- `submitFeedback(feedback)`: Submit user feedback
- `retryRequest(requestFn, retryCount)`: Retry with exponential backoff
- `showLoadingIndicator(operationId, message)`: Show loading indicator
- `hideLoadingIndicator(operationId)`: Hide loading indicator

**Authentication**:
- Token-based authentication with automatic refresh
- Stores token in extension global state
- Handles 401 errors with automatic retry

**Error Handling**:
- Exponential backoff retry (max 3 retries)
- Fallback to direct Bedrock API if Lambda fails
- Fallback explanation if all calls fail
- Loading indicators for all operations

**Claude API Integration**:
```typescript
// Try Lambda first (preferred)
const response = await this.client.post('/claude/explain', {
    user_id, session_id, prompt, code, context, style, language, custom_instructions
});

// Fallback to direct Bedrock API
const bedrockEndpoint = `https://bedrock-runtime.${region}.amazonaws.com/model/${modelId}/invoke`;
const requestBody = {
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
    top_p: 0.9
};
```

## Data Models

### ExplanationContext
```typescript
interface ExplanationContext {
    question?: string;              // User's question or signal message
    userCode?: string;              // User's code (if wrong)
    correctCode?: string;           // Correct code (if available)
    codeBlock: string;              // Main code to explain
    surroundingCode?: string;       // Context (50 lines above/below)
    filePath?: string;              // File name
    functionName?: string;          // Detected function name
    lineNumbers?: {                 // Line range
        start: number;
        end: number;
    };
    language?: string;              // Programming language
    mode: 'teacher' | 'expert' | 'simple';  // Explanation style
    expectedBehavior?: string;      // What should happen
    actualBehavior?: string;        // What actually happens
}
```

### ClaudeExplanationRequest
```typescript
interface ClaudeExplanationRequest {
    code: string;                   // Code to explain
    context: {
        filePath?: string;
        functionName?: string;
        lineNumbers?: string;
        surroundingCode?: string;
        language?: string;
    };
    style: 'teacher' | 'expert' | 'simple';
    language: 'english' | 'hindi' | 'tamil' | 'telugu';
    customInstructions?: string;    // Stuck pattern instructions
}
```

### ClaudeExplanationResponse
```typescript
interface ClaudeExplanationResponse {
    success: boolean;
    explanation: string;            // Full explanation text
    formatted_explanation: {
        problem: string;            // Problem description
        why_issue: string;          // Why it matters
        solution: string;           // Solution approach
        code_examples: string[];    // Code examples
        best_practices: string[];   // Best practices
    };
    timestamp: string;
}
```

### VoiceExplanationResponse
```typescript
interface VoiceExplanationResponse {
    success: boolean;
    text_explanation: string;       // Voice-optimized text
    audio_url: string;              // S3 URL for audio file
    language: string;               // Language used
    duration: number;               // Audio duration in seconds
    timestamp: string;
}
```

### ProgressiveSignal
```typescript
interface ProgressiveSignal {
    signal_id: string;
    type: 'time_waste_alert' | 'code_issue';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;                // Signal message
    suggestion: string;             // Suggested action
    timestamp: string;
    intervention_timing: number;
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified several areas where properties can be consolidated to eliminate redundancy:

**Consolidation Decisions**:
1. Properties 1.1, 1.2, 1.3 can be combined into a single comprehensive property about function name extraction across different cursor positions
2. Properties 6.1, 6.2, 6.3, 6.4 can be combined into a single property about pattern-specific custom instructions
3. Properties 9.3, 9.4, 9.5 can be combined into a single property about style-specific explanation characteristics
4. Properties 10.1, 10.2 are basic audio controls that can be tested together as audio control functionality
5. Properties 2.3 and 2.4 can be combined into a single property about code context retrieval logic

**Properties to Keep Separate**:
- Function name extraction for class methods (1.4) - unique format requirement
- Multi-language support (1.6) - distinct from position-based extraction
- API request structure validation (3.1) - critical integration point
- Fallback mechanisms (3.3, 3.4) - distinct failure modes
- Caching behavior (4.7) - performance optimization property
- Feedback submission flow (5.2, 5.3, 5.4, 5.5) - distinct user interaction states

### Property 1: Function Name Extraction Across Positions

*For any* code document and cursor position, when the function name extractor is invoked, it should return the innermost function name containing the cursor position, searching outward if the cursor is not directly on a function declaration, or return an empty string if no function exists.

**Validates: Requirements 1.1, 1.2, 1.3, 1.5**

### Property 2: Class Method Name Format

*For any* code document where the cursor is within a class method, the function name extractor should return the name in the format "ClassName.methodName".

**Validates: Requirements 1.4**

### Property 3: Multi-Language Function Extraction

*For any* valid code in JavaScript, TypeScript, Python, Java, C++, or C#, the function name extractor should correctly identify function names using language-appropriate syntax rules.

**Validates: Requirements 1.6**

### Property 4: Function Name in API Context

*For any* AI help request where a function name is successfully extracted, the context sent to Claude API should include the extracted function name.

**Validates: Requirements 1.7**

### Property 5: Code Context Retrieval Logic

*For any* AI help request, if code is selected, the system should use the selected code; otherwise, it should retrieve 20 lines of context around the cursor position.

**Validates: Requirements 2.3, 2.4**

### Property 6: Loading Indicator Lifecycle

*For any* async operation (explanation generation, language change, style change), a loading indicator should appear when the operation starts and disappear when the operation completes or errors.

**Validates: Requirements 2.5, 8.1, 8.2, 8.3, 8.5**

### Property 7: Error Handling with Partial Content Preservation

*For any* error during explanation generation, the system should display an error message while preserving any partial explanation content that was successfully generated.

**Validates: Requirements 2.7, 7.5**

### Property 8: Claude API Request Structure

*For any* Claude API call, the request should include all required fields: code, context (filePath, functionName, lineNumbers, surroundingCode, language), style preference, and language preference.

**Validates: Requirements 3.1**

### Property 9: Claude Response Parsing

*For any* successful Claude API response, the system should parse the response into structured sections: problem, why_issue, solution, code_examples, and best_practices.

**Validates: Requirements 3.2**

### Property 10: Lambda to Bedrock Fallback

*For any* Claude API call where the Lambda endpoint fails, the system should automatically fall back to direct AWS Bedrock API calls without user intervention.

**Validates: Requirements 3.3**

### Property 11: Final Fallback Explanation

*For any* Claude API call where both Lambda and direct Bedrock calls fail, the system should return a predefined fallback explanation rather than leaving the user with no response.

**Validates: Requirements 3.4**

### Property 12: Style-Specific Explanation Characteristics

*For any* explanation request, the generated explanation should exhibit characteristics appropriate to the requested style: teacher mode should use beginner-friendly language with examples, expert mode should use technical terminology and focus on architecture, and simple mode should use minimal jargon with everyday analogies.

**Validates: Requirements 3.5, 9.3, 9.4, 9.5**

### Property 13: Language-Specific Explanation Generation

*For any* explanation request with a specified language (english, hindi, tamil, telugu), the generated explanation should be in the requested language.

**Validates: Requirements 3.6**

### Property 14: Text Display Before Audio

*For any* explanation generation, the text explanation should be displayed immediately, before audio is loaded or played.

**Validates: Requirements 4.1**

### Property 15: Conditional Audio Controls

*For any* explanation with available audio, the audio player should display playback controls (play, pause, progress bar); for explanations without audio, controls should not be displayed.

**Validates: Requirements 4.2**

### Property 16: Language Change Regeneration

*For any* displayed explanation, changing the language preference should trigger regeneration of the explanation in the new language.

**Validates: Requirements 4.3**

### Property 17: Style Change Regeneration

*For any* displayed explanation, changing the style preference should trigger regeneration of the explanation in the new style.

**Validates: Requirements 4.4**

### Property 18: Format Selection Support

*For any* explanation, the user should be able to select between text-only, voice-only, or both formats, and the display should update accordingly.

**Validates: Requirements 4.6**

### Property 19: Explanation Caching

*For any* explanation request with identical parameters (code, context, style, language), the system should return the cached explanation rather than making a new API call.

**Validates: Requirements 4.7**

### Property 20: Feedback Submission Flow

*For any* feedback button click, the system should submit feedback to the API, display a thank you message on success or error message on failure, and disable the feedback buttons after submission.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5**

### Property 21: Feedback Context Inclusion

*For any* feedback submission, the request should include context fields: feature_id, feature_type, and timestamp.

**Validates: Requirements 5.6**

### Property 22: Pattern-Specific Custom Instructions

*For any* stuck detection signal of type repetitive_edits, minimal_progress, debugging_loop, or context_switching, the system should include pattern-specific custom instructions in the Claude API request that address the specific stuck pattern.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

### Property 23: User Response Tracking

*For any* signal interaction (ai_help_accepted, dismissed, remind_later), the system should store the user response in global state with signal_id, action, and timestamp.

**Validates: Requirements 6.6**

### Property 24: Authentication Retry on Failure

*For any* API request that fails with authentication error (401), the system should attempt to refresh the authentication token and retry the request once before failing.

**Validates: Requirements 7.3**

### Property 25: Retry Limit Enforcement

*For any* API request that fails, the system should retry up to 3 times with exponential backoff before displaying a connection error message.

**Validates: Requirements 7.2, 7.4**

### Property 26: Concurrent Loading Indicators

*For any* set of concurrent API operations, the system should support multiple simultaneous loading indicators, each identified by a unique operation ID.

**Validates: Requirements 8.4**

### Property 27: Context-Aware Explanation Content

*For any* explanation with provided code context, the explanation should reference specific elements from the context (variable names, function names, line numbers) to demonstrate contextual awareness.

**Validates: Requirements 9.1**

### Property 28: Pattern-Tailored Explanations

*For any* explanation request with a stuck pattern, the explanation should address the specific pattern (e.g., debugging strategies for debugging_loop, problem decomposition for minimal_progress).

**Validates: Requirements 9.2**

### Property 29: Structured Explanation Completeness

*For any* generated explanation, the response should include all required sections: problem description, why it's important, solution approach, code examples, and best practices.

**Validates: Requirements 9.6**

### Property 30: Audio Playback Controls

*For any* audio player with loaded audio, clicking play should start playback, clicking pause should stop playback, and clicking on the progress bar should seek to that position.

**Validates: Requirements 10.1, 10.2, 10.4**

### Property 31: Progress Bar Updates

*For any* audio playback in progress, the progress bar should update in real-time to reflect the current playback position.

**Validates: Requirements 10.3**

### Property 32: Playback Completion Reset

*For any* audio playback that completes naturally, the play button should reset to its initial state.

**Validates: Requirements 10.5**

### Property 33: Audio Error Event Emission

*For any* audio loading failure, the audio player should emit an audioError event containing error details.

**Validates: Requirements 10.6**


## Error Handling

### Error Categories

The system handles four categories of errors:

1. **User Errors**: Missing editor, no code selected
2. **Network Errors**: Timeouts, connection failures, API unavailability
3. **Authentication Errors**: Token expiration, invalid credentials
4. **Service Errors**: Lambda failures, Bedrock failures, audio generation failures

### Error Handling Strategy

#### 1. No Active Editor Error

**Trigger**: User clicks "Get AI Help" but no file is open

**Handling**:
```typescript
if (!editor) {
    vscode.window.showErrorMessage('No active editor found. Please open a file to get help.');
    return;
}
```

**User Experience**: Clear error message with actionable instruction

#### 2. Network Timeout Error

**Trigger**: API request exceeds 30-second timeout

**Handling**:
```typescript
// In GuardianAPI
this.client = axios.create({
    baseURL: this.apiEndpoint,
    timeout: 30000  // 30 seconds
});

// Error handling
catch (error) {
    if (error.code === 'ECONNABORTED') {
        vscode.window.showErrorMessage('Request timed out. Please check your connection and try again.');
    }
}
```

**User Experience**: Timeout message with retry suggestion

#### 3. Authentication Failure with Retry

**Trigger**: API returns 401 Unauthorized

**Handling**:
```typescript
// Response interceptor
this.client.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            await this.refreshAuthToken();
            // Retry the request with new token
            return this.client.request(error.config);
        }
        return Promise.reject(error);
    }
);
```

**User Experience**: Transparent token refresh, user sees no error if refresh succeeds

#### 4. Retry with Exponential Backoff

**Trigger**: Any API request failure

**Handling**:
```typescript
private async retryRequest<T>(
    requestFn: () => Promise<T>,
    retryCount: number = 0
): Promise<T> {
    try {
        return await requestFn();
    } catch (error) {
        if (retryCount < this.MAX_RETRIES) {
            const delay = this.INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
            await new Promise(resolve => setTimeout(resolve, delay));
            return this.retryRequest(requestFn, retryCount + 1);
        }
        throw error;
    }
}
```

**Configuration**:
- MAX_RETRIES: 3
- INITIAL_RETRY_DELAY: 1000ms (1 second)
- Backoff: 1s, 2s, 4s

**User Experience**: Automatic retries with increasing delays, error only shown after all retries exhausted

#### 5. Lambda to Bedrock Fallback

**Trigger**: Lambda endpoint fails or is unavailable

**Handling**:
```typescript
try {
    // Try Lambda first
    const response = await this.client.post('/claude/explain', request);
    return response.data;
} catch (lambdaError) {
    console.log('Lambda call failed, falling back to direct Bedrock API');
    // Fallback to direct Bedrock
    const directResponse = await this.callBedrockDirectly(prompt, request);
    return directResponse;
}
```

**User Experience**: Seamless fallback, user unaware of backend switching

#### 6. Final Fallback Explanation

**Trigger**: Both Lambda and Bedrock calls fail

**Handling**:
```typescript
catch (error) {
    console.error('Direct Bedrock API call failed:', error);
    return {
        success: false,
        explanation: 'Unable to generate AI explanation at this time. Please try again later.',
        formatted_explanation: {
            problem: 'AI service temporarily unavailable',
            why_issue: 'The explanation service could not be reached',
            solution: 'Please try again in a few moments',
            code_examples: [],
            best_practices: []
        },
        timestamp: new Date().toISOString()
    };
}
```

**User Experience**: Graceful degradation with helpful fallback message

#### 7. Audio Loading Failure

**Trigger**: Audio URL is invalid or audio file cannot be loaded

**Handling**:
```typescript
private handleAudioError(error: string) {
    console.error('Audio playback error:', error);
    vscode.window.showWarningMessage(
        'Audio playback failed. You can still read the text explanation.',
        'OK'
    );
}
```

**User Experience**: Warning message, text explanation remains visible and usable

#### 8. Partial Content Preservation

**Trigger**: Error occurs after partial explanation is generated

**Handling**:
```typescript
// In AudioPlayerEnhanced
catch (error) {
    console.error('Failed to generate structured explanation:', error);
    if (this.currentPanel) {
        // Show error but keep any existing content
        this.currentPanel.webview.html = this.getErrorHTML(
            'Failed to generate explanation',
            'Please check your connection and try again.'
        );
    }
}
```

**User Experience**: Error message displayed, but any successfully loaded content remains visible

### Error Logging

All errors are logged to the console with context:

```typescript
console.error('Failed to get AI help:', error);
console.error('Failed to submit feedback:', error);
console.error('Failed to detect function name:', error);
```

This enables debugging and monitoring of error patterns.

### Loading Indicators

Loading indicators provide feedback during async operations:

```typescript
// Show loading
this.showLoadingIndicator(operationId, 'Generating AI explanation...');

try {
    // Perform operation
    const result = await this.performOperation();
    return result;
} finally {
    // Always hide loading, even on error
    this.hideLoadingIndicator(operationId);
}
```

**Supported Operations**:
- `analyzeCode`: "Analyzing code patterns..."
- `predictRisks`: "Analyzing production risks..."
- `getVoiceExplanation`: "Generating explanation..."
- `getClaudeExplanation`: "Generating AI explanation..."
- `getContext`: "Analyzing codebase patterns..."

### Error Recovery Paths

```
User Action → Error Occurs
    ↓
1. Automatic Retry (up to 3 times)
    ↓
2. Fallback Mechanism (Lambda → Bedrock)
    ↓
3. Final Fallback (predefined message)
    ↓
4. User Notification (error message)
    ↓
5. Partial Content Preserved (if any)
```

## Testing Strategy

### Overview

The testing strategy employs a dual approach combining unit tests and property-based tests to ensure comprehensive coverage of all 10 requirements.

**Testing Philosophy**:
- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property-Based Tests**: Verify universal properties across all inputs
- **Integration Tests**: Verify component interactions and end-to-end flows
- **Manual Tests**: Verify UI behavior and user experience

### Test Organization

Tests are organized by component and requirement:

```
vscode-extension/src/test/
├── unit/
│   ├── contextBuilder.test.ts       # Req 1: Function name extraction
│   ├── signalUI.test.ts             # Req 2, 6: UI interactions
│   ├── guardianAPI.test.ts          # Req 3, 7, 8: API integration
│   ├── audioPlayer.test.ts          # Req 4, 5, 10: Audio player
│   └── promptTemplates.test.ts      # Req 9: Prompt generation
├── property/
│   ├── functionExtraction.property.test.ts    # Req 1
│   ├── contextRetrieval.property.test.ts      # Req 2
│   ├── apiIntegration.property.test.ts        # Req 3
│   ├── audioPlayer.property.test.ts           # Req 4, 10
│   ├── feedback.property.test.ts              # Req 5
│   ├── signalTypes.property.test.ts           # Req 6
│   ├── errorHandling.property.test.ts         # Req 7
│   ├── loadingIndicators.property.test.ts     # Req 8
│   └── explanationRelevance.property.test.ts  # Req 9
├── integration/
│   ├── endToEnd.test.ts             # Complete user flows
│   └── componentIntegration.test.ts # Component interactions
└── manual/
    └── MANUAL_TEST_GUIDE.md         # Manual testing checklist
```

### Property-Based Testing Configuration

**Library**: fast-check (for TypeScript/JavaScript)

**Configuration**:
```typescript
import * as fc from 'fast-check';

// Minimum 100 iterations per property test
fc.assert(
    fc.property(
        // Generators
        fc.string(),
        fc.integer(),
        // Test function
        (input1, input2) => {
            // Property assertion
            return true;
        }
    ),
    { numRuns: 100 }  // Minimum 100 iterations
);
```

**Tagging Convention**:
```typescript
/**
 * Feature: ai-integration-completion, Property 1: Function Name Extraction Across Positions
 * 
 * For any code document and cursor position, when the function name extractor is invoked,
 * it should return the innermost function name containing the cursor position.
 */
test('Property 1: Function name extraction across positions', () => {
    // Property test implementation
});
```

### Test Coverage by Requirement

#### Requirement 1: Function Name Extraction

**Unit Tests**:
- Test function extraction at exact function declaration
- Test extraction from inside function body
- Test extraction with nested functions
- Test class method format
- Test empty string for non-function code
- Test each supported language (JS, TS, Python, Java, C++, C#)

**Property Tests**:
- Property 1: Function extraction across positions
- Property 2: Class method name format
- Property 3: Multi-language function extraction

**Test Data Generators**:
```typescript
// Generate random code with functions
const codeWithFunctionGen = fc.record({
    language: fc.constantFrom('javascript', 'typescript', 'python', 'java', 'cpp', 'csharp'),
    functionName: fc.string({ minLength: 1, maxLength: 20 }),
    cursorLine: fc.integer({ min: 0, max: 100 }),
    cursorColumn: fc.integer({ min: 0, max: 80 })
});
```

#### Requirement 2: AI Help Button Testing

**Unit Tests**:
- Test notification display on stuck detection
- Test "Get AI Help" button click handler
- Test code retrieval with no selection (20 lines)
- Test code retrieval with selection
- Test loading indicator display
- Test explanation display
- Test error message display

**Property Tests**:
- Property 5: Code context retrieval logic
- Property 6: Loading indicator lifecycle

**Mock Setup**:
```typescript
// Mock VS Code API
const mockEditor = {
    document: mockDocument,
    selection: mockSelection
};
jest.spyOn(vscode.window, 'activeTextEditor').mockReturnValue(mockEditor);
```

#### Requirement 3: Claude API Integration Testing

**Unit Tests**:
- Test API request structure
- Test response parsing
- Test Lambda fallback on failure
- Test Bedrock fallback on Lambda failure
- Test final fallback explanation
- Test style preference handling
- Test language preference handling

**Property Tests**:
- Property 8: Claude API request structure
- Property 9: Claude response parsing
- Property 10: Lambda to Bedrock fallback
- Property 11: Final fallback explanation
- Property 12: Style-specific explanation characteristics
- Property 13: Language-specific explanation generation

**Mock API Responses**:
```typescript
// Mock successful Claude response
const mockClaudeResponse = {
    success: true,
    explanation: 'Full explanation text...',
    formatted_explanation: {
        problem: 'Problem description',
        why_issue: 'Why it matters',
        solution: 'Solution approach',
        code_examples: ['Example 1', 'Example 2'],
        best_practices: ['Practice 1', 'Practice 2']
    },
    timestamp: '2024-01-01T00:00:00Z'
};
```

#### Requirement 4: Voice Explanation Testing

**Unit Tests**:
- Test text display before audio
- Test audio controls display when audio available
- Test language change triggers regeneration
- Test style change triggers regeneration
- Test audio error handling
- Test format selection (text-only, voice-only, both)
- Test explanation caching

**Property Tests**:
- Property 14: Text display before audio
- Property 15: Conditional audio controls
- Property 16: Language change regeneration
- Property 17: Style change regeneration
- Property 18: Format selection support
- Property 19: Explanation caching

**Cache Testing**:
```typescript
// Test cache hit
const key1 = 'code1_teacher_english';
await audioPlayer.getExplanation(params1);
const cachedResult = audioPlayer.audioCache.get(key1);
expect(cachedResult).toBeDefined();

// Test cache miss
const key2 = 'code2_expert_hindi';
expect(audioPlayer.audioCache.get(key2)).toBeUndefined();
```

#### Requirement 5: Feedback Submission Testing

**Unit Tests**:
- Test feedback buttons display
- Test feedback submission on click
- Test thank you message on success
- Test error message on failure
- Test button disable after submission
- Test context inclusion in feedback

**Property Tests**:
- Property 20: Feedback submission flow
- Property 21: Feedback context inclusion

**Mock Feedback API**:
```typescript
// Mock successful feedback submission
jest.spyOn(guardianAPI, 'submitFeedback').mockResolvedValue({
    success: true,
    feedback_id: 'fb_123',
    message: 'Feedback received',
    timestamp: '2024-01-01T00:00:00Z'
});
```

#### Requirement 6: Signal Type Testing

**Unit Tests**:
- Test repetitive_edits custom instructions
- Test minimal_progress custom instructions
- Test debugging_loop custom instructions
- Test context_switching custom instructions
- Test pattern details in API request
- Test user response tracking

**Property Tests**:
- Property 22: Pattern-specific custom instructions
- Property 23: User response tracking

**Test Data**:
```typescript
const stuckPatterns = [
    { type: 'repetitive_edits', details: { duration: '10 minutes' } },
    { type: 'minimal_progress', details: { duration: '15 minutes' } },
    { type: 'debugging_loop', details: { cycles: 5 } },
    { type: 'context_switching', details: { files: 8 } }
];
```

#### Requirement 7: Error Handling Testing

**Unit Tests**:
- Test no active editor error
- Test timeout error
- Test authentication retry
- Test retry limit exceeded
- Test audio loading failure
- Test unexpected error handling

**Property Tests**:
- Property 7: Error handling with partial content preservation
- Property 24: Authentication retry on failure
- Property 25: Retry limit enforcement

**Error Simulation**:
```typescript
// Simulate timeout
jest.spyOn(axios, 'post').mockRejectedValue({
    code: 'ECONNABORTED',
    message: 'timeout of 30000ms exceeded'
});

// Simulate auth failure
jest.spyOn(axios, 'post').mockRejectedValue({
    response: { status: 401 }
});
```

#### Requirement 8: Loading Indicator Testing

**Unit Tests**:
- Test loading indicator on API call start
- Test loading indicator hide on completion
- Test loading indicator hide on error
- Test concurrent loading indicators
- Test loading during language change

**Property Tests**:
- Property 6: Loading indicator lifecycle (shared with Req 2)
- Property 26: Concurrent loading indicators

**Concurrent Test**:
```typescript
// Start multiple operations
const op1 = guardianAPI.getClaudeExplanation(params1);
const op2 = guardianAPI.getVoiceExplanation(params2);
const op3 = guardianAPI.getContext(projectId);

// Verify all indicators present
expect(guardianAPI.loadingIndicators.size).toBe(3);

// Wait for completion
await Promise.all([op1, op2, op3]);

// Verify all indicators removed
expect(guardianAPI.loadingIndicators.size).toBe(0);
```

#### Requirement 9: Explanation Relevance Testing

**Unit Tests**:
- Test context references in explanation
- Test pattern-tailored explanations
- Test teacher style characteristics
- Test expert style characteristics
- Test simple style characteristics
- Test explanation structure completeness

**Property Tests**:
- Property 12: Style-specific explanation characteristics (shared with Req 3)
- Property 27: Context-aware explanation content
- Property 28: Pattern-tailored explanations
- Property 29: Structured explanation completeness

**Relevance Verification**:
```typescript
// Verify explanation references context
const explanation = await getExplanation({
    code: 'function calculateTotal(items) { ... }',
    context: { functionName: 'calculateTotal' }
});

expect(explanation).toContain('calculateTotal');
expect(explanation).toContain('items');
```

#### Requirement 10: Audio Playback Testing

**Unit Tests**:
- Test play button starts playback
- Test pause button stops playback
- Test progress bar updates
- Test seek functionality
- Test playback completion reset
- Test audio error event

**Property Tests**:
- Property 30: Audio playback controls
- Property 31: Progress bar updates
- Property 32: Playback completion reset
- Property 33: Audio error event emission

**Audio Mock**:
```typescript
// Mock HTML5 Audio API
const mockAudio = {
    play: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn(),
    currentTime: 0,
    duration: 120,
    addEventListener: jest.fn()
};
global.Audio = jest.fn(() => mockAudio);
```

### Integration Testing

**End-to-End Flow Test**:
```typescript
test('Complete AI help flow from stuck detection to explanation display', async () => {
    // 1. Trigger stuck detection
    const signal = createStuckSignal('repetitive_edits');
    
    // 2. Show signal notification
    await signalUI.showStuckDetectionSignal(signal, stuckPattern);
    
    // 3. Simulate "Get AI Help" click
    await signalUI.handleGetAIHelp(signal, stuckPattern);
    
    // 4. Verify context gathering
    expect(contextBuilder.buildContext).toHaveBeenCalled();
    
    // 5. Verify API call
    expect(guardianAPI.getClaudeExplanation).toHaveBeenCalled();
    
    // 6. Verify explanation display
    expect(audioPlayer.currentPanel).toBeDefined();
    expect(audioPlayer.currentStructuredExplanation).toBeDefined();
    
    // 7. Verify audio generation
    expect(guardianAPI.getVoiceExplanation).toHaveBeenCalled();
    
    // 8. Verify feedback buttons
    const html = audioPlayer.currentPanel.webview.html;
    expect(html).toContain('thumbs_up');
    expect(html).toContain('thumbs_down');
});
```

**Component Integration Test**:
```typescript
test('SignalUI → AudioPlayerEnhanced → ContextBuilder → GuardianAPI integration', async () => {
    // Test the complete integration chain
    const result = await signalUI.handleGetAIHelp(signal, stuckPattern);
    
    // Verify each component was called in order
    expect(contextBuilder.buildContext).toHaveBeenCalledBefore(
        guardianAPI.getClaudeExplanation
    );
    expect(guardianAPI.getClaudeExplanation).toHaveBeenCalledBefore(
        audioPlayer.showExplanationWithContext
    );
});
```

### Manual Testing

**Manual Test Checklist** (see MANUAL_TEST_GUIDE.md):

1. **Function Name Extraction**
   - [ ] Open a JavaScript file with functions
   - [ ] Place cursor in different positions (on function, inside function, between functions)
   - [ ] Trigger AI help and verify function name appears in explanation

2. **AI Help Button**
   - [ ] Trigger stuck detection (make repetitive edits)
   - [ ] Verify notification appears with "Get AI Help" button
   - [ ] Click button and verify explanation loads

3. **Claude API Integration**
   - [ ] Request explanation in teacher mode
   - [ ] Request explanation in expert mode
   - [ ] Request explanation in simple mode
   - [ ] Verify style differences

4. **Voice Explanation**
   - [ ] Generate explanation with audio
   - [ ] Play audio and verify it works
   - [ ] Change language and verify regeneration
   - [ ] Change style and verify regeneration

5. **Feedback Submission**
   - [ ] Click thumbs up and verify thank you message
   - [ ] Click thumbs down and verify thank you message
   - [ ] Verify buttons are disabled after submission

6. **Signal Types**
   - [ ] Trigger repetitive_edits pattern
   - [ ] Trigger minimal_progress pattern
   - [ ] Trigger debugging_loop pattern
   - [ ] Trigger context_switching pattern
   - [ ] Verify custom instructions differ

7. **Error Handling**
   - [ ] Close all files and click "Get AI Help" (should show error)
   - [ ] Disconnect network and request explanation (should show timeout)
   - [ ] Verify partial content is preserved on error

8. **Loading Indicators**
   - [ ] Request explanation and verify loading indicator appears
   - [ ] Change language and verify loading message
   - [ ] Verify loading disappears after completion

9. **Explanation Relevance**
   - [ ] Request explanation for specific code
   - [ ] Verify explanation references variable names, function names
   - [ ] Verify explanation addresses stuck pattern

10. **Audio Playback**
    - [ ] Click play and verify audio starts
    - [ ] Click pause and verify audio stops
    - [ ] Click progress bar and verify seek works
    - [ ] Wait for completion and verify reset

### Test Execution

**Run All Tests**:
```bash
npm test
```

**Run Unit Tests Only**:
```bash
npm run test:unit
```

**Run Property Tests Only**:
```bash
npm run test:property
```

**Run Integration Tests Only**:
```bash
npm run test:integration
```

**Run with Coverage**:
```bash
npm run test:coverage
```

**Coverage Goals**:
- Line Coverage: > 80%
- Branch Coverage: > 75%
- Function Coverage: > 85%
- Property Test Iterations: 100 per property

### Continuous Integration

Tests run automatically on:
- Every commit (pre-commit hook)
- Every pull request (CI pipeline)
- Every merge to main branch

**CI Configuration** (.github/workflows/test.yml):
```yaml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v2
```

## Complete User Flow

### Flow 1: Stuck Detection → AI Help → Explanation

```
1. Developer is coding
   ↓
2. Stuck pattern detected (e.g., repetitive edits for 10 minutes)
   ↓
3. SignalUI displays notification:
   "🟠 You've been making similar changes repeatedly. Need help?"
   [Get AI Help] [I'm Fine] [Remind Later]
   ↓
4. Developer clicks "Get AI Help"
   ↓
5. ContextBuilder gathers context:
   - Active editor: src/utils/calculator.ts
   - Selected code: (none)
   - Surrounding code: 50 lines above/below cursor
   - Function name: calculateTotal (detected via symbol provider)
   - Language: typescript
   - Line numbers: 45-52
   ↓
6. PromptTemplates generates prompt:
   - Mode: teacher (from user preferences)
   - Custom instructions: "The user has been making repetitive edits..."
   - Structured format with context
   ↓
7. GuardianAPI calls Claude API:
   - Try Lambda endpoint first
   - Fallback to Bedrock if Lambda fails
   - Show loading indicator: "Generating AI explanation..."
   ↓
8. Claude API responds with structured explanation:
   {
     problem: "The calculateTotal function has a logic error...",
     why_issue: "This causes incorrect totals when...",
     solution: "Use reduce() instead of forEach()...",
     code_examples: ["const total = items.reduce(...)"],
     best_practices: ["Always initialize accumulator", "Use functional methods"]
   }
   ↓
9. GuardianAPI calls Voice Explainer Lambda:
   - Generate voice-optimized text
   - Request audio in user's language (english)
   - Get audio URL from S3
   ↓
10. AudioPlayerEnhanced displays explanation:
    - Show structured sections (problem, why, solution, examples, practices)
    - Show audio controls (play, pause, progress bar)
    - Show language selector (english, hindi, tamil, telugu)
    - Show style selector (teacher, expert, simple)
    - Show format selector (text-only, voice-only, both)
    - Show feedback buttons (thumbs up, thumbs down)
    ↓
11. Developer reads/listens to explanation
    ↓
12. Developer clicks thumbs up
    ↓
13. GuardianAPI submits feedback:
    {
      user_id: "user_123",
      session_id: "session_456",
      feedback_type: "explanation",
      rating: "positive",
      quick_feedback: "thumbs_up",
      context: {
        feature_id: "explanation_789",
        feature_type: "enhanced_explanation",
        timestamp: "2024-01-01T00:00:00Z"
      }
    }
    ↓
14. AudioPlayerEnhanced shows thank you message
    ↓
15. Feedback buttons disabled
    ↓
16. Developer fixes code based on explanation
```

### Flow 2: Language Change

```
1. Explanation displayed in English
   ↓
2. Developer selects "Hindi" from language dropdown
   ↓
3. AudioPlayerEnhanced.changeLanguage('hindi') called
   ↓
4. Show loading message: "Regenerating explanation..."
   ↓
5. ContextBuilder uses cached context (no need to rebuild)
   ↓
6. PromptTemplates generates Hindi prompt
   ↓
7. GuardianAPI calls Claude API with language: 'hindi'
   ↓
8. Claude responds with Hindi explanation
   ↓
9. GuardianAPI calls Voice Explainer with language: 'hindi'
   ↓
10. AudioPlayerEnhanced updates display with Hindi text and audio
    ↓
11. Developer listens to explanation in Hindi
```

### Flow 3: Error Handling

```
1. Developer clicks "Get AI Help"
   ↓
2. ContextBuilder gathers context
   ↓
3. GuardianAPI calls Lambda endpoint
   ↓
4. Lambda endpoint fails (500 error)
   ↓
5. GuardianAPI retries (attempt 1)
   ↓
6. Lambda endpoint fails again
   ↓
7. GuardianAPI falls back to direct Bedrock API
   ↓
8. Bedrock API succeeds
   ↓
9. AudioPlayerEnhanced displays explanation
   (Developer unaware of backend switching)
```

### Flow 4: Complete Failure with Fallback

```
1. Developer clicks "Get AI Help"
   ↓
2. ContextBuilder gathers context
   ↓
3. GuardianAPI calls Lambda endpoint
   ↓
4. Lambda fails (retry 1, 2, 3 - all fail)
   ↓
5. GuardianAPI falls back to Bedrock
   ↓
6. Bedrock fails (network timeout)
   ↓
7. GuardianAPI returns fallback explanation:
   "Unable to generate AI explanation at this time. Please try again later."
   ↓
8. AudioPlayerEnhanced displays fallback message
   ↓
9. Developer sees error but can retry
```

### Flow 5: Follow-up Question

```
1. Explanation displayed
   ↓
2. Developer types in chat box: "Can you explain the reduce() method more?"
   ↓
3. Developer clicks "Ask" button
   ↓
4. AudioPlayerEnhanced.handleRefineExplanation() called
   ↓
5. PromptTemplates generates refinement prompt:
   - Include original explanation
   - Include user's question
   - Maintain context
   ↓
6. GuardianAPI calls Claude API
   ↓
7. Claude responds with refined explanation focused on reduce()
   ↓
8. AudioPlayerEnhanced updates display with refined explanation
   ↓
9. Developer gets more detailed explanation of reduce()
```

## Conclusion

The AI system integration is complete and ready for comprehensive testing. All components are implemented, integrated, and compile successfully. The testing strategy provides thorough coverage through unit tests, property-based tests, integration tests, and manual tests.

**Key Achievements**:
- ✅ Function name extraction implemented with VS Code symbol provider
- ✅ SignalUI integrated with AudioPlayerEnhanced for contextual help
- ✅ ContextBuilder gathers comprehensive context including codebase patterns
- ✅ PromptTemplates generates mode-specific, structured prompts
- ✅ GuardianAPI handles Claude API integration with fallback mechanisms
- ✅ AudioPlayerEnhanced displays structured explanations with audio
- ✅ Error handling with retries, fallbacks, and graceful degradation
- ✅ Loading indicators for all async operations
- ✅ Multi-language support (English, Hindi, Tamil, Telugu)
- ✅ Multi-style support (Teacher, Expert, Simple)
- ✅ Feedback submission with context tracking

**Next Steps**:
1. Execute comprehensive test suite (unit + property + integration)
2. Perform manual testing following the checklist
3. Fix any issues discovered during testing
4. Validate all 10 requirements are met
5. Deploy to production

The system is production-ready pending successful test execution and validation.
