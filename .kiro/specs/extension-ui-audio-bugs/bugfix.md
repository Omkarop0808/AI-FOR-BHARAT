# Bugfix Requirements Document

## Introduction

The CodePartner VS Code extension has multiple critical UI, audio, and language-related bugs that prevent users from effectively using key features. These bugs affect the context menu, audio quality, language selection, chat interface, signal detection timing, dashboard pattern detection, and content quality.

## Bug Analysis

### Current Behavior (Defect)

**Issue 1: Context Menu Missing "Explain Selected Code" Option**

1.1 WHEN a user right-clicks on selected code in the editor THEN the context menu does not show "CodePartner: Explain Selected Code" option

1.2 WHEN a user wants to quickly access the explain feature THEN they cannot find it in the right-click context menu

**Issue 2: Audio Quality Poor and Unclear**

1.3 WHEN audio playback starts for voice explanations THEN the audio quality is poor, unclear, and sounds like "babbling"

1.4 WHEN users try to listen to voice explanations THEN the audio is not properly explaining the code issue in a clear, understandable way

**Issue 3: Language Selection Broken - Starts in English Before Switching**

1.5 WHEN a user selects Hindi (हिंदी) from the language dropdown THEN the audio starts speaking in English before switching to Hindi not proper conversion is ther also text explanation is bad and not jsut for this but other multinlugal languages to are same issue

1.6 WHEN a user selects any non-English language THEN the audio does not speak in the selected language from the very start

1.7 WHEN language is changed THEN there is a delay or incorrect language is used initially

**Issue 4: Chat Feature Not Accessible**

1.8 WHEN users want to interact with explanations THEN they cannot open a chat interface to ask follow-up questions

1.9 WHEN users want to modify the explanation style THEN there is no accessible chat section to refine the explanation

1.10 WHEN users want to request different explanation formats THEN the chat feature is not visible or not working

**Issue 5: Inline Click Not Working**

1.11 WHEN a user clicks on a line of code THEN it does not trigger an explanation

1.12 WHEN a user expects inline click to work THEN nothing happens (note: only right-click should work, but that's also broken per Issue 1)

**Issue 6: Signal Detection Timing Too Long**

1.13 WHEN signal detection runs THEN it takes too long to detect patterns (current interval is not 5 minutes)

1.14 WHEN users are stuck or exhibiting patterns THEN they don't see AI suggestions frequently enough

1.15 WHEN the detection interval is too long THEN users miss timely assistance

**Issue 7: Dashboard Pattern Detection Lacks Actionable Fixes**

1.16 WHEN patterns are detected and shown in the dashboard THEN it only shows explanation text without actionable fix suggestions

1.17 WHEN users see pattern detection results THEN there is no voice explanation for the fixes

1.18 WHEN users need to understand how to fix detected patterns THEN they only get text without both text and voice guidance

**Issue 8: Repetitive Explanation Text**

1.19 WHEN explanation text is displayed THEN it shows repeated phrases like "Hey! Let me explain this issue:" multiple times

1.20 WHEN users read explanations THEN they see duplicate or repetitive content that reduces clarity

**Issue 9: Audio Player Test Content Not Proper**

1.21 WHEN the audio player test command is run THEN it shows test content instead of actual code explanations

1.22 WHEN users test the audio player THEN the content is not representative of real code explanation scenarios

### Expected Behavior (Correct)

**Issue 1: Context Menu Should Show "Explain Selected Code" Option**

2.1 WHEN a user right-clicks on selected code in the editor THEN the context menu SHALL display "CodePartner: Explain Selected Code" option

2.2 WHEN a user clicks the context menu option THEN the system SHALL trigger the explain selected code command and show the AudioPlayer with explanation

2.3 WHEN the context menu is shown THEN the option SHALL only appear when code is selected (using "editorHasSelection" context)

**Issue 2: Audio Quality Should Be Clear and High Quality**

2.4 WHEN audio playback starts for voice explanations THEN the audio SHALL be clear, natural-sounding, and high quality

2.5 WHEN users listen to voice explanations THEN the audio SHALL properly explain the code issue, fix, and best practices in an understandable way

2.6 WHEN the Voice Explainer Lambda generates audio THEN it SHALL use appropriate TTS settings for clarity and natural speech

**Issue 3: Language Selection Should Work From the Start**

2.7 WHEN a user selects Hindi (हिंदी) from the language dropdown THEN the audio SHALL speak in Hindi from the very first word

2.8 WHEN a user selects any language THEN the system SHALL regenerate the explanation in that language before playing audio

2.9 WHEN language is changed THEN the system SHALL wait for the new language audio to be generated before starting playback

2.10 WHEN the AudioPlayer loads THEN it SHALL use the saved language preference from the start

**Issue 4: Chat Feature Should Be Accessible**

2.11 WHEN the AudioPlayer webview is displayed THEN the chat section SHALL be visible and accessible

2.12 WHEN users type a question in the chat input THEN the system SHALL send the query to the backend for refinement

2.13 WHEN users click "Refine Explanation" button THEN the system SHALL regenerate both text and voice explanations based on the user's query

2.14 WHEN the chat section is displayed THEN it SHALL include a textarea for input and a button to submit refinement requests

**Issue 5: Inline Click Should Not Work (Only Right-Click)**

2.15 WHEN a user clicks on a line of code (single click) THEN the system SHALL NOT trigger an explanation

2.16 WHEN a user right-clicks on selected code THEN the system SHALL show the context menu with "Explain Selected Code" option

2.17 WHEN the explain feature is triggered THEN it SHALL only work through the context menu or command palette, not inline clicks

**Issue 6: Signal Detection Should Run Every 5 Minutes**

2.18 WHEN signal detection is active THEN it SHALL run every 5 minutes to detect patterns

2.19 WHEN users are stuck or exhibiting patterns THEN they SHALL see AI suggestions within 5 minutes

2.20 WHEN the detection interval is set THEN it SHALL be configurable but default to 5 minutes (300000 milliseconds)

**Issue 7: Dashboard Pattern Detection Should Show Actionable Fixes with Voice**

2.21 WHEN patterns are detected and shown in the dashboard THEN the system SHALL display both explanation text AND actionable fix suggestions

2.22 WHEN users see pattern detection results THEN the system SHALL provide voice explanation for the fixes using the AudioPlayer

2.23 WHEN users click on a detected pattern THEN the system SHALL show a detailed panel with:
   - Pattern description
   - Why it's a problem
   - Actionable fix suggestions (step-by-step)
   - Code examples
   - Voice explanation option

2.24 WHEN the fix suggestions are displayed THEN they SHALL include both text and voice guidance

**Issue 8: Explanation Text Should Not Be Repetitive**

2.25 WHEN explanation text is generated THEN it SHALL NOT contain repeated phrases like "Hey! Let me explain this issue:"

2.26 WHEN the backend generates explanations THEN it SHALL ensure unique, non-repetitive content

2.27 WHEN text is formatted for display THEN the system SHALL remove any duplicate sections or phrases

**Issue 9: Audio Player Test Content Should Be Proper**

2.28 WHEN the audio player test command is run THEN it SHALL show realistic code explanation content

2.29 WHEN users test the audio player THEN the content SHALL demonstrate actual code explanation scenarios with:
   - Code snippet
   - Problem description
   - Solution explanation
   - Best practices

2.30 WHEN the test is executed THEN it SHALL use a real code example (e.g., a function with a bug) instead of generic test text

### Unchanged Behavior (Regression Prevention)

**AudioPlayer Core Functionality**

3.1 WHEN the AudioPlayer is shown THEN the system SHALL CONTINUE TO display text explanation immediately while audio loads in background

3.2 WHEN language dropdown is displayed THEN the system SHALL CONTINUE TO show all supported languages (English, Hindi, Tamil, Telugu)

3.3 WHEN audio playback controls are used THEN the system SHALL CONTINUE TO provide Play, Pause, and Replay buttons with progress bar

3.4 WHEN format selector is used THEN the system SHALL CONTINUE TO allow users to choose between "Both Text & Voice", "Text Only", and "Voice Only"

3.5 WHEN style selector is used THEN the system SHALL CONTINUE TO allow users to choose between Teacher Mode, Expert Mode, and Simple Language

**Context Menu and Commands**

3.6 WHEN the command palette is opened THEN the system SHALL CONTINUE TO show all CodePartner commands

3.7 WHEN "CodePartner: Test Audio Player" command is run THEN the system SHALL CONTINUE TO open the AudioPlayer (with improved content)

3.8 WHEN commands are registered THEN the system SHALL CONTINUE TO register all extension commands correctly

**Session Management**

3.9 WHEN a session is active THEN the system SHALL CONTINUE TO track time, file changes, and patterns

3.10 WHEN session ends THEN the system SHALL CONTINUE TO show retrospective data

3.11 WHEN signal detection runs THEN the system SHALL CONTINUE TO detect stuck patterns, idle time, and repetitive actions

**Production Risk Alerts**

3.12 WHEN production risks are detected THEN the system SHALL CONTINUE TO display risk summary with severity counts

3.13 WHEN "Learn More" button is clicked THEN the system SHALL CONTINUE TO open YouTube tutorials or Google documentation

3.14 WHEN fix details are shown THEN the system SHALL CONTINUE TO display problem, solution, code examples, and best practices

**Extension Activation**

3.15 WHEN the extension activates THEN the system SHALL CONTINUE TO initialize all services in correct order

3.16 WHEN the extension is first loaded THEN the system SHALL CONTINUE TO show "CodePartner Guardian activated!" message

3.17 WHEN the status bar is updated THEN the system SHALL CONTINUE TO show session duration and current state

**Feedback System**

3.18 WHEN users submit feedback THEN the system SHALL CONTINUE TO send feedback to the backend API

3.19 WHEN feedback is submitted THEN the system SHALL CONTINUE TO show "Thank you for your feedback!" message

3.20 WHEN feedback buttons are clicked THEN the system SHALL CONTINUE TO hide buttons and show confirmation message
