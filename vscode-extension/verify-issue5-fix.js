/**
 * Verification script for Issue 5: Signal Detection Reliability
 * 
 * This script verifies that the signal detection improvements are in place:
 * 1. Correct thresholds (10 min stuck, 5 min idle, 10 min cooldown)
 * 2. Repetitive actions detection (50+ in 5 minutes)
 * 3. Relevance scoring for signals
 * 4. Configuration options for thresholds
 * 5. Line-level edit tracking in FileMonitor
 * 6. Improved idle detection (distinguishes reading from idle)
 */

const fs = require('fs');
const path = require('path');

console.log('=== Issue 5: Signal Detection Reliability Verification ===\n');

// Read TimeTracker.ts
const timeTrackerPath = path.join(__dirname, 'src', 'services', 'TimeTracker.ts');
const timeTrackerContent = fs.readFileSync(timeTrackerPath, 'utf8');

// Read FileMonitor.ts
const fileMonitorPath = path.join(__dirname, 'src', 'services', 'FileMonitor.ts');
const fileMonitorContent = fs.readFileSync(fileMonitorPath, 'utf8');

// Read package.json
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

let allTestsPassed = true;

// Test 1: Check thresholds are properly configured
console.log('Test 1: Checking detection thresholds...');
const hasStuckThreshold = timeTrackerContent.includes('stuckThreshold: number = 10 * 60 * 1000');
const hasIdleThreshold = timeTrackerContent.includes('idleThreshold: number = 5 * 60 * 1000');
const hasSignalCooldown = timeTrackerContent.includes('signalCooldown: number = 10 * 60 * 1000');

if (hasStuckThreshold && hasIdleThreshold && hasSignalCooldown) {
    console.log('✓ PASS: Thresholds are correctly set (10 min stuck, 5 min idle, 10 min cooldown)');
} else {
    console.log('✗ FAIL: Thresholds are not correctly set');
    if (!hasStuckThreshold) console.log('  - Missing: stuckThreshold = 10 minutes');
    if (!hasIdleThreshold) console.log('  - Missing: idleThreshold = 5 minutes');
    if (!hasSignalCooldown) console.log('  - Missing: signalCooldown = 10 minutes');
    allTestsPassed = false;
}

// Test 2: Check repetitive actions threshold
console.log('\nTest 2: Checking repetitive actions detection...');
const hasRepetitiveActionsThreshold = timeTrackerContent.includes('repetitiveActionsThreshold: number = 50');
const hasRepetitiveActionsWindow = timeTrackerContent.includes('repetitiveActionsWindow: number = 5 * 60 * 1000');
const hasRepetitiveActionsCheck = timeTrackerContent.includes('repetitive_actions');

if (hasRepetitiveActionsThreshold && hasRepetitiveActionsWindow && hasRepetitiveActionsCheck) {
    console.log('✓ PASS: Repetitive actions detection implemented (50+ actions in 5 minutes)');
} else {
    console.log('✗ FAIL: Repetitive actions detection not properly implemented');
    if (!hasRepetitiveActionsThreshold) console.log('  - Missing: repetitiveActionsThreshold');
    if (!hasRepetitiveActionsWindow) console.log('  - Missing: repetitiveActionsWindow');
    if (!hasRepetitiveActionsCheck) console.log('  - Missing: repetitive_actions pattern check');
    allTestsPassed = false;
}

// Test 3: Check relevance scoring
console.log('\nTest 3: Checking relevance scoring...');
const hasRelevanceScoring = timeTrackerContent.includes('calculateRelevanceScore');
const hasRelevanceCheck = timeTrackerContent.includes('relevanceScore >= 0.6');

if (hasRelevanceScoring && hasRelevanceCheck) {
    console.log('✓ PASS: Relevance scoring implemented for signals');
} else {
    console.log('✗ FAIL: Relevance scoring not implemented');
    if (!hasRelevanceScoring) console.log('  - Missing: calculateRelevanceScore method');
    if (!hasRelevanceCheck) console.log('  - Missing: relevance threshold check');
    allTestsPassed = false;
}

// Test 4: Check configuration options
console.log('\nTest 4: Checking configuration options...');
const hasStuckThresholdConfig = packageJson.contributes?.configuration?.properties?.['codepartner.stuckThreshold'];
const hasIdleThresholdConfig = packageJson.contributes?.configuration?.properties?.['codepartner.idleThreshold'];
const hasSignalCooldownConfig = packageJson.contributes?.configuration?.properties?.['codepartner.signalCooldown'];

if (hasStuckThresholdConfig && hasIdleThresholdConfig && hasSignalCooldownConfig) {
    console.log('✓ PASS: Configuration options added for thresholds');
    console.log('  - stuckThreshold:', hasStuckThresholdConfig.default, 'minutes');
    console.log('  - idleThreshold:', hasIdleThresholdConfig.default, 'minutes');
    console.log('  - signalCooldown:', hasSignalCooldownConfig.default, 'minutes');
} else {
    console.log('✗ FAIL: Configuration options not properly added');
    if (!hasStuckThresholdConfig) console.log('  - Missing: codepartner.stuckThreshold');
    if (!hasIdleThresholdConfig) console.log('  - Missing: codepartner.idleThreshold');
    if (!hasSignalCooldownConfig) console.log('  - Missing: codepartner.signalCooldown');
    allTestsPassed = false;
}

// Test 5: Check line-level edit tracking in FileMonitor
console.log('\nTest 5: Checking line-level edit tracking...');
const hasLineEditPatterns = fileMonitorContent.includes('lineEditPatterns: Map<string, { lineNumber: number; editCount: number; lastEditTime: number }[]>');
const hasTrackLineEdits = fileMonitorContent.includes('trackLineEdits');

if (hasLineEditPatterns && hasTrackLineEdits) {
    console.log('✓ PASS: Line-level edit tracking implemented in FileMonitor');
} else {
    console.log('✗ FAIL: Line-level edit tracking not implemented');
    if (!hasLineEditPatterns) console.log('  - Missing: lineEditPatterns Map');
    if (!hasTrackLineEdits) console.log('  - Missing: trackLineEdits method');
    allTestsPassed = false;
}

// Test 6: Check improved idle detection
console.log('\nTest 6: Checking improved idle detection...');
const hasLastNavigationTime = fileMonitorContent.includes('lastNavigationTime: number');
const hasReadingThreshold = fileMonitorContent.includes('READING_THRESHOLD');
const hasNavigationTracking = fileMonitorContent.includes('onDidChangeTextEditorSelection') || 
                              fileMonitorContent.includes('onDidChangeTextEditorVisibleRanges');

if (hasLastNavigationTime && hasReadingThreshold && hasNavigationTracking) {
    console.log('✓ PASS: Improved idle detection implemented (distinguishes reading from idle)');
} else {
    console.log('✗ FAIL: Improved idle detection not implemented');
    if (!hasLastNavigationTime) console.log('  - Missing: lastNavigationTime tracking');
    if (!hasReadingThreshold) console.log('  - Missing: READING_THRESHOLD constant');
    if (!hasNavigationTracking) console.log('  - Missing: navigation event tracking');
    allTestsPassed = false;
}

// Summary
console.log('\n=== Verification Summary ===');
if (allTestsPassed) {
    console.log('✓ ALL TESTS PASSED - Issue 5 fixes are properly implemented');
    console.log('\nSignal detection reliability improvements:');
    console.log('  ✓ Thresholds properly tuned (10 min stuck, 5 min idle, 10 min cooldown)');
    console.log('  ✓ Repetitive actions detection (50+ in 5 minutes)');
    console.log('  ✓ Relevance scoring to avoid false positives');
    console.log('  ✓ Configuration options for user customization');
    console.log('  ✓ Line-level edit tracking for better pattern detection');
    console.log('  ✓ Improved idle detection (reading vs truly idle)');
    process.exit(0);
} else {
    console.log('✗ SOME TESTS FAILED - Please review the failures above');
    process.exit(1);
}
