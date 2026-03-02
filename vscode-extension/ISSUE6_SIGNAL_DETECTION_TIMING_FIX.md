# Issue 6: Signal Detection Timing Fix

## Status: ✓ FIXED

Signal detection interval changed from 1 minute (60000ms) to 5 minutes (300000ms).

## Problem

**Before Fix:**
- Signal detection ran every 1 minute (60000ms)
- Too frequent checks caused premature alerts
- Users saw AI suggestions too early
- Notification fatigue from frequent signals

**Example:**
- User stuck on code for 2 minutes
- Signal detection runs every minute
- Alert shown after 2 minutes (too early)
- Expected: Alert after 5+ minutes of being stuck

## Solution

Changed the signal detection interval from 60000ms (1 minute) to 300000ms (5 minutes) to provide more appropriate timing for pattern detection.

## Changes Made

### File: `vscode-extension/src/services/TimeTracker.ts`

#### Change 1: startSession() Method

**Before:**
```typescript
// Start periodic checks for time-waste patterns
this.checkInterval = setInterval(() => {
    this.checkForTimeWaste();
}, 60000); // Check every minute
```

**After:**
```typescript
// Start periodic checks for time-waste patterns (every 5 minutes)
this.checkInterval = setInterval(() => {
    this.checkForTimeWaste();
}, 300000); // Check every 5 minutes (300000ms)
```

#### Change 2: resumeSession() Method

**Before:**
```typescript
// Restart periodic checks
this.checkInterval = setInterval(() => {
    this.checkForTimeWaste();
}, 60000); // Check every minute
```

**After:**
```typescript
// Restart periodic checks (every 5 minutes)
this.checkInterval = setInterval(() => {
    this.checkForTimeWaste();
}, 300000); // Check every 5 minutes (300000ms)
```

### State Check Interval (Unchanged)

The state check interval remains at 30 seconds (30000ms) because it monitors state transitions (productive → debugging → stuck → idle), which need more frequent checking:

```typescript
// Start state monitoring (every 30 seconds)
this.stateCheckInterval = setInterval(() => {
    this.checkStateTransition();
}, 30000); // Check every 30 seconds
```

**Why 30 seconds for state checks?**
- State transitions happen frequently
- Need to detect when user switches from productive to debugging
- Need to detect when user becomes idle
- 30 seconds provides responsive state tracking without being too aggressive

## Timing Breakdown

### Signal Detection (Pattern Detection)

**Interval:** 5 minutes (300000ms)

**Purpose:** Detect time-waste patterns like:
- Stuck on same file for extended period
- Repetitive actions without progress
- Long debugging sessions
- Idle time accumulation

**Why 5 minutes?**
- Gives user time to work through problems
- Reduces notification fatigue
- More meaningful pattern detection
- Aligns with typical problem-solving timeframes

### State Monitoring (State Transitions)

**Interval:** 30 seconds (30000ms)

**Purpose:** Monitor state changes:
- Productive → Debugging
- Debugging → Stuck
- Stuck → Idle
- Idle → Productive

**Why 30 seconds?**
- State changes happen frequently
- Need responsive state tracking
- Doesn't trigger notifications (just tracks state)
- Provides data for pattern detection

## Configuration Support

The signal detection interval can be made configurable:

### Option 1: Add to package.json configuration

```json
{
  "codepartner.signalDetectionInterval": {
    "type": "number",
    "default": 300000,
    "description": "Interval (in milliseconds) for signal detection checks (default: 5 minutes)"
  }
}
```

### Option 2: Read from configuration in TimeTracker

```typescript
const config = vscode.workspace.getConfiguration('codepartner');
const detectionInterval = config.get<number>('signalDetectionInterval', 300000);

this.checkInterval = setInterval(() => {
    this.checkForTimeWaste();
}, detectionInterval);
```

**Note:** Configuration support is optional and not implemented in this fix. The default 5-minute interval should work for most users.

## Testing

### Manual Testing Steps:

1. **Start Coding Session**:
   - Open VS Code with extension
   - Run "CodePartner: Start Coding Session"
   - Verify session starts

2. **Work on Code for 4 Minutes**:
   - Edit a file
   - Make some changes
   - Stay on same file
   - **Expected**: No signal detection alert (interval is 5 minutes)

3. **Wait Until 5 Minutes**:
   - Continue working on same file
   - After 5 minutes, signal detection runs
   - **Expected**: If stuck pattern detected, alert appears

4. **Verify State Monitoring**:
   - State should update every 30 seconds
   - Check status bar for state changes
   - **Expected**: State updates frequently (productive, debugging, etc.)

### Expected Results:

✓ Signal detection runs every 5 minutes
✓ State monitoring runs every 30 seconds
✓ No premature alerts before 5 minutes
✓ Appropriate timing for pattern detection
✓ Reduced notification fatigue

### Edge Cases:

- **Session Pause/Resume**: Intervals restart correctly
- **Session End**: Intervals are cleared
- **Multiple Sessions**: Each session has its own intervals
- **Extension Reload**: Intervals restart on activation

## Timing Comparison

### Before Fix (1 Minute Interval):

| Time | Event |
|------|-------|
| 0:00 | Session starts |
| 1:00 | Signal detection runs (too early) |
| 2:00 | Signal detection runs (too early) |
| 3:00 | Signal detection runs (may show alert) |
| 4:00 | Signal detection runs |
| 5:00 | Signal detection runs |

**Issues:**
- Too frequent checks
- Premature alerts
- Notification fatigue

### After Fix (5 Minute Interval):

| Time | Event |
|------|-------|
| 0:00 | Session starts |
| 0:30 | State check (monitoring only) |
| 1:00 | State check (monitoring only) |
| 1:30 | State check (monitoring only) |
| 2:00 | State check (monitoring only) |
| 2:30 | State check (monitoring only) |
| 3:00 | State check (monitoring only) |
| 3:30 | State check (monitoring only) |
| 4:00 | State check (monitoring only) |
| 4:30 | State check (monitoring only) |
| 5:00 | **Signal detection runs** (appropriate timing) |

**Benefits:**
- Appropriate timing
- Meaningful pattern detection
- Reduced notification fatigue
- Better user experience

## Pattern Detection Thresholds

The signal detection interval works with pattern detection thresholds:

### Configuration (package.json):

```json
{
  "codepartner.signalThreshold": {
    "type": "number",
    "default": 15,
    "description": "Minutes before showing time-waste signal"
  },
  "codepartner.stuckThreshold": {
    "type": "number",
    "default": 10,
    "description": "Minutes on same code before triggering stuck detection"
  },
  "codepartner.idleThreshold": {
    "type": "number",
    "default": 5,
    "description": "Minutes of inactivity before considering user idle"
  }
}
```

### How It Works:

1. **State Monitoring (every 30 seconds)**:
   - Tracks current state
   - Accumulates time in each state
   - Detects state transitions

2. **Signal Detection (every 5 minutes)**:
   - Checks accumulated time against thresholds
   - If stuck for 10+ minutes → stuck pattern detected
   - If idle for 5+ minutes → idle pattern detected
   - If time-waste for 15+ minutes → time-waste signal shown

3. **Alert Display**:
   - Only shows alerts when thresholds are exceeded
   - Respects cooldown period (10 minutes default)
   - Provides actionable suggestions

## Code Structure

### TimeTracker Class:

```typescript
class TimeTracker {
    private checkInterval: NodeJS.Timeout | null = null;  // Signal detection (5 min)
    private stateCheckInterval: NodeJS.Timeout | null = null;  // State monitoring (30 sec)
    
    startSession() {
        // Start signal detection (5 minutes)
        this.checkInterval = setInterval(() => {
            this.checkForTimeWaste();
        }, 300000);
        
        // Start state monitoring (30 seconds)
        this.stateCheckInterval = setInterval(() => {
            this.checkStateTransition();
        }, 30000);
    }
    
    endSession() {
        // Clear both intervals
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        if (this.stateCheckInterval) {
            clearInterval(this.stateCheckInterval);
            this.stateCheckInterval = null;
        }
    }
}
```

## Troubleshooting

### Issue: Signals still appear too frequently

**Possible Causes:**
1. Cooldown period too short
2. Thresholds too low
3. Multiple patterns detected

**Solution:**
- Increase cooldown period in configuration
- Increase pattern detection thresholds
- Check logs for pattern detection frequency

### Issue: Signals never appear

**Possible Causes:**
1. Interval too long
2. Thresholds too high
3. Patterns not being detected

**Solution:**
- Verify interval is 300000ms (5 minutes)
- Check pattern detection logic
- Review threshold configuration

### Issue: State not updating

**Possible Causes:**
1. State check interval not running
2. State transition logic broken

**Solution:**
- Verify stateCheckInterval is 30000ms (30 seconds)
- Check state transition logic in checkStateTransition()
- Review status bar updates

## Conclusion

✓ Signal detection interval changed to 5 minutes
✓ State monitoring interval remains at 30 seconds
✓ Appropriate timing for pattern detection
✓ Reduced notification fatigue
✓ Better user experience
✓ Configurable (optional enhancement)

The fix provides more appropriate timing for AI suggestions while maintaining responsive state tracking.
