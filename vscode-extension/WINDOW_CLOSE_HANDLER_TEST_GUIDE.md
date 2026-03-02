# Window Close Handler Test Guide

## Overview

This guide provides comprehensive testing instructions for Task 19.4: Window Close Handler implementation.

**Requirements Being Tested:**
- **22.6**: WHEN VS Code window closes, THE Extension SHALL automatically end the active session
- **22.7**: THE Extension SHALL save session data before window close

## Implementation Summary

### Changes Made

1. **SessionManager.handleWindowClose()** - Enhanced to:
   - Save session data to workspace state before closing
   - Attempt to send data to backend with 2-second timeout
   - Auto-end the active session
   - Update session state to 'ended'

2. **extension.ts deactivate()** - Updated to:
   - Properly await the async handleWindowClose() method
   - Ensure session data is saved before extension deactivates

3. **SessionManager.checkForUnsavedSessionData()** - New method to:
   - Check for unsaved session data on extension activation
   - Attempt to send recovered data to backend
   - Clear saved data after successful send

### Key Features

- **Local Persistence**: Session data is saved to workspace state before close
- **Timeout Protection**: Backend send has 2-second timeout to prevent blocking
- **Recovery Mechanism**: Unsaved data is automatically recovered on next startup
- **No Data Loss**: Data is preserved even if backend send fails

## Test Scenarios

### Test 1: Normal Window Close with Active Session

**Purpose**: Verify session data is saved and recovered

**Steps**:
1. Open VS Code with CodePartner extension
2. Click "Start Session" in status bar
3. Perform coding activities for 2-3 minutes:
   - Edit some files
   - Debug code
   - Switch between files
4. **Without clicking "End Session"**, close VS Code window
5. Reopen VS Code in the same workspace
6. Open Developer Tools (Help > Toggle Developer Tools)
7. Check Console tab for logs

**Expected Results**:
- ✅ Session should auto-end on close
- ✅ Session data should be saved to workspace state
- ✅ Console should show: "Successfully recovered and sent unsaved session data"
- ✅ No errors in console
- ✅ Extension should start normally

**Verification**:
```javascript
// In Developer Tools Console, check workspace state:
// (This won't work directly, but you can check logs)
// Look for: "Successfully recovered and sent unsaved session data"
```

---

### Test 2: Window Close with No Active Session

**Purpose**: Verify no unnecessary data is saved when session is inactive

**Steps**:
1. Open VS Code with CodePartner extension
2. Verify status bar shows "Start Session" (session is inactive)
3. Do NOT start a session
4. Close VS Code window
5. Reopen VS Code in the same workspace
6. Check Developer Tools Console

**Expected Results**:
- ✅ No session data should be saved
- ✅ No recovery messages in console
- ✅ Extension starts normally
- ✅ Status bar shows "Start Session"

---

### Test 3: Backend Send Timeout

**Purpose**: Verify timeout protection prevents hanging

**Steps**:
1. Disconnect from internet OR block backend API
2. Start a session and perform activities for 2 minutes
3. Close VS Code window
4. Check console logs (should see timeout error)
5. Reconnect to internet
6. Reopen VS Code
7. Check console logs

**Expected Results**:
- ✅ On close: "Failed to send session data on close: Timeout" error
- ✅ Session data still saved locally
- ✅ On reopen: "Successfully recovered and sent unsaved session data"
- ✅ No data loss

---

### Test 4: Multiple Close/Reopen Cycles

**Purpose**: Verify recovery mechanism doesn't cause issues

**Steps**:
1. Start session, do activities, close VS Code (without ending session)
2. Reopen VS Code, verify recovery message
3. Start new session, do activities, close VS Code
4. Reopen VS Code, verify recovery message
5. Repeat 2-3 times

**Expected Results**:
- ✅ Each cycle should recover and send data
- ✅ No duplicate data sent
- ✅ No accumulation of saved data
- ✅ Extension remains stable

---

### Test 5: Session Data Integrity

**Purpose**: Verify saved session data contains all required fields

**Steps**:
1. Start session
2. Perform various activities:
   - Edit files (productive time)
   - Start debugger (debugging time)
   - Leave idle for 1 minute (idle time)
   - Work on same issue for 5+ minutes (stuck time)
3. Close VS Code
4. Check saved data structure

**Expected Session Data Fields**:
```typescript
{
  sessionId: string,
  startTime: number,
  endTime: number,
  duration_ms: number,
  productive_time_ms: number,
  debugging_time_ms: number,
  stuck_time_ms: number,
  idle_time_ms: number,
  fileChanges: number,
  signals_received: number,
  signals_accepted: number,
  risks_detected: number,
  risks_fixed: number,
  patterns: any[],
  timeWasted: number
}
```

**Expected Results**:
- ✅ All fields present
- ✅ Time values are reasonable
- ✅ Duration equals sum of time breakdowns
- ✅ Data is valid JSON

---

### Test 6: Deactivate Function Integration

**Purpose**: Verify deactivate() properly calls handleWindowClose()

**Steps**:
1. Start session and perform activities
2. Disable the extension (Extensions > CodePartner > Disable)
3. Check console logs
4. Re-enable extension
5. Check for recovery

**Expected Results**:
- ✅ Session data saved on disable
- ✅ Recovery works on re-enable
- ✅ No errors during disable/enable

---

## Manual Verification Checklist

Use this checklist to verify all requirements:

### Requirement 22.6: Auto-end session on window close
- [ ] Session state changes to 'ended' when VS Code closes
- [ ] TimeTracker.endSession() is called
- [ ] FileMonitor.stop() is called
- [ ] Session ID is cleared

### Requirement 22.7: Save session data before close
- [ ] Session data is saved to workspace state
- [ ] Data includes all required fields
- [ ] Data is saved before session ends
- [ ] Data persists across VS Code restarts

### Additional Verification
- [ ] No data loss even if backend send fails
- [ ] Timeout protection prevents hanging (2 seconds)
- [ ] Recovery mechanism works on next startup
- [ ] Saved data is cleared after successful send
- [ ] No errors in console during normal operation
- [ ] Extension remains stable after multiple cycles

---

## Debugging Tips

### Check Workspace State

The session data is saved in workspace state. To inspect:

1. Open Developer Tools (Help > Toggle Developer Tools)
2. Go to Console tab
3. Look for log messages about session data

### Enable Verbose Logging

Add console.log statements to track execution:

```typescript
// In SessionManager.handleWindowClose()
console.log('Window close handler called, session state:', this.sessionState);
console.log('Session data:', sessionData);
console.log('Data saved to workspace state');
```

### Check Network Requests

1. Open Developer Tools > Network tab
2. Filter by "retrospective" or your backend URL
3. Verify API calls are made during close/recovery

### Common Issues

**Issue**: Recovery message not appearing
- **Solution**: Check if session was actually active when closed
- **Solution**: Verify workspace state has 'lastSessionData' key

**Issue**: Timeout errors
- **Solution**: Check internet connection
- **Solution**: Verify backend API is accessible

**Issue**: Data not cleared after recovery
- **Solution**: Check if backend send succeeded
- **Solution**: Verify workspace state update after send

---

## Success Criteria

The implementation is successful if:

1. ✅ Session auto-ends when VS Code closes (Requirement 22.6)
2. ✅ Session data is saved before close (Requirement 22.7)
3. ✅ Recovery mechanism works reliably
4. ✅ No data loss in any scenario
5. ✅ Timeout protection prevents hanging
6. ✅ Extension remains stable across multiple cycles
7. ✅ No errors in console during normal operation

---

## Next Steps

After completing these tests:

1. Document any issues found
2. Verify fixes for any issues
3. Update task status to complete
4. Proceed to next task (19.5: Implement pause/resume functionality)

---

## Notes

- The 2-second timeout is intentional to prevent blocking VS Code close
- Data recovery only attempts once per startup (not continuously)
- Backend send is "best effort" - local save is the primary guarantee
- Workspace state is workspace-specific (not global)
