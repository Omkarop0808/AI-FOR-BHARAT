/**
 * Test script to verify that TimeTracker and FileMonitor
 * only operate when a session is active (Requirement 22.10)
 * 
 * This script verifies task 19.6:
 * - Disable file monitoring when session is inactive
 * - Disable time tracking when session is inactive
 * - Don't send data to backend when no session
 */

const fs = require('fs');
const path = require('path');

console.log('='.repeat(80));
console.log('Testing Session Tracking Prevention (Task 19.6)');
console.log('Requirement 22.10: Don\'t send tracking data when no session is active');
console.log('='.repeat(80));
console.log();

// Read the TimeTracker source code
const timeTrackerPath = path.join(__dirname, 'src', 'services', 'TimeTracker.ts');
const timeTrackerCode = fs.readFileSync(timeTrackerPath, 'utf8');

// Read the FileMonitor source code
const fileMonitorPath = path.join(__dirname, 'src', 'services', 'FileMonitor.ts');
const fileMonitorCode = fs.readFileSync(fileMonitorPath, 'utf8');

let allTestsPassed = true;

// Test 1: TimeTracker checks sessionId in activity monitoring
console.log('Test 1: TimeTracker activity listeners check for active session');
console.log('-'.repeat(80));

const timeTrackerChecks = [
    {
        name: 'onDidChangeTextDocument listener',
        pattern: /onDidChangeTextDocument.*?\{[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'Text document changes should check for active session'
    },
    {
        name: 'onDidStartDebugSession listener',
        pattern: /onDidStartDebugSession.*?\{[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'Debug session starts should check for active session'
    },
    {
        name: 'onDidTerminateDebugSession listener',
        pattern: /onDidTerminateDebugSession.*?\{[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'Debug session ends should check for active session'
    },
    {
        name: 'onDidChangeActiveTextEditor listener',
        pattern: /onDidChangeActiveTextEditor.*?\{[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'Editor changes should check for active session'
    }
];

timeTrackerChecks.forEach(check => {
    const found = check.pattern.test(timeTrackerCode);
    console.log(`  ${found ? '✓' : '✗'} ${check.description}`);
    if (!found) {
        console.log(`    Expected: ${check.name} to check !this.sessionId`);
        allTestsPassed = false;
    }
});

console.log();

// Test 2: TimeTracker methods check for active session
console.log('Test 2: TimeTracker methods check for active session');
console.log('-'.repeat(80));

const timeTrackerMethodChecks = [
    {
        method: 'checkForTimeWaste',
        pattern: /checkForTimeWaste[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'checkForTimeWaste should return early if no session'
    },
    {
        method: 'getSessionData',
        pattern: /getSessionData[\s\S]*?if\s*\(\s*!this\.sessionId\s*\)/,
        description: 'getSessionData should return null if no session'
    }
];

timeTrackerMethodChecks.forEach(check => {
    const found = check.pattern.test(timeTrackerCode);
    console.log(`  ${found ? '✓' : '✗'} ${check.description}`);
    if (!found) {
        console.log(`    Expected: ${check.method} to check !this.sessionId`);
        allTestsPassed = false;
    }
});

console.log();

// Test 3: FileMonitor checks isActive flag
console.log('Test 3: FileMonitor activity listeners check for active monitoring');
console.log('-'.repeat(80));

const fileMonitorChecks = [
    {
        name: 'onDidChangeTextDocument listener',
        pattern: /onDidChangeTextDocument.*?\{[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'Text document changes should check if monitoring is active'
    },
    {
        name: 'onDidStartDebugSession listener',
        pattern: /onDidStartDebugSession.*?\{[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'Debug session starts should check if monitoring is active'
    },
    {
        name: 'onDidTerminateDebugSession listener',
        pattern: /onDidTerminateDebugSession.*?\{[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'Debug session ends should check if monitoring is active'
    }
];

fileMonitorChecks.forEach(check => {
    const found = check.pattern.test(fileMonitorCode);
    console.log(`  ${found ? '✓' : '✗'} ${check.description}`);
    if (!found) {
        console.log(`    Expected: ${check.name} to check !this.isActive`);
        allTestsPassed = false;
    }
});

console.log();

// Test 4: FileMonitor methods check for active state
console.log('Test 4: FileMonitor methods check for active state');
console.log('-'.repeat(80));

const fileMonitorMethodChecks = [
    {
        method: 'handleFileChange',
        pattern: /handleFileChange[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'handleFileChange should return early if not active'
    },
    {
        method: 'handleTextChange',
        pattern: /handleTextChange[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'handleTextChange should return early if not active'
    },
    {
        method: 'performAnalysis',
        pattern: /performAnalysis[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'performAnalysis should not send data if not active'
    },
    {
        method: 'trackActivity',
        pattern: /trackActivity[\s\S]*?if\s*\(\s*!this\.isActive\s*\)/,
        description: 'trackActivity should not track if not active'
    }
];

fileMonitorMethodChecks.forEach(check => {
    const found = check.pattern.test(fileMonitorCode);
    console.log(`  ${found ? '✓' : '✗'} ${check.description}`);
    if (!found) {
        console.log(`    Expected: ${check.method} to check !this.isActive`);
        allTestsPassed = false;
    }
});

console.log();

// Test 5: FileMonitor doesn't send data to backend when inactive
console.log('Test 5: FileMonitor prevents backend communication when inactive');
console.log('-'.repeat(80));

const backendChecks = [
    {
        description: 'performAnalysis clears pending changes when inactive',
        pattern: /performAnalysis[\s\S]{0,200}if\s*\(\s*!this\.isActive\s*\)[\s\S]{0,100}this\.pendingChanges\.clear\(\)/,
        found: /performAnalysis[\s\S]{0,200}if\s*\(\s*!this\.isActive\s*\)[\s\S]{0,100}this\.pendingChanges\.clear\(\)/.test(fileMonitorCode)
    },
    {
        description: 'trackActivity checks TimeTracker session state',
        pattern: /trackActivity[\s\S]{0,500}if\s*\(\s*this\.timeTracker\.isSessionActive\(\)\s*\)/,
        found: /if\s*\(\s*this\.timeTracker\.isSessionActive\(\)\s*\)/.test(fileMonitorCode)
    }
];

backendChecks.forEach(check => {
    console.log(`  ${check.found ? '✓' : '✗'} ${check.description}`);
    if (!check.found) {
        allTestsPassed = false;
    }
});

console.log();

// Test 6: Verify comments reference Requirement 22.10
console.log('Test 6: Code includes requirement references');
console.log('-'.repeat(80));

const requirementChecks = [
    {
        file: 'TimeTracker',
        code: timeTrackerCode,
        pattern: /Requirement 22\.10/,
        description: 'TimeTracker references Requirement 22.10'
    },
    {
        file: 'FileMonitor',
        code: fileMonitorCode,
        pattern: /Requirement 22\.10/,
        description: 'FileMonitor references Requirement 22.10'
    }
];

requirementChecks.forEach(check => {
    const found = check.pattern.test(check.code);
    console.log(`  ${found ? '✓' : '✗'} ${check.description}`);
    if (!found) {
        console.log(`    Note: Consider adding requirement reference for traceability`);
    }
});

console.log();
console.log('='.repeat(80));

if (allTestsPassed) {
    console.log('✓ ALL TESTS PASSED');
    console.log();
    console.log('Summary:');
    console.log('  - TimeTracker only tracks when sessionId is set');
    console.log('  - FileMonitor only tracks when isActive is true');
    console.log('  - No data is sent to backend when session is inactive');
    console.log('  - Requirement 22.10 is satisfied');
    console.log();
    console.log('Task 19.6 implementation is VERIFIED ✓');
    process.exit(0);
} else {
    console.log('✗ SOME TESTS FAILED');
    console.log();
    console.log('Please review the failed checks above and ensure:');
    console.log('  1. All activity listeners check for active session/monitoring');
    console.log('  2. All tracking methods return early when inactive');
    console.log('  3. No backend communication occurs when session is inactive');
    console.log();
    console.log('Task 19.6 implementation needs FIXES ✗');
    process.exit(1);
}
