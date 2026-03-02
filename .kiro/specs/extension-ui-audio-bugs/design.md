# Extension UI and Audio Bugs Design

## Overview

This bugfix addresses 9 critical issues affecting the CodePartner VS Code extension's user experience, audio quality, multilingual support, and feature accessibility. The bugs span across context menu configuration, AWS Polly TTS settings, language switching logic, UI visibility, signal detection timing, dashboard actionability, content quality, and test scenarios.

The fix approach involves:
1. Adding missing context menu configuration in package.json
2. Optimizing AWS Polly TTS parameters for clarity
3. Implementing proper language switching with regeneration
4. Making chat section visible in AudioPlayer UI
5. Disabling inline click handlers (only right-click should work)
6. Adjusting signal detection interval from 60 seconds to 5 minutes
7. Enhancing dashboard with actionable fixes and voice explanations
8. Removing repetitive text patterns in explanations
9. Creating realistic test content with actual code examples

## Glossary

- **Bug_Condition (C)**: The set of conditions that trigger each of the 9 bugs
- **Property (P)**: The desired correct behavior for each bug condition
- **Preservation**: Existing functionality that must remain unchanged (session management, production alerts, feedback system)
- **AudioPlayer**: The webview component in `vscode-extension/src/ui/AudioPlayer.ts` that displays text and plays voice explanations
- **Context Menu**: VS Code's right-click menu, configured in `package.json` under `contributes.menus.editor/context`
- **Voice Explainer Lambda**: Backend function that generates TTS audio using AWS Polly
- **SignalUI**: Component in `vscode-extension/src/ui/SignalUI.ts` that displays pattern detection alerts
- **TimeTracker**: Service in `vscode-extension/src/services/TimeTracker.ts` that monitors coding patterns with periodic checks
- **TTS (Text-to-Speech)**: AWS Polly service that converts text to natural-sounding speech
- **Language Code**: Internal format (english, hindi, tamil, telugu) vs display format (English, हिंदी, தமிழ், తెలుగు)

## Bug Details

### Fault Condition

The bugs manifest across multiple components and scenarios:

**Issue 1 - Context Menu Missing:**
The bug occurs when a user right-clicks on selected code. The context menu configuration exists in package.json but may not be properly registered or visible.

**Issue 2 - Audio Quality Poor:**
The bug occurs when Voice Explainer Lambda generates audio. AWS Polly TTS parameters (engine, voice ID, speaking rate, pitch) are not optimized for clarity.

**Issue 3 - Language Selection Broken:**
The bug occurs when a user changes language in the AudioPlayer dropdown. The system plays cached English audio before regenerating in the selected language, or doesn't regenerate at all.

**Issue 4 - Chat Feature Not Accessible:**
The bug occurs when the AudioPlayer webview loads. The chat section HTML exists in `getChatSection()` but may be hidden by CSS or not included in the main HTML generation.

**Issue 5 - Inline Click Not Working:**
The bug occurs when a user clicks on a line of code. There may be event listeners attempting to trigger explanations on single clicks, which should not exist (only right-click should work).

**Issue 6 - Signal Detection Timing:**
The bug occurs in TimeTracker's `checkForTimeWaste()` method. The interval is set to 60000ms (1 minute) instead of 300000ms (5 minutes).

**Issue 7 - Dashboard Pattern Detection:**
The bug occurs when SignalUI displays detected patterns. The UI shows only text descriptions without actionable fix suggestions or voice explanation options.

**Issue 8 - Repetitive Explanation Text:**
The bug occurs when backend generates explanations or when AudioPlayer formats text. Phrases like "Hey! Let me explain this issue:" appear multiple times.

**Issue 9 - Audio Player Test Content:**
The bug occurs in `extension.ts` `testAudioPlayer()` function. The test content is generic text instead of realistic code explanation scenarios.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { issueNumber: 1-9, context: any }
  OUTPUT: boolean
  
  RETURN (
    (input.issueNumber == 1 AND userRightClicksOnSelectedCode(input.context))
    OR (input.issueNumber == 2 AND audioPlaybackStarts(input.context))
    OR (input.issueNumber == 3 AND userChangesLanguage(input.context))
    OR (input.issueNumber == 4 AND audioPlayerWebviewLoads(input.context))
    OR (input.issueNumber == 5 AND userClicksOnCodeLine(input.context))
    OR (input.issueNumber == 6 AND signalDetectionRuns(input.context))
    OR (input.issueNumber == 7 AND dashboardShowsPatterns(input.context))
    OR (input.issueNumber == 8 AND explanationTextGenerated(input.context))
    OR (input.issueNumber == 9 AND testAudioPlayerCommandRuns(input.context))
  )
END FUNCTION
```

### Examples

**Issue 1 - Context Menu Missing:**
- User selects code: `function calculateTotal(items) { return items.reduce((sum, item) => sum + item.price, 0); }`
- User right-clicks on selection
- Expected: Context menu shows "CodePartner: Explain Selected Code"
- Actual: Option is missing or not visible

**Issue 2 - Audio Quality Poor:**
- User triggers explanation for code with a bug
- Audio plays with poor quality, unclear pronunciation, sounds like "babbling"
- Expected: Clear, natural-sounding voice explanation
- Actual: Low-quality, unclear audio

**Issue 3 - Language Selection Broken:**
- User selects Hindi (हिंदी) from language dropdown
- Audio starts: "Hey! Let me explain..." (in English)
- Then switches to Hindi mid-sentence
- Expected: Audio speaks in Hindi from the very first word
- Actual: Starts in English, then switches

**Issue 4 - Chat Feature Not Accessible:**
- AudioPlayer webview opens with explanation
- User wants to ask follow-up question
- Expected: Chat section visible with textarea and "Refine Explanation" button
- Actual: Chat section is hidden or not displayed

**Issue 5 - Inline Click Not Working:**
- User single-clicks on a line of code
- Expected: Nothing happens (only right-click should trigger explanation)
- Actual: May attempt to trigger explanation or show error

**Issue 6 - Signal Detection Timing:**
- User is stuck on same code for 4 minutes
- Expected: Signal detection runs every 5 minutes, so no alert yet
- Actual: Detection runs every 1 minute, potentially showing premature alerts

**Issue 7 - Dashboard Pattern Detection:**
- Pattern detected: "Stuck on same file for 15 minutes"
- Dashboard shows: "You've been working on auth.ts for 15 minutes without progress"
- Expected: Actionable fixes like "1. Break down the problem 2. Add console.logs 3. Check documentation" + voice explanation button
- Actual: Only shows description text

**Issue 8 - Repetitive Explanation Text:**
- Explanation displays: "Hey! Let me explain this issue: Hey! Let me explain this issue: The function has a null pointer bug..."
- Expected: "Hey! Let me explain this issue: The function has a null pointer bug..."
- Actual: Repeated phrases reduce clarity

**Issue 9 - Audio Player Test Content:**
- User runs "CodePartner: Test Audio Player" command
- Shows: "This is a test of the audio player with text explanation..."
- Expected: Realistic code example like "function divide(a, b) { return a / b; } // Bug: No zero check"
- Actual: Generic test text

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- AudioPlayer core functionality (text display, audio loading, playback controls, format selector, style selector)
- Context menu and command palette commands registration
- Session management (time tracking, file changes, pattern detection)
- Production risk alerts (risk summary, severity counts, "Learn More" buttons)
- Extension activation (service initialization, status bar updates, welcome message)
- Feedback system (submission, confirmation messages)
- All existing language support (English, Hindi, Tamil, Telugu)
- Debouncing behavior (30 seconds for file analysis)
- State monitoring (productive, debugging, stuck, idle)

**Scope:**
All inputs that do NOT involve the 9 specific bug conditions should be completely unaffected by this fix. This includes:
- Command palette usage
- Session start/end/pause/resume
- Production risk checking
- Metrics display
- Retrospective generation
- File monitoring and analysis
- Feedback submission
- Status bar interactions

## Hypothesized Root Cause

Based on the bug descriptions and code analysis, the most likely issues are:

**Issue 1 - Context Menu Missing:**
1. **Configuration Present But Not Visible**: The `package.json` already has the context menu configuration under `contributes.menus.editor/context`, but it may not be properly displayed due to VS Code caching or extension reload issues
2. **Group Placement**: The menu item is in `navigation@1` group which might not be the most visible location
3. **Extension Not Reloaded**: After adding the configuration, the extension may not have been reloaded properly

**Issue 2 - Audio Quality Poor:**
1. **Default TTS Engine**: Voice Explainer Lambda may be using standard Polly engine instead of neural engine
2. **Suboptimal Voice Selection**: May be using voices not optimized for the target language
3. **Missing Prosody Tags**: SSML may lack proper prosody tags for speaking rate, pitch, and volume
4. **Audio Format**: May be using lower quality audio format (mp3 at low bitrate instead of high quality)

**Issue 3 - Language Selection Broken:**
1. **No Regeneration on Language Change**: The `changeLanguage()` method in AudioPlayer may update the dropdown but not call the backend to regenerate audio
2. **Cached Audio Playback**: System plays cached English audio while waiting for new language audio
3. **Missing Language Parameter**: Backend API call may not include the new language parameter
4. **Race Condition**: Audio starts playing before language change completes

**Issue 4 - Chat Feature Not Accessible:**
1. **CSS Display None**: The chat section HTML is generated but hidden with `display: none` in styles
2. **Conditional Rendering**: The `getChatSection()` method may not be called in `generateHTML()`
3. **Z-Index Issue**: Chat section may be rendered but covered by other UI elements

**Issue 5 - Inline Click Not Working:**
1. **No Inline Click Handler**: There likely is NO inline click handler (which is correct), but the bug report suggests users expect it to work
2. **Confusion About Activation**: Users may not know that only right-click works
3. **Event Listener Misconfiguration**: There may be an event listener that's attempting to handle clicks but failing

**Issue 6 - Signal Detection Timing:**
1. **Incorrect Interval Value**: TimeTracker.ts line 185 shows `setInterval(..., 60000)` which is 1 minute instead of 5 minutes (300000ms)
2. **Configuration Not Used**: The `signalThreshold` configuration exists but may not be used for the detection interval
3. **Confusion Between Threshold and Interval**: The threshold (15 minutes) is different from the detection interval (how often to check)

**Issue 7 - Dashboard Pattern Detection:**
1. **Limited SignalUI Display**: The `showStuckDetectionSignal()` method shows pattern description but lacks actionable fix suggestions
2. **No Voice Explanation Integration**: The dashboard doesn't integrate with AudioPlayer for voice explanations
3. **Missing Fix Suggestions**: Backend response may not include actionable fixes, or frontend doesn't display them

**Issue 8 - Repetitive Explanation Text:**
1. **Backend Duplication**: Voice Explainer Lambda or Context Analyzer may be adding "Hey! Let me explain this issue:" prefix multiple times
2. **Frontend Formatting**: The `formatTextExplanation()` method may be adding the prefix again
3. **Template Concatenation**: Multiple templates or prompts may be concatenated without deduplication

**Issue 9 - Audio Player Test Content:**
1. **Generic Test String**: The `testAudioPlayer()` function in extension.ts uses a simple test string instead of realistic code example
2. **No Code Context**: Test doesn't demonstrate actual code explanation scenario with problem/solution/best practices
3. **Missing Realism**: Test content doesn't help users understand what real explanations will look like

## Correctness Properties

Property 1: Fault Condition - Context Menu Shows "Explain Selected Code"

_For any_ user interaction where code is selected in the editor and the user right-clicks, the fixed extension SHALL display "CodePartner: Explain Selected Code" in the context menu, and clicking it SHALL trigger the explanation with AudioPlayer.

**Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Fault Condition - Audio Quality is Clear and High Quality

_For any_ voice explanation generated by the Voice Explainer Lambda, the fixed system SHALL produce clear, natural-sounding audio using AWS Polly neural engine with optimized voice settings (appropriate voice ID, speaking rate, pitch, and SSML prosody tags).

**Validates: Requirements 2.4, 2.5, 2.6**

Property 3: Fault Condition - Language Selection Works From Start

_For any_ language change in the AudioPlayer dropdown, the fixed system SHALL regenerate the explanation in the selected language before playing audio, ensuring the audio speaks in the selected language from the very first word without starting in English.

**Validates: Requirements 2.7, 2.8, 2.9, 2.10**

Property 4: Fault Condition - Chat Feature is Accessible

_For any_ AudioPlayer webview display, the fixed system SHALL show a visible and accessible chat section with textarea input and "Refine Explanation" button, allowing users to submit refinement queries that regenerate both text and voice explanations.

**Validates: Requirements 2.11, 2.12, 2.13, 2.14**

Property 5: Fault Condition - Inline Click Does Not Work

_For any_ single click on a line of code, the fixed system SHALL NOT trigger an explanation, ensuring that explanations are only triggered through right-click context menu or command palette.

**Validates: Requirements 2.15, 2.16, 2.17**

Property 6: Fault Condition - Signal Detection Runs Every 5 Minutes

_For any_ active coding session, the fixed TimeTracker SHALL run signal detection every 5 minutes (300000ms) to detect patterns, ensuring users see AI suggestions within appropriate intervals without premature alerts.

**Validates: Requirements 2.18, 2.19, 2.20**

Property 7: Fault Condition - Dashboard Shows Actionable Fixes with Voice

_For any_ detected pattern displayed in the dashboard, the fixed SignalUI SHALL show both explanation text AND actionable fix suggestions (step-by-step) with a voice explanation option that opens AudioPlayer with detailed guidance including pattern description, problem analysis, fix suggestions, and code examples.

**Validates: Requirements 2.21, 2.22, 2.23, 2.24**

Property 8: Fault Condition - Explanation Text is Not Repetitive

_For any_ explanation text generated by the backend or formatted by the frontend, the fixed system SHALL ensure unique, non-repetitive content without repeated phrases like "Hey! Let me explain this issue:", removing any duplicate sections.

**Validates: Requirements 2.25, 2.26, 2.27**

Property 9: Fault Condition - Audio Player Test Content is Proper

_For any_ execution of the "CodePartner: Test Audio Player" command, the fixed system SHALL display realistic code explanation content demonstrating actual scenarios with a code snippet containing a bug, problem description, solution explanation, and best practices.

**Validates: Requirements 2.28, 2.29, 2.30**

Property 10: Preservation - Core Functionality Unchanged

_For any_ input that does NOT involve the 9 specific bug conditions (context menu, audio quality, language switching, chat visibility, inline clicks, signal timing, dashboard fixes, repetitive text, test content), the fixed system SHALL produce exactly the same behavior as the original system, preserving all existing functionality for session management, production alerts, feedback, command palette, metrics, retrospectives, and file monitoring.

**Validates: Requirements 3.1-3.20**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct:

**File 1**: `vscode-extension/package.json`

**Changes**:
1. **Verify Context Menu Configuration**: Ensure `contributes.menus.editor/context` has the correct configuration (already present, may need VS Code reload)
2. **Consider Group Placement**: Optionally move from `navigation@1` to `codepartner@1` for better grouping

**File 2**: `backend/functions/voice_explainer/handler.py`

**Changes**:
1. **Use Neural Engine**: Change Polly engine from 'standard' to 'neural' for better quality
2. **Optimize Voice Selection**: 
   - English: Use 'Joanna' (neural, US) or 'Amy' (neural, UK)
   - Hindi: Use 'Aditi' (neural, Indian English with Hindi support)
   - Tamil: Use 'Aditi' with Tamil language code
   - Telugu: Use 'Aditi' with Telugu language code
3. **Add SSML Prosody Tags**: Wrap text in `<speak><prosody rate="medium" pitch="medium" volume="loud">...</prosody></speak>`
4. **Use High Quality Format**: Set OutputFormat to 'mp3' with high bitrate or 'ogg_vorbis'
5. **Add Speaking Rate Control**: Adjust rate based on language complexity

**File 3**: `vscode-extension/src/ui/AudioPlayer.ts`

**Function**: `changeLanguage(language: string)`

**Specific Changes**:
1. **Stop Current Audio**: Pause and reset audio player before language change
2. **Show Loading State**: Display "Regenerating explanation in [language]..." message
3. **Call Backend API**: Invoke `guardianAPI.getVoiceExplanation()` with new language parameter
4. **Wait for Response**: Don't play audio until new language audio is ready
5. **Update UI**: Refresh webview with new explanation and audio URL

**Function**: `generateHTML()`

**Specific Changes**:
1. **Include Chat Section**: Ensure `getChatSection()` is called and included in the HTML
2. **Remove CSS Display None**: Check `getStyles()` and remove any `display: none` on chat section
3. **Verify Z-Index**: Ensure chat section is not covered by other elements

**Function**: `formatTextExplanation(text: string)`

**Specific Changes**:
1. **Remove Duplicate Prefixes**: Add logic to detect and remove repeated phrases like "Hey! Let me explain this issue:"
2. **Deduplicate Sections**: Check for repeated paragraphs or sections and remove duplicates
3. **Trim Whitespace**: Clean up extra whitespace and line breaks

**File 4**: `vscode-extension/src/extension.ts`

**Function**: `testAudioPlayer()`

**Specific Changes**:
1. **Create Realistic Code Example**: Replace generic test text with actual code containing a bug
2. **Include Problem Description**: Add clear description of what's wrong with the code
3. **Include Solution**: Explain how to fix the bug
4. **Include Best Practices**: Add recommendations for avoiding similar issues
5. **Use Proper Formatting**: Include code blocks, headings, and structured content

**Example Test Content**:
```typescript
const testExplanation = `Let me explain this code issue:

**Code with Bug:**
\`\`\`javascript
function divide(a, b) {
    return a / b;
}
\`\`\`

**Problem:**
This function doesn't check if the divisor (b) is zero, which will cause it to return Infinity or NaN, potentially crashing your application.

**Solution:**
Add a zero check before division:
\`\`\`javascript
function divide(a, b) {
    if (b === 0) {
        throw new Error('Division by zero');
    }
    return a / b;
}
\`\`\`

**Best Practices:**
- Always validate input parameters
- Handle edge cases explicitly
- Throw meaningful errors
- Add JSDoc comments for function documentation`;
```

**File 5**: `vscode-extension/src/services/TimeTracker.ts`

**Function**: `startSession()` and `resumeSession()`

**Specific Changes**:
1. **Change Detection Interval**: Update `setInterval(..., 60000)` to `setInterval(..., 300000)` for 5-minute intervals
2. **Keep State Check Interval**: Leave `stateCheckInterval` at 30000ms (30 seconds) as it monitors state transitions, not pattern detection
3. **Add Configuration Support**: Optionally read interval from configuration: `vscode.workspace.getConfiguration('codepartner').get('signalDetectionInterval', 300000)`
4. **Update Comments**: Change comment from "Check every minute" to "Check every 5 minutes"

**File 6**: `vscode-extension/src/ui/SignalUI.ts`

**Function**: `showStuckDetectionSignal(signal, stuckPattern)`

**Specific Changes**:
1. **Add Actionable Fixes Section**: Include a new section in the HTML with step-by-step fix suggestions
2. **Add Voice Explanation Button**: Add button that calls `audioPlayer.showExplanation()` with detailed fix guidance
3. **Enhance Pattern Details**: Show more context about the pattern (file name, duration, specific actions)
4. **Include Code Examples**: If applicable, show code snippets related to the pattern

**Function**: `getHelpHTML(signal)`

**Specific Changes**:
1. **Add Fixes Section**: After the description, add `<div class="fixes-section">` with numbered fix suggestions
2. **Add Voice Button**: Include `<button onclick="playVoiceExplanation()">🔊 Hear Voice Explanation</button>`
3. **Format Fixes as List**: Use `<ol>` for step-by-step fixes with clear action items
4. **Add Code Examples**: Include `<pre><code>` blocks showing example fixes

**File 7**: `backend/functions/context_analyzer/handler.py` or `backend/functions/voice_explainer/handler.py`

**Changes**:
1. **Check for Duplicate Prefixes**: Before returning explanation text, check if "Hey! Let me explain this issue:" appears multiple times
2. **Remove Duplicates**: Use regex or string methods to remove repeated phrases
3. **Validate Output**: Add validation step to ensure explanation text is clean and non-repetitive

**File 8**: `vscode-extension/src/extension.ts` (for inline click)

**Verification**:
1. **Check for Click Listeners**: Search for any `vscode.window.onDidChangeTextEditorSelection` or similar listeners that might trigger explanations
2. **Remove Inline Handlers**: If any exist, remove them to ensure only right-click works
3. **Document Behavior**: Add comment explaining that explanations are only triggered via context menu or command palette

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate each bug on unfixed code, then verify all 9 fixes work correctly and preserve existing behavior.

### Exploratory Fault Condition Checking

**Goal**: Surface counterexamples that demonstrate all 9 bugs BEFORE implementing fixes. Confirm or refute the root cause analysis for each issue.

**Test Plan**: Write tests that simulate each bug condition and assert the expected correct behavior. Run these tests on the UNFIXED code to observe failures and understand root causes.

**Test Cases**:

1. **Context Menu Test**: 
   - Open VS Code with extension
   - Select code in editor
   - Right-click on selection
   - Assert: Context menu shows "CodePartner: Explain Selected Code"
   - (Will fail on unfixed code if menu item is missing)

2. **Audio Quality Test**:
   - Trigger voice explanation
   - Play audio and listen for clarity
   - Assert: Audio is clear, natural-sounding, not "babbling"
   - (Will fail on unfixed code with poor TTS settings)

3. **Language Selection Test**:
   - Open AudioPlayer with explanation
   - Change language to Hindi
   - Assert: Audio speaks in Hindi from first word, not English
   - (Will fail on unfixed code that plays cached English audio)

4. **Chat Feature Test**:
   - Open AudioPlayer webview
   - Assert: Chat section is visible with textarea and button
   - Type query and click "Refine Explanation"
   - Assert: Explanation regenerates
   - (Will fail on unfixed code if chat is hidden)

5. **Inline Click Test**:
   - Single-click on a line of code
   - Assert: No explanation is triggered
   - Right-click on selected code
   - Assert: Context menu shows explanation option
   - (May fail if inline click handler exists)

6. **Signal Detection Timing Test**:
   - Start session
   - Monitor TimeTracker's checkInterval
   - Assert: Interval is 300000ms (5 minutes)
   - (Will fail on unfixed code with 60000ms interval)

7. **Dashboard Pattern Test**:
   - Trigger stuck pattern detection
   - View SignalUI dashboard
   - Assert: Shows actionable fix suggestions and voice button
   - (Will fail on unfixed code with only description text)

8. **Repetitive Text Test**:
   - Generate explanation
   - Assert: Text does not contain repeated "Hey! Let me explain this issue:"
   - (Will fail on unfixed code with duplicate phrases)

9. **Test Content Test**:
   - Run "CodePartner: Test Audio Player" command
   - Assert: Shows realistic code example with bug, problem, solution, best practices
   - (Will fail on unfixed code with generic test text)

**Expected Counterexamples**:
- Context menu item not visible or not registered
- Audio quality is poor, unclear, sounds like babbling
- Language selection starts in English before switching
- Chat section is hidden or not displayed
- Inline click may trigger explanation (or users expect it to)
- Signal detection runs every 1 minute instead of 5 minutes
- Dashboard shows only description without actionable fixes
- Explanation text contains repeated phrases
- Test content is generic instead of realistic code example

### Fix Checking

**Goal**: Verify that for all inputs where each bug condition holds, the fixed system produces the expected behavior.

**Pseudocode:**
```
FOR EACH issue IN [1..9] DO
  FOR ALL input WHERE isBugCondition({issueNumber: issue, context: input}) DO
    result := fixedSystem(input)
    ASSERT expectedBehavior(result, issue)
  END FOR
END FOR
```

**Specific Checks**:
1. Context menu shows "Explain Selected Code" when code is selected
2. Audio quality is clear and natural-sounding
3. Language selection works from the first word
4. Chat section is visible and functional
5. Inline click does not trigger explanation
6. Signal detection runs every 5 minutes
7. Dashboard shows actionable fixes with voice option
8. Explanation text is not repetitive
9. Test content is realistic with code examples

### Preservation Checking

**Goal**: Verify that for all inputs where the bug conditions do NOT hold, the fixed system produces the same result as the original system.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalSystem(input) = fixedSystem(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for non-bug scenarios, then write property-based tests capturing that behavior.

**Test Cases**:

1. **Session Management Preservation**:
   - Observe: Start/end/pause/resume session works correctly on unfixed code
   - Test: Verify these operations continue working after fixes
   - Assert: Session duration, state tracking, retrospective generation unchanged

2. **Production Alerts Preservation**:
   - Observe: Production risk checking works correctly on unfixed code
   - Test: Verify risk detection and alerts continue working after fixes
   - Assert: Risk summary, severity counts, "Learn More" buttons unchanged

3. **Command Palette Preservation**:
   - Observe: All commands appear in command palette on unfixed code
   - Test: Verify all commands still appear after fixes
   - Assert: Command registration and execution unchanged

4. **Feedback System Preservation**:
   - Observe: Feedback submission works correctly on unfixed code
   - Test: Verify feedback submission continues working after fixes
   - Assert: API calls, confirmation messages unchanged

5. **File Monitoring Preservation**:
   - Observe: File changes trigger analysis with 30-second debounce on unfixed code
   - Test: Verify file monitoring continues working after fixes
   - Assert: Debouncing, analysis triggers unchanged

6. **Metrics Display Preservation**:
   - Observe: Metrics panel shows correct data on unfixed code
   - Test: Verify metrics display continues working after fixes
   - Assert: Productivity calculations, time allocation unchanged

7. **Status Bar Preservation**:
   - Observe: Status bar updates every second on unfixed code
   - Test: Verify status bar continues updating after fixes
   - Assert: Duration display, state icons unchanged

8. **AudioPlayer Format/Style Preservation**:
   - Observe: Format selector (Text & Voice, Text Only, Voice Only) works on unfixed code
   - Test: Verify format selection continues working after fixes
   - Assert: Format switching, content display unchanged

9. **Language Support Preservation**:
   - Observe: All 4 languages (English, Hindi, Tamil, Telugu) are supported on unfixed code
   - Test: Verify all languages continue working after fixes (with improved switching)
   - Assert: Language options, dropdown display unchanged

10. **Extension Activation Preservation**:
    - Observe: Extension activates correctly, shows welcome message on unfixed code
    - Test: Verify activation continues working after fixes
    - Assert: Service initialization order, welcome message unchanged

### Unit Tests

- Test context menu registration and visibility with selected code
- Test AWS Polly TTS parameters (engine, voice ID, SSML tags)
- Test language change triggers backend regeneration
- Test chat section HTML generation and CSS visibility
- Test no inline click handlers exist
- Test TimeTracker interval is 300000ms (5 minutes)
- Test SignalUI includes actionable fixes and voice button
- Test explanation text deduplication logic
- Test audio player test content includes realistic code example
- Test edge cases: empty selection, invalid language, missing audio URL

### Property-Based Tests

- Generate random code selections and verify context menu appears
- Generate random language selections and verify audio speaks in selected language from start
- Generate random pattern detections and verify dashboard shows actionable fixes
- Generate random explanation texts and verify no repetitive phrases
- Generate random session durations and verify signal detection runs at 5-minute intervals
- Test preservation: Generate random non-bug inputs and verify behavior unchanged

### Integration Tests

- Test full flow: Select code → Right-click → Explain → Change language → Hear audio in new language
- Test full flow: Start session → Code for 5 minutes → See signal detection → View dashboard with fixes → Hear voice explanation
- Test full flow: Open AudioPlayer → Type chat query → Refine explanation → See updated text and audio
- Test full flow: Run test command → See realistic code example → Play audio → Verify quality
- Test preservation: Run all existing integration tests and verify they still pass
