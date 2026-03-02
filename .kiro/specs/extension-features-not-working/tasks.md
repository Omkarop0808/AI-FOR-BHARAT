# Implementation Plan

## Phase 1: Exploration Tests (BEFORE Fix)

- [x] 1. Write bug condition exploration tests for all 5 issues
  - **Property 1: Fault Condition** - Extension Features Not Working
  - **CRITICAL**: These tests MUST FAIL on unfixed code - failure confirms the bugs exist
  - **DO NOT attempt to fix the tests or the code when they fail**
  - **NOTE**: These tests encode the expected behavior - they will validate the fixes when they pass after implementation
  - **GOAL**: Surface counterexamples that demonstrate each bug exists
  - **Scoped PBT Approach**: For deterministic bugs, scope properties to concrete failing cases to ensure reproducibility
  
  - [x] 1.1 Test Issue 1: Session Retrospective Not Showing
    - Test that ending a session after 15+ minutes displays retrospective webview with metrics
    - Verify retrospective contains: session summary, time breakdown, achievements, recommendations
    - Run test on UNFIXED code
    - **EXPECTED OUTCOME**: Test FAILS (retrospective not displayed or blank)
    - Document counterexamples: webview not appearing, HTML generation errors, API failures
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  
  - [x] 1.2 Test Issue 2: Learn More Button Placeholder
    - Test that clicking "Learn More" on production risk opens YouTube search
    - Verify search query format: "{risk.category} {risk.type} tutorial fix best practices"
    - Run test on UNFIXED code
    - **EXPECTED OUTCOME**: Test FAILS (shows "coming soon" message instead of opening YouTube)
    - Document counterexamples: placeholder message shown, no browser opened
    - _Requirements: 2.6, 2.7, 2.8, 2.9, 2.10_
  
  - [x] 1.3 Test Issue 3: Voice/Text Explanation Not Comprehensive
    - Test that "Explain Selected Code" command exists and is accessible
    - Test that explanation includes: context-aware text, chat section, format options
    - Test voice quality and text formatting
    - Run test on UNFIXED code
    - **EXPECTED OUTCOME**: Test FAILS (command missing, no chat, poor quality)
    - Document counterexamples: command not found, no context menu, missing features
    - _Requirements: 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20_
  
  - [x] 1.4 Test Issue 4: AI Stuck Detection Not Working
    - Test that working on same code for 12+ minutes with repetitive edits triggers stuck detection
    - Test that Claude API is integrated for customized explanations
    - Test style customization (teacher mode, expert mode, simple language)
    - Run test on UNFIXED code
    - **EXPECTED OUTCOME**: Test FAILS (no detection or no Claude integration)
    - Document counterexamples: stuck detection not triggered, generic explanations
    - _Requirements: 2.21, 2.22, 2.23, 2.24, 2.25_
  
  - [x] 1.5 Test Issue 5: Signal Detection Reliability
    - Test that 60+ repetitive edits in 5 minutes triggers relevant signal
    - Test that thresholds are properly tuned (10 min stuck, 5 min idle)
    - Test signal relevance and timing
    - Run test on UNFIXED code
    - **EXPECTED OUTCOME**: Test FAILS (signals not triggering or triggering incorrectly)
    - Document counterexamples: missed detections, false positives, wrong thresholds
    - _Requirements: 2.26, 2.27, 2.28_
  
  - Mark task complete when all tests are written, run, and failures are documented

## Phase 2: Preservation Tests (BEFORE Fix)

- [x] 2. Write preservation property tests (BEFORE implementing fixes)
  - **Property 2: Preservation** - Existing Extension Features
  - **IMPORTANT**: Follow observation-first methodology
  - Observe behavior on UNFIXED code for non-buggy features
  - Write property-based tests capturing observed behavior patterns from Preservation Requirements
  - Property-based testing generates many test cases for stronger guarantees
  
  - [x] 2.1 Test Session Management Preservation
    - Observe: Session start/pause/resume functionality on unfixed code
    - Write property-based test: session lifecycle works correctly for all non-retrospective operations
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.1, 3.2, 3.3_
  
  - [x] 2.2 Test Production Risk Display Preservation
    - Observe: Risk detection and display (except Learn More) on unfixed code
    - Write property-based test: risk alerts show correctly, ignore functionality works
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.4, 3.5, 3.6_
  
  - [x] 2.3 Test Extension Activation Preservation
    - Observe: Extension activation and command registration on unfixed code
    - Write property-based test: extension activates, commands register, status bar updates
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.7, 3.8, 3.9_
  
  - [x] 2.4 Test AudioPlayer Controls Preservation
    - Observe: Language selection and playback controls on unfixed code
    - Write property-based test: existing AudioPlayer features work correctly
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.10, 3.11, 3.12_
  
  - [x] 2.5 Test TimeTracker Recording Preservation
    - Observe: Activity tracking (typing, debugging, file changes) on unfixed code
    - Write property-based test: all tracking continues to work correctly
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.13, 3.14, 3.15_
  
  - [x] 2.6 Test GuardianAPI Communication Preservation
    - Observe: Backend API calls and authentication on unfixed code
    - Write property-based test: API communication works correctly for existing features
    - Verify test PASSES on UNFIXED code
    - _Requirements: 3.16, 3.17, 3.18, 3.19, 3.20_
  
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: All preservation tests PASS (confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code

## Phase 3: Implementation

- [x] 3. Fix Issue 1: Session Retrospective Not Showing

  - [x] 3.1 Fix retrospective display in SessionManager.ts
    - Add null checks for retrospective data before rendering
    - Complete getRetrospectiveHtml method with proper HTML structure
    - Add CSS styles for retrospective display (metrics, achievements, recommendations)
    - Add JavaScript for interactive elements
    - Handle arrays and nested objects safely
    - _Bug_Condition: isBugCondition_Issue1(input) where sessionEnded=true AND sessionDuration>600000 AND retrospectiveNotDisplayed_
    - _Expected_Behavior: retrospectiveWebviewDisplayed AND retrospectiveContainsMetrics from design_
    - _Preservation: Session start/pause/resume functionality from Preservation Requirements_
    - _Requirements: 2.1, 2.2, 2.3_
  
  - [x] 3.2 Add fallback retrospective generation
    - If API call fails, generate local retrospective from session data
    - Calculate basic metrics from TimeTracker data (duration, productive time, files changed)
    - Provide generic recommendations
    - _Requirements: 2.4_
  
  - [x] 3.3 Improve error handling and recovery
    - Log detailed error information for debugging
    - Show user-friendly error message with retry option
    - Save retrospective data even if display fails
    - _Requirements: 2.5_
  
  - [x] 3.4 Add "Show Last Retrospective" command
    - Store last retrospective in extension context
    - Register command "codepartner.showLastRetrospective"
    - Display stored retrospective in webview
    - _Requirements: 2.5_
  
  - [x] 3.5 Verify Issue 1 exploration test now passes
    - **Property 1: Expected Behavior** - Session Retrospective Display
    - **IMPORTANT**: Re-run the SAME test from task 1.1 - do NOT write a new test
    - The test from task 1.1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run retrospective display test from step 1.1
    - **EXPECTED OUTCOME**: Test PASSES (confirms retrospective displays correctly)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 4. Fix Issue 2: Learn More Button Placeholder

  - [x] 4.1 Implement YouTube search in ProductionAlertUI.ts
    - Construct YouTube search query: "${risk.category} ${risk.type} tutorial fix best practices"
    - Encode query using encodeURIComponent
    - Build YouTube URL: "https://www.youtube.com/results?search_query=${encodedQuery}"
    - Use vscode.env.openExternal to open browser
    - Handle errors if browser fails to open
    - _Bug_Condition: isBugCondition_Issue2(input) where buttonClicked="Learn More" AND placeholderMessageShown=true_
    - _Expected_Behavior: youtubeSearchOpened AND searchQueryCorrect from design_
    - _Preservation: Risk display and ignore functionality from Preservation Requirements_
    - _Requirements: 2.6, 2.7, 2.8_
  
  - [x] 4.2 Add alternative Google search option
    - Format: "${risk.category} ${risk.description} best practices documentation fix"
    - Open Google search as alternative to YouTube
    - _Requirements: 2.9_
  
  - [x] 4.3 Add confirmation message
    - Display: "Opening YouTube tutorials for {risk.category}..."
    - _Requirements: 2.10_
  
  - [x] 4.4 Verify Issue 2 exploration test now passes
    - **Property 1: Expected Behavior** - Learn More YouTube Integration
    - **IMPORTANT**: Re-run the SAME test from task 1.2 - do NOT write a new test
    - Run Learn More button test from step 1.2
    - **EXPECTED OUTCOME**: Test PASSES (confirms YouTube opens with correct query)
    - _Requirements: 2.6, 2.7, 2.8, 2.9, 2.10_

- [x] 5. Fix Issue 3: Voice/Text Explanation Not Comprehensive

  - [x] 5.1 Register "Explain Selected Code" command in extension.ts
    - Command ID: "codepartner.explainSelectedCode"
    - Get active editor and selected text
    - Extract code context (file path, function name, surrounding lines)
    - Call enhanced AudioPlayer with context
    - _Bug_Condition: isBugCondition_Issue3(input) where codeSelected=true AND explainCommandNotAvailable_
    - _Expected_Behavior: contextAwareExplanation AND chatSectionPresent from design_
    - _Preservation: Extension activation and command registration from Preservation Requirements_
    - _Requirements: 2.11, 2.12_
  
  - [x] 5.2 Add context menu contribution in package.json
    - Add command to editor context menu
    - Show only when text is selected
    - Label: "CodePartner: Explain Selected Code"
    - _Requirements: 2.12_
  
  - [x] 5.3 Enhance AudioPlayer.showExplanation method
    - Accept code context parameters: selectedCode, filePath, functionName, lineNumbers
    - Pass context to Voice Explainer Lambda for context-aware explanations
    - _Requirements: 2.13, 2.14_
  
  - [x] 5.4 Add chat section to AudioPlayer HTML
    - Add textarea for user queries
    - Add "Refine Explanation" button
    - Style chat section to match existing UI
    - _Requirements: 2.15_
  
  - [x] 5.5 Add format options to AudioPlayer
    - Radio buttons for text-only, voice-only, both
    - Default to "both"
    - Store user preference
    - Regenerate explanation when format changes
    - _Requirements: 2.16_
  
  - [x] 5.6 Improve text formatting in AudioPlayer
    - Sections: Problem Description, Why It's An Issue, Solution, Code Examples, Best Practices
    - Use headings, bullet points, code blocks
    - Make text scannable and educational
    - _Requirements: 2.17_
  
  - [x] 5.7 Add chat message handling in AudioPlayer
    - Handle "refineExplanation" message type
    - Call Claude API with original context + user query
    - Update both text and voice explanations
    - Maintain conversation history
    - _Requirements: 2.18_
  
  - [x] 5.8 Integrate Claude API in GuardianAPI.ts
    - Add method getClaudeExplanation
    - Accept parameters: code, context, style, language, customInstructions
    - Construct prompt for Claude API
    - Make API call (via backend Lambda or direct)
    - Return formatted explanation
    - _Requirements: 2.19_
  
  - [x] 5.9 Add explanation style support
    - Teacher Mode: Educational, beginner-friendly, with examples
    - Expert Mode: Technical, concise, assumes knowledge
    - Simple Language: ELI5 style, minimal jargon
    - _Requirements: 2.20_
  
  - [x] 5.10 Verify Issue 3 exploration test now passes
    - **Property 1: Expected Behavior** - Comprehensive Voice/Text Explanation
    - **IMPORTANT**: Re-run the SAME test from task 1.3 - do NOT write a new test
    - Run explanation feature test from step 1.3
    - **EXPECTED OUTCOME**: Test PASSES (confirms comprehensive explanation with chat)
    - _Requirements: 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20_

- [x] 6. Fix Issue 4: AI Stuck Detection Not Working

  - [x] 6.1 Update stuck threshold in TimeTracker.ts
    - Change stuckThreshold from 5 minutes to 10 minutes
    - Make configurable via VS Code settings
    - _Bug_Condition: isBugCondition_Issue4(input) where timeOnSameCode>600000 AND stuckDetectionNotTriggered_
    - _Expected_Behavior: stuckDetectionTriggered AND claudeAPIIntegrated from design_
    - _Preservation: TimeTracker activity recording from Preservation Requirements_
    - _Requirements: 2.21_
  
  - [x] 6.2 Add stuck pattern detection logic
    - Monitor time on same file/function
    - Count repetitive edits (same lines edited multiple times)
    - Detect debugging loops (debug start/stop cycles)
    - _Requirements: 2.22_
  
  - [x] 6.3 Trigger stuck detection alert via SignalUI
    - Create stuck detection signal with context
    - Include code context, file path, time stuck
    - Offer "Get AI Help" action
    - _Requirements: 2.23_
  
  - [x] 6.4 Add stuck detection signal type in SignalUI.ts
    - Display: "You've been working on this code for {duration}. Need help?"
    - Actions: "Get AI Help", "I'm Fine", "Remind Later"
    - _Requirements: 2.23_
  
  - [x] 6.5 Handle "Get AI Help" action
    - Get code context from TimeTracker
    - Call AudioPlayer with enhanced explanation
    - Include user's preferred style and language
    - Use Claude API for customized explanations
    - _Requirements: 2.24, 2.25_
  
  - [x] 6.6 Verify Issue 4 exploration test now passes
    - **Property 1: Expected Behavior** - AI Stuck Detection with Customization
    - **IMPORTANT**: Re-run the SAME test from task 1.4 - do NOT write a new test
    - Run stuck detection test from step 1.4
    - **EXPECTED OUTCOME**: Test PASSES (confirms stuck detection with Claude integration)
    - _Requirements: 2.21, 2.22, 2.23, 2.24, 2.25_

- [x] 7. Fix Issue 5: Signal Detection Reliability

  - [x] 7.1 Tune detection thresholds in TimeTracker.ts
    - Stuck detection: 10 minutes (update from 5)
    - Idle detection: 5 minutes (keep)
    - Repetitive actions: 50+ in 5 minutes (add check)
    - Signal cooldown: 10 minutes (keep)
    - _Bug_Condition: isBugCondition_Issue5(input) where stuckPattern=true AND signalNotTriggered_
    - _Expected_Behavior: signalTriggeredCorrectly AND thresholdsTuned from design_
    - _Preservation: TimeTracker recording and GuardianAPI communication from Preservation Requirements_
    - _Requirements: 2.26_
  
  - [x] 7.2 Improve pattern detection logic
    - Track repetitive edits per file (edit same lines multiple times)
    - Track debugging cycles (start/stop debug sessions)
    - Track context switches (rapid file switching)
    - _Requirements: 2.27_
  
  - [x] 7.3 Add relevance scoring for signals
    - Score signals based on user's current activity
    - Only show high-relevance signals
    - Avoid generic suggestions
    - _Requirements: 2.28_
  
  - [x] 7.4 Add configuration options for thresholds
    - Add VS Code settings for stuck threshold, idle threshold, signal cooldown
    - Provide sensible defaults
    - Document settings in package.json
    - _Requirements: 2.26_
  
  - [x] 7.5 Track repetitive edit patterns in FileMonitor.ts
    - Store edit history per file
    - Detect when same lines edited 5+ times in short period
    - Report to TimeTracker for signal detection
    - _Requirements: 2.27_
  
  - [x] 7.6 Improve idle detection
    - Don't trigger idle signal if user is reading code (scrolling, navigating)
    - Only trigger if truly inactive (no mouse, keyboard, or navigation)
    - _Requirements: 2.28_
  
  - [x] 7.7 Verify Issue 5 exploration test now passes
    - **Property 1: Expected Behavior** - Reliable Signal Detection
    - **IMPORTANT**: Re-run the SAME test from task 1.5 - do NOT write a new test
    - Run signal detection test from step 1.5
    - **EXPECTED OUTCOME**: Test PASSES (confirms reliable signal detection)
    - _Requirements: 2.26, 2.27, 2.28_

## Phase 4: Final Validation

- [x] 8. Verify all preservation tests still pass
  - **Property 2: Preservation** - Existing Extension Features
  - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
  - Run all preservation property tests from step 2
  - **EXPECTED OUTCOME**: All tests PASS (confirms no regressions)
  - Confirm session management, risk display, extension activation, AudioPlayer controls, TimeTracker recording, and GuardianAPI communication all work correctly

- [x] 9. Checkpoint - Ensure all tests pass
  - Run all exploration tests (should now pass)
  - Run all preservation tests (should still pass)
  - Run unit tests for individual components
  - Run integration tests for full workflows
  - Ensure all tests pass, ask the user if questions arise
