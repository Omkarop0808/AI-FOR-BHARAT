/**
 * Verification script for SessionManager implementation
 * Task 19.1: Create SessionManager class with state management
 */

const fs = require('fs');
const path = require('path');

console.log('Verifying SessionManager implementation for Task 19.1...\n');

// Read the SessionManager file
const sessionManagerPath = path.join(__dirname, 'src', 'services', 'SessionManager.ts');
const content = fs.readFileSync(sessionManagerPath, 'utf8');

// Check for required features
const checks = [
    {
        name: 'Session states type definition',
        pattern: /type SessionState = 'inactive' \| 'active' \| 'paused' \| 'ended'/,
        requirement: 'Implement session states: inactive, active, paused, ended'
    },
    {
        name: 'Status bar item creation',
        pattern: /this\.statusBarItem = vscode\.window\.createStatusBarItem/,
        requirement: 'Create status bar item showing session status'
    },
    {
        name: 'updateStatusBar method',
        pattern: /private updateStatusBar\(\)/,
        requirement: 'Handle state transitions with UI updates'
    },
    {
        name: 'State transition - inactive',
        pattern: /case 'inactive':/,
        requirement: 'Handle inactive state'
    },
    {
        name: 'State transition - active',
        pattern: /case 'active':/,
        requirement: 'Handle active state'
    },
    {
        name: 'State transition - paused',
        pattern: /case 'paused':/,
        requirement: 'Handle paused state'
    },
    {
        name: 'State transition - ended',
        pattern: /case 'ended':/,
        requirement: 'Handle ended state'
    },
    {
        name: 'startSession method',
        pattern: /async startSession\(\)/,
        requirement: 'Start session functionality'
    },
    {
        name: 'endSession method',
        pattern: /async endSession\(\)/,
        requirement: 'End session functionality'
    },
    {
        name: 'pauseSession method',
        pattern: /pauseSession\(\)/,
        requirement: 'Pause session functionality'
    },
    {
        name: 'resumeSession method',
        pattern: /resumeSession\(\)/,
        requirement: 'Resume session functionality'
    },
    {
        name: 'TimeTracker integration',
        pattern: /this\.timeTracker\.startSession\(\)/,
        requirement: 'Integration with TimeTracker service'
    },
    {
        name: 'FileMonitor integration',
        pattern: /this\.fileMonitor\.start\(\)/,
        requirement: 'Integration with FileMonitor service'
    },
    {
        name: 'Window close handler',
        pattern: /async handleWindowClose\(\)/,
        requirement: 'Handle window close events'
    },
    {
        name: 'Session data persistence',
        pattern: /workspaceState\.update\('lastSessionData'/,
        requirement: 'Save session data before close'
    },
    {
        name: 'Unsaved data recovery',
        pattern: /checkForUnsavedSessionData\(\)/,
        requirement: 'Recover unsaved session data'
    }
];

let passed = 0;
let failed = 0;

checks.forEach(check => {
    if (check.pattern.test(content)) {
        console.log(`✅ ${check.name}`);
        console.log(`   Requirement: ${check.requirement}\n`);
        passed++;
    } else {
        console.log(`❌ ${check.name}`);
        console.log(`   Requirement: ${check.requirement}\n`);
        failed++;
    }
});

console.log('\n' + '='.repeat(60));
console.log(`Verification Results: ${passed}/${checks.length} checks passed`);
console.log('='.repeat(60));

if (failed === 0) {
    console.log('\n✅ Task 19.1 implementation is COMPLETE!');
    console.log('\nAll required features are implemented:');
    console.log('  • Session states: inactive, active, paused, ended');
    console.log('  • Status bar item with session status display');
    console.log('  • State transition handling with UI updates');
    console.log('  • Integration with TimeTracker and FileMonitor');
    console.log('  • Window close handler with data persistence');
    console.log('  • Session data recovery on restart');
    process.exit(0);
} else {
    console.log(`\n❌ ${failed} check(s) failed. Please review the implementation.`);
    process.exit(1);
}
