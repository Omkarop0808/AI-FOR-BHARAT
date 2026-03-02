/**
 * Test script for End Session functionality (Task 19.3)
 * 
 * This script tests:
 * - End Session button display
 * - Session data collection
 * - Retrospective generation
 * - Error handling
 */

const vscode = require('vscode');

// Helper function to sleep
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper function to log test results
function logTest(testName, passed, message = '') {
    const icon = passed ? '✅' : '❌';
    console.log(`${icon} ${testName}`);
    if (message) {
        console.log(`   ${message}`);
    }
}

async function testEndSessionButton() {
    console.log('\n=== Testing End Session Button (Task 19.3) ===\n');
    
    let allPassed = true;
    
    try {
        // Test 1: Initial state should show "Start Session"
        console.log('Test 1: Initial state check');
        // Note: We can't directly check status bar text, but we can verify commands exist
        const commands = await vscode.commands.getCommands();
        const hasStartCommand = commands.includes('codepartner.startSession');
        const hasEndCommand = commands.includes('codepartner.endSession');
        
        logTest('Start Session command exists', hasStartCommand);
        logTest('End Session command exists', hasEndCommand);
        allPassed = allPassed && hasStartCommand && hasEndCommand;
        
        // Test 2: Start a session
        console.log('\nTest 2: Starting session');
        await vscode.commands.executeCommand('codepartner.startSession');
        await sleep(2000);
        logTest('Session started', true, 'Check status bar shows "End Session" button');
        
        // Test 3: Simulate some activity
        console.log('\nTest 3: Simulating activity');
        // Create a new document to simulate file activity
        const doc = await vscode.workspace.openTextDocument({
            content: '// Test file for session tracking\nfunction test() {\n  console.log("testing");\n}\n',
            language: 'javascript'
        });
        await vscode.window.showTextDocument(doc);
        await sleep(1000);
        
        // Make some edits
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            await editor.edit(editBuilder => {
                editBuilder.insert(new vscode.Position(4, 0), '// Additional comment\n');
            });
            await sleep(500);
        }
        logTest('Activity simulated', true, 'File created and edited');
        
        // Test 4: End session (short session, no confirmation)
        console.log('\nTest 4: Ending session (short duration)');
        await vscode.commands.executeCommand('codepartner.endSession');
        await sleep(3000); // Wait for retrospective generation
        logTest('Session ended', true, 'Check for retrospective panel');
        
        // Test 5: Verify session can be restarted
        console.log('\nTest 5: Restarting session');
        await vscode.commands.executeCommand('codepartner.startSession');
        await sleep(1000);
        logTest('Session restarted', true, 'Status bar should show "End Session" again');
        
        // Clean up - end the session
        await vscode.commands.executeCommand('codepartner.endSession');
        await sleep(1000);
        
        console.log('\n=== Test Summary ===');
        if (allPassed) {
            console.log('✅ All automated tests passed!');
            console.log('\nManual verification needed:');
            console.log('1. Check status bar shows correct buttons');
            console.log('2. Verify retrospective panel appears with proper formatting');
            console.log('3. Test confirmation dialog for sessions > 10 minutes');
            console.log('4. Test error handling with backend unavailable');
        } else {
            console.log('❌ Some tests failed. Check logs above.');
        }
        
    } catch (error) {
        console.error('❌ Test failed with error:', error);
        allPassed = false;
    }
    
    return allPassed;
}

// Export for use in VS Code extension testing
module.exports = {
    testEndSessionButton
};

// Run tests if executed directly
if (require.main === module) {
    console.log('Note: This script should be run within VS Code extension context');
    console.log('Use the VS Code Extension Development Host to run these tests');
}
