# Audio Player - Quick Manual Test Guide

## Quick Start

1. **Open VS Code Extension Project**
   ```bash
   cd vscode-extension
   code .
   ```

2. **Launch Extension Development Host**
   - Press `F5` in VS Code
   - A new VS Code window will open with the extension loaded

3. **Run Test Command**
   - In the new window, press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
   - Type: `CodePartner: Test Audio Player`
   - Press Enter

## What to Verify

### ✅ Checkpoint 1: Text Displays Immediately
- [ ] Text explanation appears within 1 second
- [ ] Text is readable and well-formatted
- [ ] Code examples are visible (if any)
- [ ] No blank screen or long loading

### ✅ Checkpoint 2: Language Selection
- [ ] Dropdown shows 4 languages:
  - English
  - Hindi (हिंदी)
  - Tamil (தமிழ்)
  - Telugu (తెలుగు)
- [ ] Can select each language
- [ ] Language preference is saved

### ✅ Checkpoint 3: Audio Player UI
- [ ] Audio player section is visible
- [ ] Three buttons present:
  - ▶️ Play
  - ⏸️ Pause
  - 🔄 Replay
- [ ] Progress bar is visible
- [ ] Time display shows (0:00 / X:XX)

### ✅ Checkpoint 4: Feedback Section
- [ ] Feedback section visible at bottom
- [ ] Two buttons present:
  - 👍 Yes
  - 👎 No
- [ ] Question: "Was this helpful?"

### ✅ Checkpoint 5: Error Handling (Optional)
To test error handling:
1. Disconnect internet
2. Run the test command
3. Verify:
   - [ ] Text still displays
   - [ ] Error message shown for audio
   - [ ] No crash

## Expected Result

You should see a webview panel with:

```
┌─────────────────────────────────────────┐
│ 🎧 Voice Explanation                    │
├─────────────────────────────────────────┤
│ Language: [English ▼]                   │
├─────────────────────────────────────────┤
│ 📝 Explanation                          │
│                                         │
│ Hey! Let me explain this concept...    │
│ [Text content here]                     │
│                                         │
│ ```javascript                           │
│ // Code example                         │
│ ```                                     │
├─────────────────────────────────────────┤
│ 🔊 Audio Playback                       │
│ [▶️ Play] [⏸️ Pause] [🔄 Replay]        │
│ [████████░░░░░░░░░░░░] 0:15 / 1:30     │
├─────────────────────────────────────────┤
│ 💬 Was this helpful?                    │
│ [👍 Yes] [👎 No]                        │
└─────────────────────────────────────────┘
```

## Testing with Backend (Optional)

If backend is deployed and accessible:

1. **Test Audio Playback**
   - Click ▶️ Play button
   - Verify audio plays
   - Progress bar should move
   - Time should update

2. **Test Language Switching**
   - Select Hindi from dropdown
   - Wait for audio to load
   - Click Play
   - Verify audio is in Hindi

3. **Test Feedback**
   - Click 👍 Yes or 👎 No
   - Verify "Thank you for your feedback!" message appears

## Troubleshooting

### Extension doesn't load
- Run `npm install` in vscode-extension folder
- Run `npm run compile`
- Restart VS Code

### Command not found
- Check package.json has the command registered
- Reload the Extension Development Host window

### Webview doesn't open
- Check console for errors (Help > Toggle Developer Tools)
- Verify AudioPlayer.ts is compiled (check out/ folder)

### Audio doesn't play
- This is expected if backend is not deployed
- Text should still display correctly
- Error message should appear for audio

## Success Criteria

✅ **All checkpoints passed** = Audio Player is working correctly

The component is designed to work with or without backend:
- **Without backend:** Text displays, audio shows error (expected)
- **With backend:** Text displays + audio plays

## Quick Test (30 seconds)

1. Press F5
2. Ctrl+Shift+P → "CodePartner: Test Audio Player"
3. Verify text appears immediately
4. Verify UI looks correct
5. Done! ✅

## Full Test (5 minutes)

1. Test text display speed
2. Test all 4 languages
3. Test audio controls (if backend available)
4. Test feedback buttons
5. Test error handling (disconnect network)
6. Done! ✅

---

**Need help?** See detailed guide: `AUDIO_PLAYER_TEST_GUIDE.md`
