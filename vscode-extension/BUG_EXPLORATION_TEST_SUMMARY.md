# Bug Exploration Test Summary

## Overview
This document summarizes the bug condition exploration tests written for the 5 critical extension feature failures. These tests are designed to **FAIL on unfixed code** to confirm the bugs exist, then **PASS after fixes** are implemented.

## Test File Location
`vscode-extension/src/test/bugExploration.test.ts`

## Issue 1: Session Retrospective Not Showing

### Test 1.1.1: Retrospective webview should display after ending 15+ minute session
**Purpose**: Verify that ending a session after 15+ minutes triggers retrospective webview creation

**Test Approach**:
- Start a session
- Mock session data with 15 minutes duration (900000ms)
- Mock `vscode.window.createWebviewPanel` to track if webview is created
- End the session
- Assert that webview with type 'sessionRetrospective' was created

**Expected Outcome on UNFIXED code**: FAIL - Webview not created
**Validates Requirements**: 2.1, 2.2

### Test 1.1.2: Retrospective should contain session summary with metrics
**Purpose**: Verify retrospective HTML contains required sections (summary, metrics, time allocation)

**Test Approach**:
- Start session and mock retrospective API response with complete data structure
- Mock webview panel creation and capture HTML content
- End session
- Assert HTML contains: "Session Retrospective", "productivity_score", "Time Allocation"

**Expected Outcome on UNFIXED code**: FAIL - HTML missing or incomplete
**Validates Requirements**: 2.2, 2.3

### Test 1.1.3: Retrospective should show fallback when API fails
**Purpose**: Verify fallback retrospective is shown when API call fails

**Test Approach**:
- Start session with valid session data
- Mock API to throw error
- Track webview creation
- End session
- Assert webview is still created (fallback retrospective)

**Expected Outcome on UNFIXED code**: FAIL - No fallback shown
**Validates Requirements**: 2.4

---

## Issue 2: Learn More Button Shows Placeholder

### Test 1.2.1: Learn More button should open YouTube search with correct query
**Purpose**: Verify clicking Learn More opens YouTube with proper search query

**Test Approach**:
- Create mock risk with category "Security Vulnerability" and type "SQL Injection"
- Mock `vscode.env.openExternal` to capture URL
- Call `showLearningResources` method
- Assert URL contains "youtube.com/results?search_query="
- Assert URL includes "SQL" and "Injection"

**Expected Outcome on UNFIXED code**: FAIL - YouTube not opened, placeholder message shown
**Validates Requirements**: 2.6, 2.7, 2.8

### Test 1.2.2: Learn More should construct proper search query format
**Purpose**: Verify search query follows format "{category} {type} tutorial fix best practices"

**Test Approach**:
- Create mock risk with category "Error Handling" and type "Unhandled Exception"
- Mock external URL opening
- Call showLearningResources
- Assert URL contains all expected terms: "Error", "Handling", "Unhandled", "Exception"

**Expected Outcome on UNFIXED code**: FAIL - Query format incorrect or not opened
**Validates Requirements**: 2.7, 2.9

---

## Issue 3: Voice/Text Explanation Not Comprehensive

### Test 1.3.1: "Explain Selected Code" command should exist
**Purpose**: Verify command is registered in VS Code

**Test Approach**:
- Get all registered commands
- Assert "codepartner.explainSelectedCode" is in the list

**Expected Outcome on UNFIXED code**: FAIL - Command not registered
**Validates Requirements**: 2.11

### Test 1.3.2: AudioPlayer should have chat section for follow-up questions
**Purpose**: Verify AudioPlayer handles chat/refinement messages

**Test Approach**:
- Show explanation via AudioPlayer
- Check if `handleWebviewMessage` method exists
- Check if method handles "refineExplanation" message type

**Expected Outcome on UNFIXED code**: FAIL - No chat message handling
**Validates Requirements**: 2.17, 2.18

### Test 1.3.3: Explanation should be context-aware with code references
**Purpose**: Verify explanations include code context (file path, function name, code)

**Test Approach**:
- Mock voice explanation API
- Track if API is called with context options (file_path, function_name, code)
- Show explanation with test code and function name
- Assert context was passed to API

**Expected Outcome on UNFIXED code**: FAIL - Context not passed
**Validates Requirements**: 2.12, 2.19

### Test 1.3.4: AudioPlayer should provide format options
**Purpose**: Verify support for text-only, voice-only, both options

**Test Approach**:
- Show explanation
- Check if handleWebviewMessage handles format-related messages
- Look for "format", "textOnly", "voiceOnly" in message handler

**Expected Outcome on UNFIXED code**: FAIL - Format options not supported
**Validates Requirements**: 2.15, 2.16

### Test 1.3.5: Explanation should support different styles
**Purpose**: Verify support for teacher mode, expert mode, simple language

**Test Approach**:
- Mock voice explanation API to track style parameter
- Show explanation with "teacher_mode" style
- Assert style was passed to API

**Expected Outcome on UNFIXED code**: FAIL - Style not supported
**Validates Requirements**: 2.16, 2.20

---

## Issue 4: AI Stuck Detection Not Working

### Test 1.4.1: Stuck detection should trigger after 10+ minutes on same code
**Purpose**: Verify stuck threshold is 10 minutes (not 5)

**Test Approach**:
- Start session
- Record repetitive activity on same file
- Check TimeTracker's stuckThreshold property
- Assert threshold is 600000ms (10 minutes)

**Expected Outcome on UNFIXED code**: FAIL - Threshold is 5 minutes (300000ms)
**Validates Requirements**: 2.21

### Test 1.4.2: GuardianAPI should have Claude API integration method
**Purpose**: Verify Claude API integration exists

**Test Approach**:
- Check if GuardianAPI has methods: getClaudeExplanation, getAIExplanation, or getCustomExplanation
- Assert at least one method exists

**Expected Outcome on UNFIXED code**: FAIL - No Claude API method
**Validates Requirements**: 2.22

### Test 1.4.3: Stuck detection should support customized explanation styles
**Purpose**: Verify stuck detection can trigger customized explanations

**Test Approach**:
- Check if TimeTracker has methods: detectStuckPattern or triggerStuckAlert
- Assert method exists for style customization

**Expected Outcome on UNFIXED code**: FAIL - No style customization support
**Validates Requirements**: 2.23

### Test 1.4.4: Stuck detection should support multiple languages
**Purpose**: Verify language support for stuck detection explanations

**Test Approach**:
- Check if GuardianAPI has getClaudeExplanation method (which would accept language parameter)
- Assert method exists

**Expected Outcome on UNFIXED code**: FAIL - No language support
**Validates Requirements**: 2.24

---

## Issue 5: Signal Detection Reliability

### Test 1.5.1: Signal detection should use correct thresholds
**Purpose**: Verify thresholds match requirements (10 min stuck, 5 min idle, 10 min cooldown)

**Test Approach**:
- Check TimeTracker properties: stuckThreshold, idleThreshold, signalCooldown
- Assert stuckThreshold = 600000ms (10 minutes)
- Assert idleThreshold = 300000ms (5 minutes)
- Assert signalCooldown = 600000ms (10 minutes)

**Expected Outcome on UNFIXED code**: FAIL - Thresholds don't match requirements
**Validates Requirements**: 2.26, 2.28

### Test 1.5.2: Signal detection should track repetitive edit patterns
**Purpose**: Verify FileMonitor tracks repetitive edits (50+ in 5 minutes)

**Test Approach**:
- Start session
- Simulate 60 repetitive edits on same file
- Check if FileMonitor has methods: trackRepetitiveEdits, detectRepetitivePattern, or editHistory property
- Assert tracking capability exists

**Expected Outcome on UNFIXED code**: FAIL - No repetitive edit tracking
**Validates Requirements**: 2.27

### Test 1.5.3: Signal detection should provide relevant suggestions
**Purpose**: Verify signal relevance scoring exists

**Test Approach**:
- Start session and simulate stuck pattern
- Check if TimeTracker has methods: scoreSignalRelevance or calculateRelevance
- Assert relevance scoring exists

**Expected Outcome on UNFIXED code**: FAIL - No relevance scoring
**Validates Requirements**: 2.27, 2.28

### Test 1.5.4: Signal detection should avoid false positives
**Purpose**: Verify pattern detection distinguishes stuck vs normal activity

**Test Approach**:
- Start session
- Simulate normal activity (switching between multiple files)
- Check if TimeTracker has methods: isStuckPattern or detectPattern
- Assert pattern detection exists

**Expected Outcome on UNFIXED code**: FAIL - No pattern detection to avoid false positives
**Validates Requirements**: 2.28

---

## Test Execution Status

**Status**: Tests written and compiled successfully

**Note**: Full VS Code extension test environment requires proper workspace setup. The tests are designed to run in VS Code's test environment using `@vscode/test-electron`.

## Next Steps

1. Run tests in proper VS Code test environment to confirm failures on unfixed code
2. Document specific counterexamples from test failures
3. Implement fixes for each issue
4. Re-run tests to verify they pass after fixes
5. Ensure preservation tests continue to pass

## Counterexamples to Document

When tests are run, document:
- Specific error messages from failed assertions
- Actual vs expected values (e.g., threshold values, missing methods)
- Screenshots of missing UI elements (webviews, buttons, chat sections)
- API response structures that don't match expectations
- Missing command registrations
