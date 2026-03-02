# Pause/Resume Functionality Test Guide

## Overview
This guide helps you manually test the pause/resume functionality for CodePartner sessions.

**Requirements Tested:** 22.9

## Prerequisites
1. CodePartner extension is installed and activated
2. Backend API is configured (or mock mode is enabled)

## Test Scenarios

### Test 1: Pause Button Visibility

**Steps:**
1. Open VS Code with CodePartner extension
2. Click "Start Session" in the status bar
3. Observe the status bar

**Expected Results:**
- ✓ Status bar shows "End Session" button
- ✓ Status bar shows "Pause" button next to "End Session"
- ✓ Both buttons are clearly visible and accessible

### Test 2: Pause Functionality

**Steps:**
1. Start a session (if not already started)
2. Make some file changes (edit a file)
3. Wait for file monitoring to detect changes (30 seconds)
4. Click the "Pause" button in the status bar
5. Observe the status bar and notifications

**Expected Results:**
- ✓ Status bar shows "Resume Session" button
- ✓ "Pause" button is hidden
- ✓ Notification shows "Session paused. Tracking stopped."
- ✓ Session state is "paused"

### Test 3: Tracking Stops During Pause

**Steps:**
1. Pause the session (if not already paused)
2. Make file changes (edit multiple files)
3. Wait for 30+ seconds
4. Observe that no analysis is triggered

**Expected Results:**
- ✓ File changes are NOT sent to backend for analysis
- ✓ No signals or alerts are generated
- ✓ Time tracking intervals are paused

### Test 4: Session Data Maintained During Pause

**Steps:**
1. Start a session and work for 5 minutes
2. Pause the session
3. Wait for 2 minutes
4. Resume the session
5. End the session and view retrospective

**Expected Results:**
- ✓ Session duration includes time before pause
- ✓ Session duration does NOT include paused time
- ✓ File changes before pause are recorded
- ✓ Productivity metrics are preserved

### Test 5: Resume Functionality

**Steps:**
1. Pause the session (if not already paused)
2. Click the "Resume Session" button in the status bar
3. Observe the status bar and notifications

**Expected Results:**
- ✓ Status bar shows "End Session" button
- ✓ Status bar shows "Pause" button again
- ✓ Notification shows "Session resumed. Tracking active."
- ✓ Session state is "active"

### Test 6: Tracking Resumes After Resume

**Steps:**
1. Resume the session (if not already resumed)
2. Make file changes (edit a file)
3. Wait for 30+ seconds
4. Observe that analysis is triggered

**Expected Results:**
- ✓ File changes ARE sent to backend for analysis
- ✓ Signals or alerts may be generated (if applicable)
- ✓ Time tracking intervals are running

### Test 7: Command Palette Access

**Steps:**
1. Start a session
2. Press Ctrl+Shift+P (or Cmd+Shift+P on Mac)
3. Type "CodePartner: Pause"
4. Select "CodePartner: Pause Coding Session"
5. Verify session is paused
6. Press Ctrl+Shift+P again
7. Type "CodePartner: Resume"
8. Select "CodePartner: Resume Coding Session"
9. Verify session is resumed

**Expected Results:**
- ✓ Pause command is available in command palette
- ✓ Resume command is available in command palette
- ✓ Commands work correctly

### Test 8: Multiple Pause/Resume Cycles

**Steps:**
1. Start a session
2. Work for 2 minutes
3. Pause the session
4. Wait 1 minute
5. Resume the session
6. Work for 2 minutes
7. Pause the session again
8. Wait 1 minute
9. Resume the session
10. Work for 1 minute
11. End the session

**Expected Results:**
- ✓ All pause/resume cycles work correctly
- ✓ Session data is accumulated correctly
- ✓ Paused time is not counted in session duration
- ✓ Retrospective shows accurate metrics

### Test 9: Pause State Persistence

**Steps:**
1. Start a session
2. Pause the session
3. Close VS Code
4. Reopen VS Code

**Expected Results:**
- ✓ Session state is restored (or session is ended)
- ✓ No errors occur
- ✓ Extension behaves correctly

### Test 10: Edge Cases

**Test 10a: Pause When Inactive**
1. Ensure no session is active
2. Try to execute pause command
3. Expected: Command has no effect (session must be active to pause)

**Test 10b: Resume When Not Paused**
1. Start a session (active state)
2. Try to execute resume command
3. Expected: Command has no effect (session must be paused to resume)

**Test 10c: End Session While Paused**
1. Start a session
2. Pause the session
3. End the session
4. Expected: Session ends successfully, retrospective is generated

## Automated Test

Run the automated test script:

```bash
cd vscode-extension
node test-pause-resume.js
```

## Success Criteria

All tests should pass with the following verified:
- ✓ Pause button is visible when session is active
- ✓ Pause stops all tracking (FileMonitor and TimeTracker)
- ✓ Session data is maintained during pause
- ✓ Resume button is visible when session is paused
- ✓ Resume continues tracking from where it was paused
- ✓ Multiple pause/resume cycles work correctly
- ✓ Commands are accessible from command palette
- ✓ Edge cases are handled gracefully

## Troubleshooting

### Pause button not visible
- Check that session is active (not inactive or paused)
- Check status bar for "End Session" button
- Restart VS Code and try again

### Tracking not stopping during pause
- Check console logs for errors
- Verify FileMonitor.stop() is called
- Verify TimeTracker.pauseSession() is called

### Session data lost during pause
- Check that session ID is maintained
- Check that TimeTracker state is preserved
- Review console logs for errors

### Resume not working
- Check that session is in paused state
- Verify FileMonitor.start() is called
- Verify TimeTracker.resumeSession() is called

## Notes

- Paused time should NOT be counted in session duration
- File changes during pause should NOT trigger analysis
- Session data (productive time, debugging time, etc.) should be preserved
- Multiple pause/resume cycles should work seamlessly
