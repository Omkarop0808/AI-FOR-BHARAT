# Bug Condition Exploration Tests - Documentation

## Overview

This document describes the bug condition exploration tests created for the Voice Explanation feature. These tests are designed to **FAIL on unfixed code** to confirm that the seven identified bugs exist.

## Test File

**Location**: `backend/test_voice_explainer_bug_exploration.py`

**Purpose**: Surface counterexamples that demonstrate all seven bugs exist before implementing fixes.

## How to Run

```bash
cd backend
python test_voice_explainer_bug_exploration.py
```

Or use the batch file:
```bash
cd backend
run_bug_exploration_tests.bat
```

## Test Coverage

### Bug 1: Text Truncation Test

**Validates**: Requirements 2.1

**Test Strategy**:
- Generates explanation for a complex function (100+ lines of code)
- Requests detailed explanation with examples, best practices, and use cases
- Measures word count and character count of the response
- **Expected Failure**: Explanation truncated to ~500-750 words due to `max_tokens=1000` limit

**Bug Condition**:
```python
if word_count < 800:
    # BUG CONFIRMED: Text is truncated
    # Root cause: max_tokens set to 1000 (too low)
```

**Counterexample**: "Explanation of calculateComplexMetrics() shows only 2 of 5 paragraphs, ~600 words instead of expected 1000+"

---

### Bug 2: Raw Context Display Test

**Validates**: Requirements 2.2

**Test Strategy**:
- Provides code context (selected_code, file_path, function_name, line_numbers)
- Checks if explanation analyzes the context or just shows raw code
- Looks for context-aware phrases like "This function is part of...", "In the context of..."
- **Expected Failure**: Shows raw code without contextual analysis

**Bug Condition**:
```python
has_context_analysis = "file" in explanation and "login.py" in explanation
shows_raw_code = "def authenticate(username, password)" in explanation

if not has_context_analysis or shows_raw_code:
    # BUG CONFIRMED: Context not analyzed
    # Root cause: Prompt doesn't request context analysis
```

**Counterexample**: "Context shows 'def authenticate(username, password): return db.query(username, password)' instead of 'This function handles authentication in the login module...'"

---

### Bug 3: Hindi Language Not Working Test

**Validates**: Requirements 2.3

**Test Strategy**:
- Requests explanation with `language="hindi"`
- Checks for Devanagari script (Unicode range \u0900-\u097F)
- Checks for English words that shouldn't be present
- **Expected Failure**: Explanation remains in English despite Hindi selection

**Bug Condition**:
```python
has_devanagari = bool(re.search(r'[\u0900-\u097F]', explanation))
has_english = any(word in explanation.lower() for word in ['explain', 'function', 'code'])

if not has_devanagari and has_english:
    # BUG CONFIRMED: Hindi not working
    # Root cause: Prompt doesn't specify language translation
```

**Counterexample**: "Selected Hindi but got 'This function calculates...' instead of Hindi text with Devanagari script"

---

### Bug 4: Explanation Style Not Differentiating Test

**Validates**: Requirements 2.4

**Test Strategy**:
- Generates two explanations for the same code: Teacher mode and Expert mode
- Compares word counts and content style
- Expert mode should be ~40% shorter and more technical
- **Expected Failure**: Both modes produce similar length and style

**Bug Condition**:
```python
teacher_words = len(teacher_text.split())
expert_words = len(expert_text.split())
expected_expert_max = teacher_words * 0.6

if expert_words > expected_expert_max:
    # BUG CONFIRMED: Style not differentiating
    # Root cause: Style parameter not used in prompt
```

**Counterexample**: "Teacher: 800 words, Expert: 750 words (should be ~300 words for expert mode)"

---

### Bug 5: Audio Quality Issues Test

**Validates**: Requirements 2.5

**Test Strategy**:
- Generates audio and checks the handler.py code for configuration
- Looks for neural engine usage
- Checks SSML prosody settings (rate, breaks, emphasis)
- **Expected Failure**: Uses 'medium' rate without breaks or emphasis

**Bug Condition**:
```python
has_slow_rate = "rate=\"slow\"" in handler_code
has_breaks = "<break time=" in handler_code
has_emphasis = "<emphasis" in handler_code

if not has_slow_rate or not has_breaks:
    # BUG CONFIRMED: Audio quality not optimal
    # Root cause: SSML prosody uses 'medium' rate, no breaks
```

**Counterexample**: "Audio engine: neural (good), rate: medium (too fast), no breaks or emphasis"

---

### Bug 6: Chat Functionality Test

**Validates**: Requirements 2.6

**Test Strategy**:
- Generates initial explanation
- Simulates refinement request with user query
- Checks if refinement acknowledges the query and preserves context
- **Expected Failure**: Refinement doesn't acknowledge user query (treated as new explanation)

**Bug Condition**:
```python
acknowledges_query = any(word in refined_explanation.lower() 
                        for word in ['simpler', 'simple', 'example'])
preserves_context = any(word in refined_explanation.lower() 
                       for word in ['fetchdata', 'async', 'await'])

if not acknowledges_query:
    # BUG CONFIRMED: Chat functionality missing
    # Root cause: Backend treats refinement as new explanation
```

**Counterexample**: "Refinement request 'Can you explain with a simpler example?' generates new explanation without acknowledging the query"

**Note**: This test primarily checks backend behavior. The frontend chat interface (getChatSection, handleRefineExplanation) needs separate testing.

---

### Bug 7: UI Readability Test

**Validates**: Requirements 2.7

**Test Strategy**:
- Reads AudioPlayer.ts source code
- Extracts CSS values for line-height, font-size, and color contrast
- Checks against readability thresholds (line-height >= 1.8, font-size >= 15px)
- **Expected Failure**: line-height 1.6, font-size 14px (below thresholds)

**Bug Condition**:
```python
line_height = float(line_height_match.group(1))
font_size = int(font_size_match.group(1))

if line_height < 1.8 or font_size < 15:
    # BUG CONFIRMED: UI readability below thresholds
    # Root cause: CSS values too small for comfortable reading
```

**Counterexample**: "line-height: 1.6 (should be >= 1.8), font-size: 14px (should be >= 15px)"

---

## Expected Test Results

### On Unfixed Code (Current State)

All 7 tests should **FAIL**, confirming the bugs exist:

```
❌ Bug 1 - Text Truncation: Only 600 words, expected 1000+
❌ Bug 2 - Raw Context: Context not analyzed, shows raw code
❌ Bug 3 - Hindi Language: Explanation in English, not Hindi
❌ Bug 4 - Style Differentiation: Expert 750 words, should be <480
❌ Bug 5 - Audio Quality: Prosody not optimal (no slow rate or breaks)
❌ Bug 6 - Chat Functionality: Refinement doesn't acknowledge query
❌ Bug 7 - UI Readability: line-height 1.6 < 1.8, font-size 14px < 15px
```

### After Implementing Fixes

All 7 tests should **PASS**, confirming the bugs are fixed:

```
✅ Bug 1 - Text Truncation: Got 1200 words (complete explanation)
✅ Bug 2 - Raw Context: Context properly analyzed
✅ Bug 3 - Hindi Language: Explanation in Hindi with Devanagari script
✅ Bug 4 - Style Differentiation: Expert 300 words, Teacher 800 words
✅ Bug 5 - Audio Quality: Neural engine with slow rate and breaks
✅ Bug 6 - Chat Functionality: Refinement acknowledges query
✅ Bug 7 - UI Readability: line-height 1.8, font-size 15px
```

## Test Methodology

This follows the **Bug Condition Exploration** methodology from the bugfix workflow:

1. **Write tests BEFORE fixing** - Tests encode expected behavior
2. **Tests MUST FAIL on unfixed code** - Failures confirm bugs exist
3. **Document counterexamples** - Specific failing cases for each bug
4. **DO NOT fix tests or code** - Let them fail to surface the bugs
5. **Re-run after fixes** - Same tests should pass after implementation

## Integration with Bugfix Workflow

These tests are part of **Task 1** in the bugfix workflow:

- **Task 1**: Write bug condition exploration tests (BEFORE implementing fixes)
  - Tests MUST FAIL on unfixed code
  - Document counterexamples
  - DO NOT attempt to fix when they fail

- **Task 2**: Write preservation property tests
  - Tests existing functionality that must remain unchanged

- **Task 3**: Implement fixes for all seven bugs
  - Fix backend (handler.py)
  - Fix frontend (AudioPlayer.ts)

- **Task 3.12**: Re-run exploration tests to verify fixes
  - Same tests from Task 1 should now PASS

## Running Tests Manually

If you need to test individual bugs:

```python
# Test Bug 1 only
python -c "from test_voice_explainer_bug_exploration import *; # Run Bug 1 section"

# Test Bug 3 (Hindi) only
python -c "from test_voice_explainer_bug_exploration import *; # Run Bug 3 section"
```

## Troubleshooting

### Path Issues

If you encounter path issues with spaces in directory names:

```bash
# Use the batch file
cd backend
run_bug_exploration_tests.bat

# Or use quotes
python "c:\dev\ai for bharat\backend\test_voice_explainer_bug_exploration.py"
```

### Import Errors

Make sure you're in the backend directory:

```bash
cd backend
python test_voice_explainer_bug_exploration.py
```

### AWS Credentials

Tests require AWS credentials for Bedrock and Polly:

```bash
# Set environment variables
set AWS_ACCESS_KEY_ID=your_key
set AWS_SECRET_ACCESS_KEY=your_secret
set AWS_REGION=ap-south-1
```

## Next Steps

1. **Run the tests** to confirm bugs exist
2. **Document counterexamples** from test output
3. **Proceed to Task 2** - Write preservation tests
4. **Implement fixes** in Task 3
5. **Re-run tests** to verify fixes work

## Summary

These bug exploration tests provide:

- ✅ Concrete failing examples for each bug
- ✅ Root cause analysis for each bug
- ✅ Measurable success criteria (word counts, CSS values, etc.)
- ✅ Automated verification of bug conditions
- ✅ Foundation for fix validation (re-run after fixes)

The tests are designed to fail on unfixed code, confirming the bugs exist and providing clear evidence for the fixes needed.
