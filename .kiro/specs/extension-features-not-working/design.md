# Extension Features Not Working - Bugfix Design

## Overview

This bugfix addresses 5 critical feature failures in the CodePartner VS Code extension that prevent users from getting help when stuck and understanding their productivity patterns. The issues span session retrospectives, learning resources, voice/text explanations, AI-powered stuck detection, and signal detection reliability.

The fix strategy involves:
1. Debugging and fixing the retrospective display pipeline
2. Implementing YouTube search integration for Learn More
3. Creating a comprehensive "Explain Selected Code" feature with chat interface
4. Integrating Claude API for context-aware AI explanations
5. Tuning signal detection thresholds and improving pattern recognition

## Glossary

- **Bug_Condition (C)**: The conditions that trigger each of the 5 feature failures
- **Property (P)**: The desired behavior when features work correctly
- **Preservation**: Existing session management, risk alerts, and extension activation that must remain unchanged
- **SessionManager**: The service in `vscode-extension/src/services/SessionManager.ts` that manages coding sessions and retrospectives
- **ProductionAlertUI**: The UI component in `vscode-extension/src/ui/ProductionAlertUI.ts` that displays production risk alerts
- **AudioPlayer**: The UI component in `vscode-extension/src/ui/AudioPlayer.ts` that displays voice and text explanations
- **GuardianAPI**: The service in `vscode-extension/src/services/GuardianAPI.ts` that communicates with backend Lambda functions
- **TimeTracker**: The service in `vscode-extension/src/services/TimeTracker.ts` that tracks coding activities and detects stuck patterns
- **Retrospective**: A comprehensive session summary showing productivity metrics, achievements, and recommendations
- **Context-Aware Explanation**: An AI-generated explanation that references specific code, function names, file paths, and surrounding context

## Bug Details

### Fault Condition

The bugs manifest across 5 distinct feature areas, each with specific trigger conditions:

**Issue 1: Session Retrospective Not Showing**

The retrospective generation is called but may not display properly due to webview issues, HTML generation errors, or API response handling problems.

**Issue 2: Learn More Button Placeholder**

The Learn More button shows a placeholder message instead of opening YouTube videos because the `showLearningResources` method only displays an info message and doesn't construct search queries or open external URLs.

**Issue 3: Voice/Text Explanation Not Comprehensive**

The explanation feature lacks a dedicated command, context menu integration, chat interface, and proper formatting. The AudioPlayer exists but doesn't support interactive refinement or context-aware explanations.

**Issue 4: AI Stuck Detection Not Working**

The stuck detection thresholds exist (5-15 minutes) but there's no Claude API integration to generate custom explanations, and the detection may not trigger reliably.

**Issue 5: Signal Detection Reliability**

Signal detection thresholds may be too aggressive or too lenient, causing false positives or missed detections.

**Formal Specification:**
```
FUNCTION isBugCondition_Issue1(input)
  INPUT: input of type SessionEndEvent
  OUTPUT: boolean
  
  RETURN input.sessionEnded = true
         AND input.sessionDuration > 600000  // 10 minutes
         AND (retrospectiveWebviewNotDisplayed OR retrospectiveHTMLEmpty OR apiCallFailed)
END FUNCTION

FUNCTION isBugCondition_Issue2(input)
  INPUT: input of type LearnMoreClickEvent
  OUTPUT: boolean
  
  RETURN input.buttonClicked = "Learn More"
         AND input.riskCategory IN ['Error Handling', 'Security Vulnerability', 'Performance Issue', ...]
         AND placeholderMessageShown = true
         AND youtubeSearchNotOpened = true
END FUNCTION

FUNCTION isBugCondition_Issue3(input)
  INPUT: input of type CodeSelectionEvent
  OUTPUT: boolean
  
  RETURN input.codeSelected = true
         AND (explainCommandNotAvailable OR contextMenuMissing OR chatSectionMissing 
              OR voiceQualityPoor OR textFormattingPoor OR notContextAware)
END FUNCTION

FUNCTION isBugCondition_Issue4(input)
  INPUT: input of type StuckDetectionEvent
  OUTPUT: boolean
  
  RETURN input.timeOnSameCode > 600000  // 10 minutes
         AND input.repetitiveEdits > 50
         AND (stuckDetectionNotTriggered OR claudeAPINotIntegrated OR explanationNotCustomized)
END FUNCTION

FUNCTION isBugCondition_Issue5(input)
  INPUT: input of type SignalDetectionEvent
  OUTPUT: boolean
  
  RETURN input.stuckPattern = true
         AND (signalNotTriggered OR signalTriggeredIncorrectly OR thresholdsNotTuned)
END FUNCTION
```

### Examples

**Issue 1: Session Retrospective**
- User works for 30 minutes, clicks "End Session" → Expected: Retrospective webview displays with metrics → Actual: No webview appears or webview is blank
- User completes a productive session → Expected: See achievements, time breakdown, recommendations → Actual: Only sees "Session ended" message

**Issue 2: Learn More Button**
- User clicks "Learn More" on SQL Injection risk → Expected: YouTube opens with "SQL Injection tutorial fix best practices" search → Actual: Shows "Learning resources feature coming soon!"
- User clicks "Learn More" on Memory Leak risk → Expected: Opens relevant tutorial videos → Actual: Placeholder message

**Issue 3: Voice/Text Explanation**
- User selects buggy code, right-clicks → Expected: "Explain Selected Code" option in context menu → Actual: Option doesn't exist
- User requests explanation → Expected: Chat section to refine explanation → Actual: No chat interface, can't ask follow-up questions
- User receives voice explanation → Expected: Clear, natural speech → Actual: Poor quality "babbling" audio
- User receives text explanation → Expected: Structured format with problem/solution/examples → Actual: Unclear, poorly formatted text

**Issue 4: AI Stuck Detection**
- User stuck on same function for 15 minutes → Expected: AI detects pattern and offers Claude-powered explanation → Actual: No detection or generic explanation
- User requests "teacher mode" explanation → Expected: Educational, beginner-friendly explanation → Actual: Style not customized

**Issue 5: Signal Detection**
- User makes 60 repetitive edits in 5 minutes → Expected: Signal triggers with helpful suggestion → Actual: No signal or irrelevant signal
- User idle for 6 minutes → Expected: Signal asks if help is needed → Actual: Signal doesn't trigger or triggers too early

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Session start/pause/resume functionality must continue to work exactly as before
- Production risk detection and display must remain unchanged
- Extension activation and command registration must work correctly
- Existing AudioPlayer language selection and playback controls must continue functioning
- TimeTracker activity recording must continue tracking file changes, typing, debugging, and idle time
- GuardianAPI backend communication must maintain correct authentication and error handling

**Scope:**
All inputs that do NOT involve the 5 specific bug conditions should be completely unaffected by this fix. This includes:
- Starting and managing sessions (except retrospective display)
- Viewing production risk details and ignoring risks (except Learn More button)
- All other extension commands and UI interactions
- Backend API calls for features not related to the bugs

## Hypothesized Root Cause

Based on the bug description and code analysis, the most likely issues are:

### Issue 1: Session Retrospective Not Showing

1. **Webview Display Issue**: The `showRetrospective` method creates a webview panel but may not be properly displaying it
   - The webview HTML generation in `getRetrospectiveHtml` may be incomplete or have errors
   - The webview may be created but not brought to focus
   - The retrospective data structure from the API may not match what the HTML expects

2. **API Response Handling**: The `getSessionRetrospective` call may fail silently or return unexpected data
   - Error handling catches the exception but doesn't provide fallback retrospective
   - The retrospective data may be null or malformed

3. **HTML Generation Errors**: The `getRetrospectiveHtml` method may have bugs in rendering the retrospective data
   - Missing null checks for optional fields
   - Incorrect data structure assumptions
   - CSS or JavaScript errors in the generated HTML

### Issue 2: Learn More Button Placeholder

1. **Incomplete Implementation**: The `showLearningResources` method only shows a placeholder message
   - No YouTube search query construction
   - No `vscode.env.openExternal()` call to open browser
   - No URL encoding for search terms

2. **Missing Query Construction Logic**: Need to build search query from risk category and description
   - Format: `{risk.category} {risk.type} tutorial fix best practices`
   - Need to encode special characters for URL

### Issue 3: Voice/Text Explanation Not Comprehensive

1. **Missing Command Registration**: No "Explain Selected Code" command registered in extension.ts
   - Command not added to package.json commands array
   - No context menu contribution for editor

2. **AudioPlayer Lacks Chat Interface**: Current AudioPlayer only shows text and audio player
   - No input field for follow-up questions
   - No message handling for chat interactions
   - No Claude API integration for regenerating explanations

3. **Not Context-Aware**: Explanations don't include specific code references
   - Need to pass selected code, file path, function name to API
   - Need to extract surrounding context for better explanations

4. **Poor Voice/Text Quality**: Voice Explainer Lambda may not be generating quality output
   - TTS settings may need adjustment
   - Text formatting may be missing structure (problem/solution/examples)

### Issue 4: AI Stuck Detection Not Working

1. **No Claude API Integration**: GuardianAPI doesn't have methods to call Claude API
   - Need to add Claude API client (Anthropic SDK)
   - Need to construct prompts with code context and user preferences
   - Need to handle API responses and errors

2. **Stuck Detection Not Triggering**: TimeTracker has thresholds but may not be calling stuck detection
   - The `stuckThreshold` is 5 minutes but requirement says 10 minutes
   - May not be checking stuck patterns frequently enough
   - May not be calling SignalUI to show stuck detection alerts

3. **No Customization Support**: Even if detection works, explanations aren't customized
   - No style preference (teacher mode, expert mode, simple language)
   - No language preference integration with Claude prompts

### Issue 5: Signal Detection Reliability

1. **Threshold Tuning**: Current thresholds may not match real-world usage patterns
   - `stuckThreshold: 5 minutes` may be too short (requirement says 10 minutes)
   - `idleThreshold: 5 minutes` may be appropriate but needs testing
   - `signalCooldown: 10 minutes` may prevent helpful repeated signals

2. **Pattern Detection Logic**: The logic for detecting stuck patterns may be incomplete
   - Repetitive edits threshold (50+ actions in 5 minutes) may not be checked
   - Debugging loops may not be properly detected
   - Long idle time may not trigger appropriate signals

3. **Signal Relevance**: Signals may not be contextually relevant
   - Need to analyze what the user is doing before suggesting help
   - Need to avoid generic suggestions

## Correctness Properties

Property 1: Fault Condition - Session Retrospective Display

_For any_ session end event where the session duration exceeds 10 minutes and retrospective data is available, the fixed SessionManager SHALL display a comprehensive webview panel showing session summary, time allocation breakdown, achievements, improvement areas, recommendations, habit patterns, and growth metrics with proper HTML formatting and error handling.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

Property 2: Fault Condition - Learn More YouTube Integration

_For any_ Learn More button click on a production risk alert, the fixed ProductionAlertUI SHALL construct a targeted YouTube search query using the format "{risk.category} {risk.type} tutorial fix best practices", encode the query properly, and open the YouTube search results in the user's default browser using vscode.env.openExternal().

**Validates: Requirements 2.6, 2.7, 2.8, 2.9, 2.10**

Property 3: Fault Condition - Comprehensive Voice/Text Explanation

_For any_ code selection where the user invokes "Explain Selected Code" command, the fixed extension SHALL display an enhanced AudioPlayer webview with context-aware text explanation (including code references, function names, file paths), high-quality voice explanation, format options (text-only, voice-only, both), and an interactive chat section for follow-up questions that regenerates explanations using Claude API.

**Validates: Requirements 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20**

Property 4: Fault Condition - AI Stuck Detection with Customization

_For any_ coding session where the user is stuck on the same code for more than 10 minutes (configurable threshold) with repetitive edits, the fixed TimeTracker SHALL detect this pattern and trigger SignalUI to offer AI-powered assistance using Claude API with customized explanations based on user's preferred style (teacher mode, expert mode, simple language) and language (English, Hindi, Tamil, Telugu).

**Validates: Requirements 2.21, 2.22, 2.23, 2.24, 2.25**

Property 5: Fault Condition - Reliable Signal Detection

_For any_ coding session where the user exhibits stuck patterns (repetitive edits, long idle time, debugging loops), the fixed signal detection system SHALL reliably detect these patterns using tuned thresholds (10 minutes for stuck, 5 minutes for idle, 50+ repetitive actions in 5 minutes) and provide relevant, actionable suggestions based on the detected pattern and current code context.

**Validates: Requirements 2.26, 2.27, 2.28**

Property 6: Preservation - Session Management and Extension Features

_For any_ user interaction that does NOT involve the 5 specific bug conditions (retrospective display, Learn More button, voice/text explanation, stuck detection, signal detection), the fixed extension SHALL produce exactly the same behavior as the original extension, preserving session start/pause/resume, production risk detection and display, extension activation, AudioPlayer controls, TimeTracker recording, and GuardianAPI communication.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15, 3.16, 3.17, 3.18, 3.19, 3.20**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

### Issue 1: Session Retrospective Display

**File**: `vscode-extension/src/services/SessionManager.ts`

**Function**: `showRetrospective`, `getRetrospectiveHtml`

**Specific Changes**:
1. **Add Null Checks**: Ensure retrospective data is valid before rendering
   - Check if retrospective object exists and has required fields
   - Provide default values for missing fields

2. **Fix HTML Generation**: Complete the `getRetrospectiveHtml` method with proper structure
   - Add CSS styles for retrospective display
   - Add JavaScript for interactive elements
   - Format metrics, achievements, and recommendations properly
   - Handle arrays and nested objects safely

3. **Add Fallback Retrospective**: If API call fails, generate local retrospective from session data
   - Calculate basic metrics from TimeTracker data
   - Show session duration, productive time, files changed
   - Provide generic recommendations

4. **Improve Error Handling**: Better error messages and recovery
   - Log detailed error information for debugging
   - Show user-friendly error message with option to retry
   - Save retrospective data even if display fails

5. **Add Show Last Retrospective Command**: Allow users to view retrospective later
   - Store last retrospective in extension context
   - Register command "codepartner.showLastRetrospective"
   - Display stored retrospective in webview

### Issue 2: Learn More YouTube Integration

**File**: `vscode-extension/src/ui/ProductionAlertUI.ts`

**Function**: `showLearningResources`

**Specific Changes**:
1. **Construct YouTube Search Query**: Build targeted search string
   - Format: `${risk.category} ${risk.type} tutorial fix best practices`
   - Example: "SQL Injection security tutorial fix best practices"

2. **Encode Query for URL**: Use `encodeURIComponent` to handle special characters
   - Encode the entire search query
   - Build YouTube search URL: `https://www.youtube.com/results?search_query=${encodedQuery}`

3. **Open External Browser**: Use VS Code API to open URL
   - Call `vscode.env.openExternal(vscode.Uri.parse(youtubeUrl))`
   - Handle errors if browser fails to open

4. **Add Alternative Google Search**: Provide option for documentation search
   - Format: `${risk.category} ${risk.description} best practices documentation fix`
   - Open Google search as alternative

5. **Show Confirmation Message**: Inform user that browser is opening
   - Display: "Opening YouTube tutorials for {risk.category}..."

### Issue 3: Comprehensive Voice/Text Explanation

**File**: `vscode-extension/src/extension.ts`

**Specific Changes**:
1. **Register "Explain Selected Code" Command**: Add new command to extension
   - Command ID: `codepartner.explainSelectedCode`
   - Get active editor and selected text
   - Extract code context (file path, function name, surrounding lines)
   - Call enhanced AudioPlayer with context

2. **Add Context Menu Contribution**: Update package.json
   - Add command to editor context menu
   - Show only when text is selected
   - Label: "CodePartner: Explain Selected Code"

**File**: `vscode-extension/src/ui/AudioPlayer.ts`

**Function**: `showExplanation`, `generateHTML`, `handleWebviewMessage`

**Specific Changes**:
1. **Enhance showExplanation Method**: Accept code context parameters
   - Add parameters: selectedCode, filePath, functionName, lineNumbers
   - Pass context to Voice Explainer Lambda for context-aware explanations

2. **Add Chat Section to HTML**: Include input field and send button
   - Add textarea for user queries
   - Add "Refine Explanation" button
   - Style chat section to match existing UI

3. **Add Format Options**: Radio buttons for text-only, voice-only, both
   - Default to "both"
   - Store user preference
   - Regenerate explanation when format changes

4. **Improve Text Formatting**: Structure text explanation properly
   - Sections: Problem Description, Why It's An Issue, Solution, Code Examples, Best Practices
   - Use headings, bullet points, code blocks
   - Make text scannable and educational

5. **Add Chat Message Handling**: Process user queries and regenerate explanations
   - Handle "refineExplanation" message type
   - Call Claude API with original context + user query
   - Update both text and voice explanations
   - Maintain conversation history

6. **Integrate Claude API**: Add method to call Claude for custom explanations
   - Use Anthropic SDK or direct API calls
   - Construct prompt with code context and user preferences
   - Handle streaming responses for better UX

**File**: `vscode-extension/src/services/GuardianAPI.ts`

**Specific Changes**:
1. **Add Claude API Integration**: New method `getClaudeExplanation`
   - Accept parameters: code, context, style, language, customInstructions
   - Construct prompt for Claude API
   - Make API call to Claude (via backend Lambda or direct)
   - Return formatted explanation

2. **Add Explanation Styles**: Support different explanation modes
   - Teacher Mode: Educational, beginner-friendly, with examples
   - Expert Mode: Technical, concise, assumes knowledge
   - Simple Language: ELI5 style, minimal jargon

### Issue 4: AI Stuck Detection with Claude

**File**: `vscode-extension/src/services/TimeTracker.ts`

**Specific Changes**:
1. **Update Stuck Threshold**: Change from 5 minutes to 10 minutes
   - Update `stuckThreshold: number = 10 * 60 * 1000;`
   - Make configurable via settings

2. **Add Stuck Pattern Detection**: Check for stuck conditions periodically
   - Monitor time on same file/function
   - Count repetitive edits (same lines edited multiple times)
   - Detect debugging loops (debug start/stop cycles)

3. **Trigger Stuck Detection Alert**: Call SignalUI when stuck detected
   - Create stuck detection signal with context
   - Include code context, file path, time stuck
   - Offer "Get AI Help" action

4. **Integrate with Claude API**: When user accepts help
   - Get selected code or current function
   - Call GuardianAPI.getClaudeExplanation with context
   - Show explanation in AudioPlayer with chat interface

**File**: `vscode-extension/src/ui/SignalUI.ts`

**Specific Changes**:
1. **Add Stuck Detection Signal Type**: Handle new signal type
   - Display: "You've been working on this code for {duration}. Need help?"
   - Actions: "Get AI Help", "I'm Fine", "Remind Later"

2. **Handle "Get AI Help" Action**: Trigger explanation flow
   - Get code context from TimeTracker
   - Call AudioPlayer with enhanced explanation
   - Include user's preferred style and language

### Issue 5: Signal Detection Reliability

**File**: `vscode-extension/src/services/TimeTracker.ts`

**Specific Changes**:
1. **Tune Detection Thresholds**: Adjust based on requirements
   - Stuck detection: 10 minutes (was 5)
   - Idle detection: 5 minutes (keep)
   - Repetitive actions: 50+ in 5 minutes (add check)
   - Signal cooldown: 10 minutes (keep)

2. **Improve Pattern Detection Logic**: Add missing checks
   - Track repetitive edits per file (edit same lines multiple times)
   - Track debugging cycles (start/stop debug sessions)
   - Track context switches (rapid file switching)

3. **Add Relevance Scoring**: Prioritize most relevant signals
   - Score signals based on user's current activity
   - Only show high-relevance signals
   - Avoid generic suggestions

4. **Add Configuration Options**: Let users customize thresholds
   - Add settings for stuck threshold, idle threshold, signal cooldown
   - Provide sensible defaults
   - Document settings in package.json

**File**: `vscode-extension/src/services/FileMonitor.ts`

**Specific Changes**:
1. **Track Repetitive Edit Patterns**: Count edits to same lines
   - Store edit history per file
   - Detect when same lines edited 5+ times in short period
   - Report to TimeTracker for signal detection

2. **Improve Idle Detection**: Better distinguish idle vs thinking time
   - Don't trigger idle signal if user is reading code (scrolling, navigating)
   - Only trigger if truly inactive (no mouse, keyboard, or navigation)

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bugs on unfixed code, then verify the fixes work correctly and preserve existing behavior.

### Exploratory Fault Condition Checking

**Goal**: Surface counterexamples that demonstrate the bugs BEFORE implementing the fixes. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: Write tests that simulate each bug condition and observe failures on the UNFIXED code to understand the root causes.

**Test Cases**:
1. **Session Retrospective Test**: End a session after 15 minutes of work, observe if retrospective displays (will fail on unfixed code - no webview or blank webview)
2. **Learn More Button Test**: Click "Learn More" on a production risk, observe if YouTube opens (will fail on unfixed code - shows placeholder message)
3. **Explain Selected Code Test**: Select code and look for "Explain Selected Code" command (will fail on unfixed code - command doesn't exist)
4. **Voice/Text Quality Test**: Request explanation and observe voice/text quality (will fail on unfixed code - poor quality, no chat section)
5. **Stuck Detection Test**: Work on same code for 12 minutes with repetitive edits, observe if AI help is offered (will fail on unfixed code - no detection or no Claude integration)
6. **Signal Detection Test**: Make 60 repetitive edits in 5 minutes, observe if signal triggers (may fail on unfixed code - threshold issues)

**Expected Counterexamples**:
- Retrospective webview not appearing or showing blank/error
- Learn More showing "coming soon" message instead of opening YouTube
- No "Explain Selected Code" option in context menu or command palette
- Poor voice quality ("babbling"), unclear text, no chat interface
- No stuck detection alert after 10+ minutes on same code
- Signals not triggering or triggering at wrong times

### Fix Checking

**Goal**: Verify that for all inputs where the bug conditions hold, the fixed functions produce the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition_Issue1(input) DO
  result := SessionManager.endSession_fixed(input)
  ASSERT retrospectiveWebviewDisplayed(result)
  ASSERT retrospectiveContainsMetrics(result)
END FOR

FOR ALL input WHERE isBugCondition_Issue2(input) DO
  result := ProductionAlertUI.showLearningResources_fixed(input)
  ASSERT youtubeSearchOpened(result)
  ASSERT searchQueryCorrect(result)
END FOR

FOR ALL input WHERE isBugCondition_Issue3(input) DO
  result := AudioPlayer.showExplanation_fixed(input)
  ASSERT contextAwareExplanation(result)
  ASSERT chatSectionPresent(result)
  ASSERT voiceQualityGood(result)
  ASSERT textFormattingGood(result)
END FOR

FOR ALL input WHERE isBugCondition_Issue4(input) DO
  result := TimeTracker.detectStuck_fixed(input)
  ASSERT stuckDetectionTriggered(result)
  ASSERT claudeAPIIntegrated(result)
  ASSERT explanationCustomized(result)
END FOR

FOR ALL input WHERE isBugCondition_Issue5(input) DO
  result := SignalDetector.detectPattern_fixed(input)
  ASSERT signalTriggeredCorrectly(result)
  ASSERT thresholdsTuned(result)
  ASSERT signalRelevant(result)
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug conditions do NOT hold, the fixed functions produce the same result as the original functions.

**Pseudocode:**
```
FOR ALL input WHERE NOT (isBugCondition_Issue1 OR ... OR isBugCondition_Issue5)(input) DO
  ASSERT originalExtension(input) = fixedExtension(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for non-bug features, then write property-based tests capturing that behavior.

**Test Cases**:
1. **Session Start Preservation**: Verify starting sessions continues to work (initialize tracking, update status bar)
2. **Risk Display Preservation**: Verify viewing risk details and ignoring risks continues to work
3. **Extension Activation Preservation**: Verify extension activates and registers commands correctly
4. **AudioPlayer Controls Preservation**: Verify language selection and playback controls continue working
5. **TimeTracker Recording Preservation**: Verify activity tracking continues for typing, debugging, file changes
6. **GuardianAPI Communication Preservation**: Verify backend API calls continue working with correct auth

### Unit Tests

- Test retrospective HTML generation with various data structures (complete, partial, empty)
- Test YouTube search query construction with different risk categories
- Test "Explain Selected Code" command with various code selections
- Test chat message handling and explanation regeneration
- Test Claude API integration with different prompts and responses
- Test stuck detection logic with various time and edit patterns
- Test signal detection thresholds with edge cases
- Test error handling for all API calls and webview operations

### Property-Based Tests

- Generate random session data and verify retrospective displays correctly
- Generate random risk categories and verify YouTube search URLs are valid
- Generate random code selections and verify explanations are context-aware
- Generate random stuck patterns and verify detection triggers appropriately
- Generate random activity patterns and verify signals are relevant

### Integration Tests

- Test full session flow: start → work → stuck detection → AI help → end → retrospective
- Test production risk flow: detect risk → view details → Learn More → YouTube opens
- Test explanation flow: select code → explain → chat refinement → regenerate
- Test signal flow: repetitive edits → signal triggers → user responds → appropriate action
- Test preservation: verify all existing features continue working after fixes
