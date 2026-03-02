# Implementation Plan

## Phase 1: Bug Condition Exploration Tests (BEFORE Fix)

- [x] 1. Write bug condition exploration tests for all 9 issues
  - **Property 1: Fault Condition** - Extension UI and Audio Bugs
  - **CRITICAL**: These tests MUST FAIL on unfixed code - failures confirm the bugs exist
  - **DO NOT attempt to fix the tests or the code when they fail**
  - **NOTE**: These tests encode the expected behavior - they will validate the fixes when they pass after implementation
  - **GOAL**: Surface counterexamples that demonstrate each bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope properties to concrete failing cases to ensure reproducibility
  - Test implementation details from Fault Condition in design:
    - Issue 1: Right-click on selected code should show "CodePartner: Explain Selected Code" in context menu
    - Issue 2: Audio playback should be clear and natural-sounding (not "babbling")
    - Issue 3: Language selection should speak in selected language from first word (not start in English)
    - Issue 4: AudioPlayer webview should show visible chat section with textarea and button
    - Issue 5: Single click on code line should NOT trigger explanation (only right-click should work)
    - Issue 6: TimeTracker signal detection should run every 5 minutes (300000ms), not 1 minute (60000ms)
    - Issue 7: SignalUI dashboard should show actionable fix suggestions and voice explanation button
    - Issue 8: Explanation text should not contain repeated phrases like "Hey! Let me explain this issue:"
    - Issue 9: Test audio player command should show realistic code example with bug/problem/solution/best practices
  - The test assertions should match the Expected Behavior Properties from design (Properties 1-9)
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests FAIL (this is correct - it proves the bugs exist)
  - Document counterexamples found to understand root causes
  - Mark task complete when tests are written, run, and failures are documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15, 1.16, 1.17, 1.18, 1.19, 1.20, 1.21, 1.22_

## Phase 2: Preservation Property Tests (BEFORE Fix)

- [x] 2. Write preservation property tests (BEFORE implementing fixes)
  - **Property 2: Preservation** - Core Functionality Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy inputs (scenarios not involving the 9 specific bugs)
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements:
    - AudioPlayer core functionality (text display, audio loading, playback controls, format selector, style selector)
    - Context menu and command palette commands registration
    - Session management (time tracking, file changes, pattern detection)
    - Production risk alerts (risk summary, severity counts, "Learn More" buttons)
    - Extension activation (service initialization, status bar updates, welcome message)
    - Feedback system (submission, confirmation messages)
    - All existing language support (English, Hindi, Tamil, Telugu)
    - Debouncing behavior (30 seconds for file analysis)
    - State monitoring (productive, debugging, stuck, idle)
  - Property-based testing generates many test cases for stronger guarantees
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15, 3.16, 3.17, 3.18, 3.19, 3.20_

## Phase 3: Implementation

- [x] 3. Fix Issue 1: Context Menu Missing "Explain Selected Code" Option

  - [x] 3.1 Verify and fix context menu configuration in package.json
    - Verify `contributes.menus.editor/context` has correct configuration for "CodePartner: Explain Selected Code"
    - Ensure menu item uses "editorHasSelection" context to only show when code is selected
    - Consider group placement (currently `navigation@1`, optionally move to `codepartner@1` for better grouping)
    - Reload VS Code extension to ensure configuration is registered
    - _Bug_Condition: isBugCondition({issueNumber: 1, context: userRightClicksOnSelectedCode})_
    - _Expected_Behavior: Context menu displays "CodePartner: Explain Selected Code" and clicking triggers AudioPlayer_
    - _Preservation: Command palette commands, session management, production alerts unchanged_
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 3.2 Verify exploration test for Issue 1 now passes
    - **Property 1: Expected Behavior** - Context Menu Shows "Explain Selected Code"
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run bug condition exploration test for Issue 1 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 4. Fix Issue 2: Audio Quality Poor and Unclear

  - [x] 4.1 Optimize AWS Polly TTS parameters in voice_explainer Lambda
    - Change Polly engine from 'standard' to 'neural' for better quality
    - Optimize voice selection:
      - English: Use 'Joanna' (neural, US) or 'Amy' (neural, UK)
      - Hindi: Use 'Aditi' (neural, Indian English with Hindi support)
      - Tamil: Use 'Aditi' with Tamil language code
      - Telugu: Use 'Aditi' with Telugu language code
    - Add SSML prosody tags: `<speak><prosody rate="medium" pitch="medium" volume="loud">...</prosody></speak>`
    - Use high quality format: Set OutputFormat to 'mp3' with high bitrate or 'ogg_vorbis'
    - Add speaking rate control based on language complexity
    - _Bug_Condition: isBugCondition({issueNumber: 2, context: audioPlaybackStarts})_
    - _Expected_Behavior: Audio is clear, natural-sounding, properly explains code issues_
    - _Preservation: AudioPlayer playback controls, format selector unchanged_
    - _Requirements: 2.4, 2.5, 2.6_

  - [x] 4.2 Verify exploration test for Issue 2 now passes
    - **Property 1: Expected Behavior** - Audio Quality is Clear and High Quality
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 2 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.4, 2.5, 2.6_

- [x] 5. Fix Issue 3: Language Selection Broken - Starts in English Before Switching

  - [x] 5.1 Implement proper language switching with regeneration in AudioPlayer.ts
    - In `changeLanguage(language: string)` method:
      - Stop current audio: Pause and reset audio player before language change
      - Show loading state: Display "Regenerating explanation in [language]..." message
      - Call backend API: Invoke `guardianAPI.getVoiceExplanation()` with new language parameter
      - Wait for response: Don't play audio until new language audio is ready
      - Update UI: Refresh webview with new explanation and audio URL
    - Ensure saved language preference is used from the start when AudioPlayer loads
    - _Bug_Condition: isBugCondition({issueNumber: 3, context: userChangesLanguage})_
    - _Expected_Behavior: Audio speaks in selected language from first word, no English before switching_
    - _Preservation: Language dropdown options, all 4 languages supported unchanged_
    - _Requirements: 2.7, 2.8, 2.9, 2.10_

  - [x] 5.2 Verify exploration test for Issue 3 now passes
    - **Property 1: Expected Behavior** - Language Selection Works From Start
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 3 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.7, 2.8, 2.9, 2.10_

- [x] 6. Fix Issue 4: Chat Feature Not Accessible

  - [x] 6.1 Make chat section visible in AudioPlayer.ts
    - In `generateHTML()` method:
      - Ensure `getChatSection()` is called and included in the HTML
      - Remove any CSS `display: none` on chat section in `getStyles()`
      - Verify z-index ensures chat section is not covered by other elements
    - Verify chat section includes textarea for input and "Refine Explanation" button
    - Ensure chat submission triggers backend API call to regenerate explanation
    - _Bug_Condition: isBugCondition({issueNumber: 4, context: audioPlayerWebviewLoads})_
    - _Expected_Behavior: Chat section visible with textarea and button, refinement works_
    - _Preservation: AudioPlayer text display, audio loading, format selector unchanged_
    - _Requirements: 2.11, 2.12, 2.13, 2.14_

  - [x] 6.2 Verify exploration test for Issue 4 now passes
    - **Property 1: Expected Behavior** - Chat Feature is Accessible
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 4 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.11, 2.12, 2.13, 2.14_

- [x] 7. Fix Issue 5: Inline Click Not Working (Should Only Work via Right-Click)

  - [x] 7.1 Verify no inline click handlers exist in extension.ts
    - Search for any `vscode.window.onDidChangeTextEditorSelection` or similar listeners that might trigger explanations
    - If any inline click handlers exist, remove them to ensure only right-click works
    - Add comment explaining that explanations are only triggered via context menu or command palette
    - Verify right-click context menu works correctly (depends on Issue 1 fix)
    - _Bug_Condition: isBugCondition({issueNumber: 5, context: userClicksOnCodeLine})_
    - _Expected_Behavior: Single click does NOT trigger explanation, only right-click works_
    - _Preservation: Command palette commands, context menu registration unchanged_
    - _Requirements: 2.15, 2.16, 2.17_

  - [x] 7.2 Verify exploration test for Issue 5 now passes
    - **Property 1: Expected Behavior** - Inline Click Does Not Work
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 5 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.15, 2.16, 2.17_

- [x] 8. Fix Issue 6: Signal Detection Timing Too Long

  - [x] 8.1 Change signal detection interval to 5 minutes in TimeTracker.ts
    - In `startSession()` and `resumeSession()` methods:
      - Change `setInterval(..., 60000)` to `setInterval(..., 300000)` for 5-minute intervals
      - Keep `stateCheckInterval` at 30000ms (30 seconds) as it monitors state transitions, not pattern detection
      - Add configuration support: Optionally read interval from `vscode.workspace.getConfiguration('codepartner').get('signalDetectionInterval', 300000)`
      - Update comments from "Check every minute" to "Check every 5 minutes"
    - _Bug_Condition: isBugCondition({issueNumber: 6, context: signalDetectionRuns})_
    - _Expected_Behavior: Signal detection runs every 5 minutes (300000ms)_
    - _Preservation: Session management, time tracking, pattern detection logic unchanged_
    - _Requirements: 2.18, 2.19, 2.20_

  - [x] 8.2 Verify exploration test for Issue 6 now passes
    - **Property 1: Expected Behavior** - Signal Detection Runs Every 5 Minutes
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 6 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.18, 2.19, 2.20_

- [x] 9. Fix Issue 7: Dashboard Pattern Detection Lacks Actionable Fixes

  - [x] 9.1 Enhance SignalUI with actionable fixes and voice explanations
    - In `showStuckDetectionSignal(signal, stuckPattern)` method:
      - Add actionable fixes section with step-by-step fix suggestions
      - Add voice explanation button that calls `audioPlayer.showExplanation()` with detailed fix guidance
      - Enhance pattern details: Show more context (file name, duration, specific actions)
      - Include code examples if applicable
    - In `getHelpHTML(signal)` method:
      - Add fixes section: After description, add `<div class="fixes-section">` with numbered fix suggestions
      - Add voice button: Include `<button onclick="playVoiceExplanation()">🔊 Hear Voice Explanation</button>`
      - Format fixes as list: Use `<ol>` for step-by-step fixes with clear action items
      - Add code examples: Include `<pre><code>` blocks showing example fixes
    - _Bug_Condition: isBugCondition({issueNumber: 7, context: dashboardShowsPatterns})_
    - _Expected_Behavior: Dashboard shows actionable fix suggestions and voice explanation option_
    - _Preservation: Pattern detection logic, signal thresholds unchanged_
    - _Requirements: 2.21, 2.22, 2.23, 2.24_

  - [x] 9.2 Verify exploration test for Issue 7 now passes
    - **Property 1: Expected Behavior** - Dashboard Shows Actionable Fixes with Voice
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 7 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.21, 2.22, 2.23, 2.24_

- [x] 10. Fix Issue 8: Repetitive Explanation Text

  - [x] 10.1 Remove duplicate text in AudioPlayer.ts and backend
    - In `formatTextExplanation(text: string)` method in AudioPlayer.ts:
      - Add logic to detect and remove repeated phrases like "Hey! Let me explain this issue:"
      - Check for repeated paragraphs or sections and remove duplicates
      - Trim whitespace and clean up extra line breaks
    - In backend (context_analyzer or voice_explainer Lambda):
      - Before returning explanation text, check if "Hey! Let me explain this issue:" appears multiple times
      - Use regex or string methods to remove repeated phrases
      - Add validation step to ensure explanation text is clean and non-repetitive
    - _Bug_Condition: isBugCondition({issueNumber: 8, context: explanationTextGenerated})_
    - _Expected_Behavior: Explanation text does not contain repeated phrases_
    - _Preservation: Explanation content quality, formatting unchanged_
    - _Requirements: 2.25, 2.26, 2.27_

  - [x] 10.2 Verify exploration test for Issue 8 now passes
    - **Property 1: Expected Behavior** - Explanation Text is Not Repetitive
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 8 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.25, 2.26, 2.27_

- [x] 11. Fix Issue 9: Audio Player Test Content Not Proper

  - [x] 11.1 Create realistic test content in extension.ts
    - In `testAudioPlayer()` function:
      - Replace generic test text with actual code containing a bug
      - Include problem description explaining what's wrong with the code
      - Include solution explanation showing how to fix the bug
      - Include best practices recommendations for avoiding similar issues
      - Use proper formatting with code blocks, headings, and structured content
    - Example test content structure:
      ```
      Let me explain this code issue:
      
      **Code with Bug:**
      ```javascript
      function divide(a, b) {
          return a / b;
      }
      ```
      
      **Problem:**
      This function doesn't check if the divisor (b) is zero...
      
      **Solution:**
      Add a zero check before division...
      
      **Best Practices:**
      - Always validate input parameters
      - Handle edge cases explicitly
      - Throw meaningful errors
      ```
    - _Bug_Condition: isBugCondition({issueNumber: 9, context: testAudioPlayerCommandRuns})_
    - _Expected_Behavior: Test shows realistic code example with bug/problem/solution/best practices_
    - _Preservation: Test command registration, AudioPlayer display unchanged_
    - _Requirements: 2.28, 2.29, 2.30_

  - [x] 11.2 Verify exploration test for Issue 9 now passes
    - **Property 1: Expected Behavior** - Audio Player Test Content is Proper
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - Run bug condition exploration test for Issue 9 from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.28, 2.29, 2.30_

- [x] 12. Verify all preservation tests still pass
  - **Property 2: Preservation** - Core Functionality Unchanged
  - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
  - Run preservation property tests from step 2
  - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
  - Confirm all tests still pass after all 9 fixes (no regressions)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15, 3.16, 3.17, 3.18, 3.19, 3.20_

## Phase 4: Final Validation

- [x] 13. Checkpoint - Ensure all tests pass
  - Verify all 9 bug condition exploration tests pass (Issues 1-9 fixed)
  - Verify all preservation tests pass (no regressions)
  - Test manually in VS Code:
    - Right-click on selected code shows context menu option
    - Audio quality is clear and natural-sounding
    - Language selection works from first word
    - Chat section is visible and functional
    - Inline click does not trigger explanation
    - Signal detection runs every 5 minutes
    - Dashboard shows actionable fixes with voice option
    - Explanation text is not repetitive
    - Test audio player shows realistic code example
  - Ask the user if questions arise or if any issues are found
