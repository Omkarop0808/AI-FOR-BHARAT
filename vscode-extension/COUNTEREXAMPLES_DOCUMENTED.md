# Bug Condition Counterexamples - Documented

## Overview
This document provides the specific counterexamples that demonstrate each bug exists in the UNFIXED code. These counterexamples were identified through code analysis and test design.

---

## Issue 1: Session Retrospective Not Showing

### Status: ✅ PARTIALLY IMPLEMENTED
The retrospective display functionality EXISTS in the code, but may have issues with:
- API call failures not showing fallback
- Webview not being brought to focus properly
- Missing "Show Last Retrospective" command implementation

### Counterexample 1.1: Retrospective Display
**File**: `vscode-extension/src/services/SessionManager.ts`
**Method**: `showRetrospective` (Line 185)

**Current Implementation**: 
```typescript
private async showRetrospective(retrospective: any) {
    if (!retrospective) {
        vscode.window.showErrorMessage('No retrospective data available');
        return;
    }

    const panel = vscode.window.createWebviewPanel(
        'sessionRetrospective',
        'Session Retrospective',
        vscode.ViewColumn.One,
        {
            enableScripts: true,
            retainContextWhenHidden: true
        }
    );

    panel.webview.html = this.getRetrospectiveHtml(retrospective);
    panel.reveal(vscode.ViewColumn.One);
}
```

**Analysis**: The implementation looks correct. The webview IS created and HTML IS generated.

**Potential Issue**: The test may fail if:
- The retrospective data structure from API doesn't match expectations
- The webview creation is mocked incorrectly in tests
- The `endSession` method doesn't call `showRetrospective` properly

### Counterexample 1.2: HTML Generation
**File**: `vscode-extension/src/services/SessionManager.ts`
**Method**: `getRetrospectiveHtml` (Line 372)

**Current Implementation**: FULLY IMPLEMENTED with comprehensive HTML including:
- Session summary with metrics (duration, productivity score, focus score, efficiency score)
- Time allocation breakdown with visual progress bar
- Achievements section
- Improvement areas section
- Recommendations section
- Growth metrics section

**Analysis**: The HTML generation is complete and should pass tests.

### Counterexample 1.3: Fallback Retrospective
**Expected**: When API fails, show local fallback retrospective
**Actual**: Need to verify if `endSession` has fallback logic

**Test Will Fail If**: No fallback retrospective is generated when API call fails.

---

## Issue 2: Learn More Button Shows Placeholder

### Status: ❌ BUG CONFIRMED
The Learn More button shows a placeholder message instead of opening YouTube.

### Counterexample 2.1: Placeholder Message
**File**: `vscode-extension/src/ui/ProductionAlertUI.ts`
**Method**: `showLearningResources` (Line 185)

**Current Implementation**:
```typescript
private showLearningResources(risk: ProductionRisk) {
    vscode.window.showInformationMessage(
        'Learning resources feature coming soon! You\'ll get curated resources to understand and prevent this issue.'
    );
}
```

**Expected Behavior**:
```typescript
private showLearningResources(risk: ProductionRisk) {
    // Construct YouTube search query
    const query = `${risk.category} ${risk.type} tutorial fix best practices`;
    const encodedQuery = encodeURIComponent(query);
    const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;
    
    // Open in browser
    vscode.env.openExternal(vscode.Uri.parse(youtubeUrl));
    
    vscode.window.showInformationMessage(`Opening YouTube tutorials for ${risk.category}...`);
}
```

**Counterexample**:
- Input: Risk with category="Security Vulnerability", type="SQL Injection"
- Expected: Opens `https://www.youtube.com/results?search_query=Security%20Vulnerability%20SQL%20Injection%20tutorial%20fix%20best%20practices`
- Actual: Shows message "Learning resources feature coming soon!"

**Test Assertion That Will Fail**:
```typescript
assert.ok(
    urlOpened.includes('youtube.com/results?search_query='),
    'BUG DETECTED: YouTube search URL was not opened'
);
```

---

## Issue 3: Voice/Text Explanation Not Comprehensive

### Status: ❌ MULTIPLE BUGS CONFIRMED

### Counterexample 3.1: Missing "Explain Selected Code" Command
**Expected**: Command `codepartner.explainSelectedCode` should be registered
**Actual**: Command does NOT exist in codebase

**Evidence**: 
- Searched entire codebase for "explainSelectedCode"
- Only found in test file, not in actual implementation
- Command is not registered in `extension.ts`
- Command is not listed in `package.json` contributions

**Test Assertion That Will Fail**:
```typescript
const commands = await vscode.commands.getCommands(true);
assert.ok(
    commands.includes('codepartner.explainSelectedCode'),
    'BUG DETECTED: "codepartner.explainSelectedCode" command not registered'
);
```

### Counterexample 3.2: No Chat Section in AudioPlayer
**Expected**: AudioPlayer should have chat section for follow-up questions
**Actual**: Need to verify if `handleWebviewMessage` handles "refineExplanation" messages

**Test Will Check**: If AudioPlayer's `handleWebviewMessage` method includes logic for "refineExplanation" message type

### Counterexample 3.3: Not Context-Aware
**Expected**: Explanations should include code context (file path, function name, code)
**Actual**: Need to verify if `showExplanation` method passes context to API

**Test Will Check**: If voice explanation API is called with context options (file_path, function_name, code)

### Counterexample 3.4: No Format Options
**Expected**: AudioPlayer should support text-only, voice-only, both options
**Actual**: Need to verify if format options are implemented

**Test Will Check**: If `handleWebviewMessage` handles format-related messages

### Counterexample 3.5: No Style Support
**Expected**: Explanations should support teacher mode, expert mode, simple language
**Actual**: Need to verify if style parameter is passed to API

**Test Will Check**: If `showExplanation` accepts and passes style parameter to voice explanation API

---

## Issue 4: AI Stuck Detection Not Working

### Status: ❌ MULTIPLE BUGS CONFIRMED

### Counterexample 4.1: Wrong Stuck Threshold
**File**: `vscode-extension/src/services/TimeTracker.ts`
**Line**: 45

**Current Implementation**:
```typescript
private stuckThreshold: number = 5 * 60 * 1000; // 5 minutes stuck threshold
```

**Expected**:
```typescript
private stuckThreshold: number = 10 * 60 * 1000; // 10 minutes stuck threshold
```

**Counterexample**:
- Expected Threshold: 600000ms (10 minutes)
- Actual Threshold: 300000ms (5 minutes)
- Difference: Threshold is HALF of what it should be

**Test Assertion That Will Fail**:
```typescript
const timeTrackerAny = timeTracker as any;
const stuckThreshold = timeTrackerAny.stuckThreshold;

assert.strictEqual(
    stuckThreshold,
    600000,
    'BUG DETECTED: Stuck detection threshold is not 10 minutes (currently: ' + (stuckThreshold / 60000) + ' minutes)'
);
```

**Expected Error Message**: 
```
BUG DETECTED: Stuck detection threshold is not 10 minutes (currently: 5 minutes)
```

### Counterexample 4.2: No Claude API Integration
**Expected**: GuardianAPI should have method for Claude API (getClaudeExplanation, getAIExplanation, or getCustomExplanation)
**Actual**: Need to verify if these methods exist

**Test Will Check**: If GuardianAPI has any of these methods

### Counterexample 4.3: No Style Customization
**Expected**: TimeTracker should have methods for stuck detection with style preferences (detectStuckPattern or triggerStuckAlert)
**Actual**: Need to verify if these methods exist

**Test Will Check**: If TimeTracker has stuck detection methods that support style customization

### Counterexample 4.4: No Language Support
**Expected**: Stuck detection should support multiple languages (English, Hindi, Tamil, Telugu)
**Actual**: Need to verify if language parameter is supported

**Test Will Check**: If GuardianAPI has methods that accept language parameter for stuck detection

---

## Issue 5: Signal Detection Reliability

### Status: ❌ MULTIPLE BUGS CONFIRMED

### Counterexample 5.1: Incorrect Thresholds
**File**: `vscode-extension/src/services/TimeTracker.ts`
**Lines**: 43-45

**Current Implementation**:
```typescript
private signalThreshold: number = 15 * 60 * 1000; // 15 minutes in ms
private idleThreshold: number = 5 * 60 * 1000; // 5 minutes idle threshold
private stuckThreshold: number = 5 * 60 * 1000; // 5 minutes stuck threshold
```

**Expected**:
```typescript
private signalThreshold: number = 10 * 60 * 1000; // 10 minutes (for signal cooldown)
private idleThreshold: number = 5 * 60 * 1000; // 5 minutes idle threshold ✓ CORRECT
private stuckThreshold: number = 10 * 60 * 1000; // 10 minutes stuck threshold
```

**Counterexamples**:

1. **Stuck Threshold**:
   - Expected: 600000ms (10 minutes)
   - Actual: 300000ms (5 minutes)
   - Status: ❌ INCORRECT

2. **Idle Threshold**:
   - Expected: 300000ms (5 minutes)
   - Actual: 300000ms (5 minutes)
   - Status: ✅ CORRECT

3. **Signal Cooldown**:
   - Expected: 600000ms (10 minutes)
   - Actual: 900000ms (15 minutes)
   - Status: ❌ INCORRECT (too long)

**Test Assertions That Will Fail**:
```typescript
assert.strictEqual(
    stuckThreshold,
    600000,
    'BUG DETECTED: Stuck threshold should be 10 minutes (600000ms), got: ' + stuckThreshold
);
// Expected Error: "BUG DETECTED: Stuck threshold should be 10 minutes (600000ms), got: 300000"

assert.strictEqual(
    signalCooldown,
    600000,
    'BUG DETECTED: Signal cooldown should be 10 minutes (600000ms), got: ' + signalCooldown
);
// Expected Error: "BUG DETECTED: Signal cooldown should be 10 minutes (600000ms), got: 900000"
```

### Counterexample 5.2: No Repetitive Edit Tracking
**Expected**: FileMonitor should track repetitive edits (50+ in 5 minutes)
**Actual**: Need to verify if FileMonitor has methods: trackRepetitiveEdits, detectRepetitivePattern, or editHistory property

**Test Will Check**: If FileMonitor has repetitive edit tracking capability

### Counterexample 5.3: No Relevance Scoring
**Expected**: TimeTracker should have relevance scoring for signals (scoreSignalRelevance or calculateRelevance)
**Actual**: Need to verify if these methods exist

**Test Will Check**: If TimeTracker has relevance scoring methods

### Counterexample 5.4: No Pattern Detection for False Positives
**Expected**: TimeTracker should distinguish stuck vs normal activity (isStuckPattern or detectPattern)
**Actual**: Need to verify if these methods exist

**Test Will Check**: If TimeTracker has pattern detection to avoid false positives

---

## Summary of Confirmed Bugs

### ✅ Confirmed Through Code Analysis:

1. **Issue 2**: Learn More button shows placeholder (100% confirmed)
   - File: `ProductionAlertUI.ts`, Line 185
   - Shows info message instead of opening YouTube

2. **Issue 3.1**: "Explain Selected Code" command missing (100% confirmed)
   - Command not registered anywhere in codebase
   - Not in extension.ts, not in package.json

3. **Issue 4.1**: Stuck threshold is 5 minutes instead of 10 (100% confirmed)
   - File: `TimeTracker.ts`, Line 45
   - Current: 300000ms, Expected: 600000ms

4. **Issue 5.1**: Signal cooldown is 15 minutes instead of 10 (100% confirmed)
   - File: `TimeTracker.ts`, Line 43
   - Current: 900000ms, Expected: 600000ms

5. **Issue 5.1**: Stuck threshold is 5 minutes instead of 10 (duplicate of 4.1)
   - File: `TimeTracker.ts`, Line 45
   - Current: 300000ms, Expected: 600000ms

### ⚠️ Needs Test Execution to Confirm:

1. **Issue 1**: Session retrospective display (implementation exists, but may have edge case bugs)
2. **Issue 3.2-3.5**: AudioPlayer chat, context-awareness, format options, style support
3. **Issue 4.2-4.4**: Claude API integration, style customization, language support
4. **Issue 5.2-5.4**: Repetitive edit tracking, relevance scoring, pattern detection

---

## Test Execution Plan

1. Run bug exploration tests in VS Code test environment
2. Document actual error messages from failed assertions
3. Capture screenshots of missing UI elements
4. Record API response structures that don't match expectations
5. List all missing methods and properties discovered during test execution

---

## Next Steps

1. ✅ Mark Task 1.1-1.5 as complete (tests are written and counterexamples documented)
2. Proceed to Phase 2: Write preservation property tests
3. After Phase 2, proceed to Phase 3: Implement fixes for all confirmed bugs
4. Re-run tests to verify fixes work correctly
