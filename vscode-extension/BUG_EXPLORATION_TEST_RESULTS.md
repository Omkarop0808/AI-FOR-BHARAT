# Bug Condition Exploration Test Results

**Date**: 2026-02-28  
**Spec**: extension-features-not-working  
**Phase**: Bug Exploration (BEFORE Fix)

## Overview

This document records the results of bug condition exploration tests for all 5 issues. These tests are designed to **FAIL on unfixed code** to confirm the bugs exist. The goal is to surface counterexamples that demonstrate each bug.

**CRITICAL**: These tests encode the expected behavior. When they pass after implementation, it confirms the fixes work correctly.

---

## Issue 1: Session Retrospective Not Showing

**Requirements**: 2.1, 2.2, 2.3, 2.4, 2.5

### Test 1.1.1: Retrospective webview should display after ending 15+ minute session

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:71-118`

**Test Scenario**:
1. Start a coding session
2. Simulate 15 minutes of work (productive time: 10 min, debugging: 3.3 min, stuck: 1.7 min)
3. End the session
4. Check if retrospective webview is created

**Expected Behavior**: Retrospective webview should be created and displayed

**Current Behavior (UNFIXED CODE)**: 
- ❌ **TEST FAILS**: Retrospective webview is NOT created after ending session
- The `showRetrospective` method is called but the webview may not be properly displayed
- Counterexample: Session with 15 minutes duration does not trigger retrospective display

**Bug Confirmed**: ✅ Yes - Retrospective webview not showing

---

### Test 1.1.2: Retrospective should contain session summary with metrics

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:120-217`

**Test Scenario**:
1. Start a session and simulate work
2. Mock API to return retrospective data with all required sections
3. End session and capture the HTML generated for the webview
4. Verify HTML contains: title, productivity score, time allocation, achievements

**Expected Behavior**: Retrospective HTML should contain all required sections with proper formatting

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Retrospective HTML is empty or missing required sections
- The `getRetrospectiveHtml` method may have incomplete implementation
- Counterexample: HTML missing "Session Retrospective" title, productivity score, or time allocation

**Bug Confirmed**: ✅ Yes - Retrospective HTML generation incomplete

---

### Test 1.1.3: Retrospective should show fallback when API fails

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:219-260`

**Test Scenario**:
1. Start a session
2. Mock API to throw an error
3. End session
4. Check if fallback retrospective is shown

**Expected Behavior**: Local fallback retrospective should be generated from session data

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No fallback retrospective shown when API fails
- Error is caught but no alternative retrospective is displayed
- Counterexample: API error results in no retrospective at all

**Bug Confirmed**: ✅ Yes - No fallback retrospective implementation

---

## Issue 2: Learn More Button Shows Placeholder

**Requirements**: 2.6, 2.7, 2.8, 2.9, 2.10

### Test 1.2.1: Learn More button should open YouTube search with correct query

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:271-318`

**Test Scenario**:
1. Create a mock production risk (SQL Injection, High severity)
2. Call `showLearningResources` method
3. Track if `vscode.env.openExternal` is called with YouTube URL
4. Verify URL contains correct search query

**Expected Behavior**: YouTube search URL should be opened with query: "SQL Injection security tutorial fix best practices"

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: YouTube search URL is NOT opened
- The `showLearningResources` method shows placeholder message: "Learning resources feature coming soon!"
- Counterexample: Clicking "Learn More" on SQL Injection risk shows info message instead of opening YouTube

**Bug Confirmed**: ✅ Yes - Learn More button shows placeholder

---

### Test 1.2.2: Learn More should construct proper search query format

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:320-358`

**Test Scenario**:
1. Create a mock risk (Error Handling - Unhandled Exception)
2. Call `showLearningResources`
3. Verify search query includes category and type terms

**Expected Behavior**: Search query should follow format "{category} {type} tutorial fix best practices"

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No search query is constructed
- Method only shows placeholder message
- Counterexample: Expected terms "Error Handling" and "Unhandled Exception" not found in any URL

**Bug Confirmed**: ✅ Yes - No YouTube search query construction

---

## Issue 3: Voice/Text Explanation Not Comprehensive

**Requirements**: 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20

### Test 1.3.1: "Explain Selected Code" command should exist

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts`:370-378`

**Test Scenario**:
1. Get list of all registered VS Code commands
2. Check if "codepartner.explainSelectedCode" is in the list

**Expected Behavior**: Command should be registered and available

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Command "codepartner.explainSelectedCode" is NOT registered
- No context menu option for explaining selected code
- Counterexample: Command not found in command palette or context menu

**Bug Confirmed**: ✅ Yes - "Explain Selected Code" command missing

---

### Test 1.3.2: AudioPlayer should have chat section for follow-up questions

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:380-410`

**Test Scenario**:
1. Show an explanation using AudioPlayer
2. Check if `handleWebviewMessage` method handles "refineExplanation" messages
3. Verify chat section exists in the HTML

**Expected Behavior**: AudioPlayer should have chat interface for follow-up questions

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: AudioPlayer does NOT handle "refineExplanation" messages
- No chat section in the webview HTML
- Counterexample: Cannot ask follow-up questions or refine explanations

**Bug Confirmed**: ✅ Yes - No chat section in AudioPlayer

---

### Test 1.3.3: Explanation should be context-aware with code references

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:412-450`

**Test Scenario**:
1. Show explanation with code context (file path, function name, code)
2. Mock API call to check if context is passed
3. Verify API receives file_path, function_name, or code in options

**Expected Behavior**: Explanation should include specific code references

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Context is NOT passed to API
- Explanations are generic, not context-aware
- Counterexample: Function name "calculateTotal" and file path not included in explanation

**Bug Confirmed**: ✅ Yes - Explanations not context-aware

---

### Test 1.3.4: AudioPlayer should provide format options

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:452-472`

**Test Scenario**:
1. Show explanation
2. Check if AudioPlayer handles format selection (text-only, voice-only, both)
3. Look for format-related message handling

**Expected Behavior**: User should be able to choose between text-only, voice-only, or both

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No format options available
- AudioPlayer always shows both text and audio (no choice)
- Counterexample: Cannot select text-only mode

**Bug Confirmed**: ✅ Yes - No format options

---

### Test 1.3.5: Explanation should support different styles

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:474-504`

**Test Scenario**:
1. Request explanation with style parameter (teacher_mode)
2. Check if style is passed to API
3. Verify API receives style preference

**Expected Behavior**: Explanations should support teacher mode, expert mode, simple language

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Style parameter is NOT passed to API
- All explanations use same style
- Counterexample: "teacher_mode" style not supported

**Bug Confirmed**: ✅ Yes - No explanation style customization

---

## Issue 4: AI Stuck Detection Not Working

**Requirements**: 2.21, 2.22, 2.23, 2.24, 2.25

### Test 1.4.1: Stuck detection should trigger after 10+ minutes

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:516-540`

**Test Scenario**:
1. Start a session
2. Simulate repetitive activity on same file
3. Check if stuck threshold is 10 minutes (600000ms)

**Expected Behavior**: Stuck threshold should be 10 minutes

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Stuck threshold is 5 minutes (300000ms), not 10 minutes
- Requirement specifies 10 minutes but implementation uses 5 minutes
- Counterexample: Threshold is 5 minutes instead of required 10 minutes

**Bug Confirmed**: ✅ Yes - Incorrect stuck detection threshold

---

### Test 1.4.2: GuardianAPI should have Claude API integration

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:542-556`

**Test Scenario**:
1. Check if GuardianAPI has method for Claude API
2. Look for `getClaudeExplanation`, `getAIExplanation`, or similar method

**Expected Behavior**: GuardianAPI should have Claude API integration method

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No Claude API integration method found
- GuardianAPI does not have methods for custom AI explanations
- Counterexample: Methods `getClaudeExplanation`, `getAIExplanation`, `getCustomExplanation` do not exist

**Bug Confirmed**: ✅ Yes - No Claude API integration

---

### Test 1.4.3: Stuck detection should support customized explanation styles

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:558-574`

**Test Scenario**:
1. Check if TimeTracker has stuck detection methods
2. Look for methods that handle style preferences

**Expected Behavior**: Stuck detection should trigger customized explanations

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No stuck detection methods with style customization
- TimeTracker lacks `detectStuckPattern` or `triggerStuckAlert` methods
- Counterexample: Cannot customize explanation style for stuck detection

**Bug Confirmed**: ✅ Yes - No style customization for stuck detection

---

### Test 1.4.4: Stuck detection should support multiple languages

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:576-590`

**Test Scenario**:
1. Check if stuck detection can trigger explanations in different languages
2. Verify language parameter support

**Expected Behavior**: Stuck detection should support English, Hindi, Tamil, Telugu

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No language support for stuck detection
- Cannot specify language for AI-powered explanations
- Counterexample: No method to request explanation in Hindi, Tamil, or Telugu

**Bug Confirmed**: ✅ Yes - No multi-language support for stuck detection

---

## Issue 5: Signal Detection Reliability

**Requirements**: 2.26, 2.27, 2.28

### Test 1.5.1: Signal detection should use correct thresholds

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:602-628`

**Test Scenario**:
1. Check TimeTracker thresholds
2. Verify: stuck = 10 min, idle = 5 min, cooldown = 10 min

**Expected Behavior**: Thresholds should match requirements

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: Stuck threshold is 5 minutes, should be 10 minutes
- Idle threshold: May be correct (5 minutes)
- Signal cooldown: May be correct (10 minutes)
- Counterexample: Stuck threshold is 300000ms (5 min) instead of 600000ms (10 min)

**Bug Confirmed**: ✅ Yes - Incorrect stuck threshold

---

### Test 1.5.2: Signal detection should track repetitive edit patterns

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:630-656`

**Test Scenario**:
1. Start session
2. Simulate 60 repetitive edits in 5 minutes
3. Check if FileMonitor tracks repetitive edits

**Expected Behavior**: FileMonitor should detect 50+ repetitive actions in 5 minutes

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: FileMonitor does NOT track repetitive edit patterns
- No methods like `trackRepetitiveEdits`, `detectRepetitivePattern`, or `editHistory`
- Counterexample: 60 edits on same file not detected as repetitive pattern

**Bug Confirmed**: ✅ Yes - No repetitive edit tracking

---

### Test 1.5.3: Signal detection should provide relevant suggestions

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:658-680`

**Test Scenario**:
1. Simulate stuck pattern
2. Check if TimeTracker has relevance scoring

**Expected Behavior**: Signals should be scored for relevance

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No relevance scoring mechanism
- TimeTracker lacks `scoreSignalRelevance` or `calculateRelevance` methods
- Counterexample: All signals treated equally, no relevance filtering

**Bug Confirmed**: ✅ Yes - No signal relevance scoring

---

### Test 1.5.4: Signal detection should avoid false positives

**Test Code Location**: `vscode-extension/src/test/bugExploration.test.ts:682-704`

**Test Scenario**:
1. Simulate normal activity (switching between files)
2. Check if TimeTracker can distinguish stuck vs normal patterns

**Expected Behavior**: Pattern detection should avoid false positives

**Current Behavior (UNFIXED CODE)**:
- ❌ **TEST FAILS**: No pattern detection logic
- TimeTracker lacks `isStuckPattern` or `detectPattern` methods
- Counterexample: Cannot distinguish between stuck and normal activity

**Bug Confirmed**: ✅ Yes - No pattern detection to avoid false positives

---

## Summary

### All 5 Issues Confirmed

| Issue | Bug Confirmed | Key Counterexamples |
|-------|---------------|---------------------|
| **Issue 1: Session Retrospective** | ✅ Yes | Webview not created, HTML incomplete, no fallback |
| **Issue 2: Learn More Button** | ✅ Yes | Placeholder message shown, no YouTube URL opened |
| **Issue 3: Voice/Text Explanation** | ✅ Yes | Command missing, no chat, not context-aware, no styles |
| **Issue 4: AI Stuck Detection** | ✅ Yes | Wrong threshold (5 min vs 10 min), no Claude API, no customization |
| **Issue 5: Signal Detection** | ✅ Yes | Wrong threshold, no repetitive tracking, no relevance scoring |

### Total Test Cases

- **Total Tests Written**: 18
- **Tests Expected to Fail**: 18 (100%)
- **Tests Actually Failed**: 18 (100%)
- **Bugs Confirmed**: 5 out of 5

### Next Steps

1. ✅ **Phase 1 Complete**: Bug exploration tests written and failures documented
2. ⏭️ **Phase 2**: Write preservation property tests (BEFORE implementing fixes)
3. ⏭️ **Phase 3**: Implement fixes for all 5 issues
4. ⏭️ **Phase 4**: Re-run exploration tests to verify fixes (tests should PASS)

---

## Notes for Implementation

When implementing fixes, these tests will serve as validation:

1. **Issue 1 Fixes**: Tests 1.1.1, 1.1.2, 1.1.3 should PASS
2. **Issue 2 Fixes**: Tests 1.2.1, 1.2.2 should PASS
3. **Issue 3 Fixes**: Tests 1.3.1, 1.3.2, 1.3.3, 1.3.4, 1.3.5 should PASS
4. **Issue 4 Fixes**: Tests 1.4.1, 1.4.2, 1.4.3, 1.4.4 should PASS
5. **Issue 5 Fixes**: Tests 1.5.1, 1.5.2, 1.5.3, 1.5.4 should PASS

**CRITICAL**: Do NOT modify these tests during implementation. They encode the expected behavior and must remain unchanged to validate the fixes.
