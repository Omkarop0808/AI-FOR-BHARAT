"""
Bug Condition Exploration Tests for Voice Explainer
These tests MUST FAIL on unfixed code to confirm the bugs exist.

Tests all seven bugs:
1. Text truncation - long explanations get cut off
2. Raw context display - shows code instead of analysis
3. Hindi language not working - stays in English
4. Explanation style not differentiating - expert mode same as teacher mode
5. Audio quality issues - too fast, standard engine instead of neural
6. Chat functionality broken - interface missing or refinement doesn't work
7. UI readability - line-height too small, font-size too small, poor contrast

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7**
"""

import json
import sys
import os
import re

# Add the function directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'functions', 'voice_explainer'))

from handler import lambda_handler, generate_text_explanation, generate_audio

print("=" * 80)
print("🐛 BUG CONDITION EXPLORATION TESTS - Voice Explainer")
print("=" * 80)
print("\n⚠️  CRITICAL: These tests MUST FAIL on unfixed code")
print("   Failures confirm the bugs exist and need fixing")
print("=" * 80)

# Track test results
test_results = []

def log_test_result(test_name: str, passed: bool, details: str = ""):
    """Log test result for summary"""
    test_results.append({
        'test': test_name,
        'passed': passed,
        'details': details
    })
    

# ============================================================================
# Bug 1: Text Truncation Test
# ============================================================================
print("\n\n📝 Bug 1: Text Truncation Test")
print("-" * 80)
print("Testing: Long explanations (1000+ words) should display completely")
print("Expected on UNFIXED code: Text is truncated after ~500 words")

try:
    # Create a complex function that should generate a long explanation
    complex_code = """
    def calculateComplexMetrics(data, config):
        # This function performs multiple complex operations:
        # 1. Data validation and sanitization
        # 2. Statistical analysis with multiple algorithms
        # 3. Machine learning predictions
        # 4. Result aggregation and formatting
        # 5. Error handling and logging
        # It processes large datasets and applies various transformations
        # including normalization, feature extraction, and model inference.
        # The function also handles edge cases, validates inputs,
        # manages memory efficiently, and provides detailed error messages.
        pass
    """
    
    test_event = {
        "user_id": "test-bug1",
        "session_id": "bug1-truncation",
        "text": f"Explain this complex function in detail with examples, best practices, common pitfalls, and real-world use cases: {complex_code}",
        "language": "english",
        "context": {
            "skill_level": "beginner",
            "topic": "complex function analysis"
        }
    }
    
    response = lambda_handler(test_event, None)
    body = json.loads(response['body'])
    
    if body.get('success') and body.get('text_explanation'):
        explanation = body['text_explanation']
        word_count = len(explanation.split())
        char_count = len(explanation)
        
        print(f"\n📊 Explanation Metrics:")
        print(f"   Word count: {word_count}")
        print(f"   Character count: {char_count}")
        print(f"   First 200 chars: {explanation[:200]}...")
        
        # Bug condition: Explanation should be long (1000+ words) but might be truncated
        # Check if max_tokens is too low (1000 tokens ≈ 750 words)
        if word_count < 800:
            print(f"\n❌ BUG CONFIRMED: Text appears truncated!")
            print(f"   Expected: 1000+ words for complex explanation")
            print(f"   Actual: {word_count} words")
            print(f"   Root cause: max_tokens likely set to 1000 (too low)")
            log_test_result("Bug 1 - Text Truncation", False, f"Only {word_count} words, expected 1000+")
        else:
            print(f"\n⚠️  UNEXPECTED: Text is NOT truncated (bug may be fixed)")
            print(f"   Got {word_count} words (expected truncation)")
            log_test_result("Bug 1 - Text Truncation", True, f"Got {word_count} words (bug not reproduced)")
    else:
        print(f"\n❌ Test failed to generate explanation")
        log_test_result("Bug 1 - Text Truncation", False, "Failed to generate explanation")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 1 - Text Truncation", False, f"Error: {str(e)}")


# ============================================================================
# Bug 2: Raw Context Display Test
# ============================================================================
print("\n\n📝 Bug 2: Raw Context Display Test")
print("-" * 80)
print("Testing: Code context should be analyzed, not displayed as raw code")
print("Expected on UNFIXED code: Shows raw code without explanation")

try:
    test_event = {
        "user_id": "test-bug2",
        "session_id": "bug2-context",
        "text": "Explain this authentication function",
        "language": "english",
        "context": {
            "skill_level": "intermediate",
            "topic": "authentication",
            "selected_code": "def authenticate(username, password): return db.query(username, password)",
            "file_path": "src/auth/login.py",
            "function_name": "authenticate",
            "line_numbers": {"start": 45, "end": 47}
        }
    }
    
    response = lambda_handler(test_event, None)
    body = json.loads(response['body'])
    
    if body.get('success') and body.get('text_explanation'):
        explanation = body['text_explanation']
        
        print(f"\n📊 Context Analysis Check:")
        print(f"   Explanation length: {len(explanation)} chars")
        print(f"   First 300 chars: {explanation[:300]}...")
        
        # Check if explanation mentions context analysis
        has_context_analysis = any([
            "file" in explanation.lower() and "login.py" in explanation.lower(),
            "function" in explanation.lower() and "authenticate" in explanation.lower(),
            "context" in explanation.lower(),
            "surrounding" in explanation.lower(),
            "module" in explanation.lower() and "auth" in explanation.lower()
        ])
        
        # Check if it just shows raw code
        shows_raw_code = "def authenticate(username, password)" in explanation
        
        if not has_context_analysis or shows_raw_code:
            print(f"\n❌ BUG CONFIRMED: Context not properly analyzed!")
            print(f"   Has context analysis: {has_context_analysis}")
            print(f"   Shows raw code: {shows_raw_code}")
            print(f"   Root cause: Prompt doesn't request context analysis")
            log_test_result("Bug 2 - Raw Context", False, "Context not analyzed, shows raw code")
        else:
            print(f"\n⚠️  UNEXPECTED: Context IS analyzed (bug may be fixed)")
            log_test_result("Bug 2 - Raw Context", True, "Context properly analyzed (bug not reproduced)")
    else:
        print(f"\n❌ Test failed to generate explanation")
        log_test_result("Bug 2 - Raw Context", False, "Failed to generate explanation")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 2 - Raw Context", False, f"Error: {str(e)}")


# ============================================================================
# Bug 3: Hindi Language Test
# ============================================================================
print("\n\n📝 Bug 3: Hindi Language Not Working Test")
print("-" * 80)
print("Testing: Hindi selection should produce Hindi explanation")
print("Expected on UNFIXED code: Explanation remains in English")

try:
    test_event = {
        "user_id": "test-bug3",
        "session_id": "bug3-hindi",
        "text": "Explain SQL injection vulnerability",
        "language": "hindi",
        "context": {
            "skill_level": "beginner",
            "topic": "SQL injection"
        }
    }
    
    response = lambda_handler(test_event, None)
    body = json.loads(response['body'])
    
    if body.get('success') and body.get('text_explanation'):
        explanation = body['text_explanation']
        
        print(f"\n📊 Language Check:")
        print(f"   Requested language: hindi")
        print(f"   Explanation length: {len(explanation)} chars")
        print(f"   First 200 chars: {explanation[:200]}...")
        
        # Check for Devanagari script (Hindi characters)
        has_devanagari = bool(re.search(r'[\u0900-\u097F]', explanation))
        
        # Check for common English words that shouldn't be there
        has_english = any(word in explanation.lower() for word in [
            'explain', 'function', 'code', 'injection', 'vulnerability',
            'database', 'query', 'security'
        ])
        
        print(f"   Has Devanagari script: {has_devanagari}")
        print(f"   Has English words: {has_english}")
        
        if not has_devanagari and has_english:
            print(f"\n❌ BUG CONFIRMED: Hindi not working!")
            print(f"   Expected: Hindi text with Devanagari script")
            print(f"   Actual: English text")
            print(f"   Root cause: Prompt doesn't specify language translation")
            log_test_result("Bug 3 - Hindi Language", False, "Explanation in English, not Hindi")
        else:
            print(f"\n⚠️  UNEXPECTED: Hindi IS working (bug may be fixed)")
            log_test_result("Bug 3 - Hindi Language", True, "Hindi working (bug not reproduced)")
    else:
        print(f"\n❌ Test failed to generate explanation")
        log_test_result("Bug 3 - Hindi Language", False, "Failed to generate explanation")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 3 - Hindi Language", False, f"Error: {str(e)}")


# ============================================================================
# Bug 4: Explanation Style Not Working Test
# ============================================================================
print("\n\n📝 Bug 4: Explanation Style Not Differentiating Test")
print("-" * 80)
print("Testing: Expert mode should be concise and technical vs Teacher mode")
print("Expected on UNFIXED code: Both modes produce similar length/style")

try:
    # Generate Teacher mode explanation
    test_teacher = {
        "user_id": "test-bug4-teacher",
        "session_id": "bug4-teacher",
        "text": "Explain N+1 query problem",
        "language": "english",
        "context": {
            "skill_level": "beginner",
            "topic": "N+1 query",
            "style": "teacher"
        }
    }
    
    response_teacher = lambda_handler(test_teacher, None)
    body_teacher = json.loads(response_teacher['body'])
    
    # Generate Expert mode explanation
    test_expert = {
        "user_id": "test-bug4-expert",
        "session_id": "bug4-expert",
        "text": "Explain N+1 query problem",
        "language": "english",
        "context": {
            "skill_level": "advanced",
            "topic": "N+1 query",
            "style": "expert"
        }
    }
    
    response_expert = lambda_handler(test_expert, None)
    body_expert = json.loads(response_expert['body'])
    
    if body_teacher.get('success') and body_expert.get('success'):
        teacher_text = body_teacher['text_explanation']
        expert_text = body_expert['text_explanation']
        
        teacher_words = len(teacher_text.split())
        expert_words = len(expert_text.split())
        
        print(f"\n📊 Style Comparison:")
        print(f"   Teacher mode: {teacher_words} words")
        print(f"   Expert mode: {expert_words} words")
        print(f"   Difference: {abs(teacher_words - expert_words)} words")
        print(f"\n   Teacher preview: {teacher_text[:150]}...")
        print(f"\n   Expert preview: {expert_text[:150]}...")
        
        # Expert mode should be significantly shorter (at least 40% shorter)
        expected_expert_max = teacher_words * 0.6
        
        if expert_words > expected_expert_max:
            print(f"\n❌ BUG CONFIRMED: Style not differentiating!")
            print(f"   Expected expert mode: <{int(expected_expert_max)} words (40% shorter)")
            print(f"   Actual expert mode: {expert_words} words")
            print(f"   Root cause: Style parameter not used in prompt")
            log_test_result("Bug 4 - Style Differentiation", False, 
                          f"Expert {expert_words} words, should be <{int(expected_expert_max)}")
        else:
            print(f"\n⚠️  UNEXPECTED: Style IS differentiating (bug may be fixed)")
            log_test_result("Bug 4 - Style Differentiation", True, "Style working (bug not reproduced)")
    else:
        print(f"\n❌ Test failed to generate explanations")
        log_test_result("Bug 4 - Style Differentiation", False, "Failed to generate explanations")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 4 - Style Differentiation", False, f"Error: {str(e)}")


# ============================================================================
# Bug 5: Audio Quality Issues Test
# ============================================================================
print("\n\n📝 Bug 5: Audio Quality Issues Test")
print("-" * 80)
print("Testing: Audio should use neural engine with optimal prosody")
print("Expected on UNFIXED code: Uses standard engine or suboptimal prosody")

try:
    # Test audio generation directly
    test_text = "This is a test explanation for audio quality"
    
    # Check the generate_audio function
    audio_result = generate_audio(test_text, "english", "bug5-audio-test")
    
    if audio_result.get('success'):
        print(f"\n📊 Audio Generation Check:")
        print(f"   Success: {audio_result['success']}")
        print(f"   Audio URL: {audio_result['audio_url'][:80]}...")
        
        # Read the handler.py to check engine configuration
        handler_path = os.path.join(os.path.dirname(__file__), 'functions', 'voice_explainer', 'handler.py')
        with open(handler_path, 'r', encoding='utf-8') as f:
            handler_code = f.read()
        
        # Check if neural engine is used
        uses_neural = "'engine': 'neural'" in handler_code or '"engine": "neural"' in handler_code
        
        # Check SSML prosody settings
        has_slow_rate = "rate=\"slow\"" in handler_code or "rate='slow'" in handler_code
        has_breaks = "<break time=" in handler_code
        has_emphasis = "<emphasis" in handler_code
        
        print(f"   Uses neural engine: {uses_neural}")
        print(f"   Has slow rate: {has_slow_rate}")
        print(f"   Has breaks: {has_breaks}")
        print(f"   Has emphasis: {has_emphasis}")
        
        # Bug condition: Should use neural but might use standard, or prosody not optimal
        if not has_slow_rate or not has_breaks:
            print(f"\n❌ BUG CONFIRMED: Audio quality not optimal!")
            print(f"   Expected: Neural engine with slow rate and breaks")
            print(f"   Actual: Missing optimal prosody settings")
            print(f"   Root cause: SSML prosody uses 'medium' rate, no breaks")
            log_test_result("Bug 5 - Audio Quality", False, "Prosody not optimal (no slow rate or breaks)")
        else:
            print(f"\n⚠️  UNEXPECTED: Audio quality IS optimal (bug may be fixed)")
            log_test_result("Bug 5 - Audio Quality", True, "Audio quality optimal (bug not reproduced)")
    else:
        print(f"\n❌ Audio generation failed: {audio_result.get('error')}")
        log_test_result("Bug 5 - Audio Quality", False, f"Audio generation failed: {audio_result.get('error')}")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 5 - Audio Quality", False, f"Error: {str(e)}")


# ============================================================================
# Bug 6: Chat Functionality Test (Backend)
# ============================================================================
print("\n\n📝 Bug 6: Chat Functionality Test")
print("-" * 80)
print("Testing: Chat refinement should work with context preservation")
print("Expected on UNFIXED code: Refinement doesn't preserve context")

try:
    # First, generate initial explanation
    initial_event = {
        "user_id": "test-bug6",
        "session_id": "bug6-chat",
        "text": "Explain async/await in JavaScript",
        "language": "english",
        "context": {
            "skill_level": "intermediate",
            "topic": "async/await",
            "selected_code": "async function fetchData() { const result = await api.get(); }",
            "file_path": "src/api/client.js"
        }
    }
    
    response = lambda_handler(initial_event, None)
    body = json.loads(response['body'])
    
    if body.get('success'):
        initial_explanation = body['text_explanation']
        
        # Now test refinement (simulating chat)
        refinement_event = {
            "user_id": "test-bug6",
            "session_id": "bug6-chat",
            "text": "Can you explain this with a simpler example?",
            "language": "english",
            "context": {
                "skill_level": "beginner",
                "topic": "async/await",
                "original_explanation": initial_explanation,
                "user_query": "Can you explain this with a simpler example?",
                "selected_code": "async function fetchData() { const result = await api.get(); }",
                "file_path": "src/api/client.js"
            }
        }
        
        refinement_response = lambda_handler(refinement_event, None)
        refinement_body = json.loads(refinement_response['body'])
        
        if refinement_body.get('success'):
            refined_explanation = refinement_body['text_explanation']
            
            print(f"\n📊 Chat Refinement Check:")
            print(f"   Initial explanation: {len(initial_explanation)} chars")
            print(f"   Refined explanation: {len(refined_explanation)} chars")
            print(f"   Refined preview: {refined_explanation[:200]}...")
            
            # Check if refinement acknowledges the user query
            acknowledges_query = any(word in refined_explanation.lower() for word in [
                'simpler', 'simple', 'example', 'easier'
            ])
            
            # Check if context is preserved (mentions the code)
            preserves_context = any(word in refined_explanation.lower() for word in [
                'fetchdata', 'async', 'await', 'api'
            ])
            
            print(f"   Acknowledges query: {acknowledges_query}")
            print(f"   Preserves context: {preserves_context}")
            
            # Note: Backend doesn't have explicit chat refinement logic
            # This test checks if the system can handle refinement requests
            if not acknowledges_query:
                print(f"\n⚠️  NOTE: Refinement doesn't acknowledge user query")
                print(f"   This is expected - backend treats it as new explanation")
                print(f"   Frontend chat interface may be missing")
                log_test_result("Bug 6 - Chat Functionality", False, 
                              "Refinement doesn't acknowledge query (chat may be missing)")
            else:
                print(f"\n✅ Refinement working")
                log_test_result("Bug 6 - Chat Functionality", True, "Chat working (bug not reproduced)")
        else:
            print(f"\n❌ Refinement failed")
            log_test_result("Bug 6 - Chat Functionality", False, "Refinement request failed")
    else:
        print(f"\n❌ Initial explanation failed")
        log_test_result("Bug 6 - Chat Functionality", False, "Initial explanation failed")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 6 - Chat Functionality", False, f"Error: {str(e)}")


# ============================================================================
# Bug 7: UI Readability Test (Frontend - Check CSS)
# ============================================================================
print("\n\n📝 Bug 7: UI Readability Test")
print("-" * 80)
print("Testing: UI should have line-height >= 1.8, font-size >= 15px")
print("Expected on UNFIXED code: line-height 1.6, font-size 14px")

try:
    # Read AudioPlayer.ts to check CSS styles
    audio_player_path = os.path.join(os.path.dirname(__file__), '..', 'vscode-extension', 'src', 'ui', 'AudioPlayer.ts')
    
    if os.path.exists(audio_player_path):
        with open(audio_player_path, 'r', encoding='utf-8') as f:
            audio_player_code = f.read()
        
        print(f"\n📊 UI Readability Check:")
        
        # Check line-height
        line_height_match = re.search(r'line-height:\s*([0-9.]+)', audio_player_code)
        if line_height_match:
            line_height = float(line_height_match.group(1))
            print(f"   Line height: {line_height}")
        else:
            line_height = 0
            print(f"   Line height: Not found")
        
        # Check font-size
        font_size_match = re.search(r'font-size:\s*([0-9]+)px', audio_player_code)
        if font_size_match:
            font_size = int(font_size_match.group(1))
            print(f"   Font size: {font_size}px")
        else:
            font_size = 0
            print(f"   Font size: Not found")
        
        # Check contrast (look for color values)
        has_good_contrast = '#e0e0e0' in audio_player_code or '#ffffff' in audio_player_code
        print(f"   Has good contrast colors: {has_good_contrast}")
        
        # Bug condition: line-height < 1.8 or font-size < 15px
        if line_height < 1.8 or font_size < 15:
            print(f"\n❌ BUG CONFIRMED: UI readability below thresholds!")
            print(f"   Expected: line-height >= 1.8, font-size >= 15px")
            print(f"   Actual: line-height {line_height}, font-size {font_size}px")
            print(f"   Root cause: CSS values too small for comfortable reading")
            log_test_result("Bug 7 - UI Readability", False, 
                          f"line-height {line_height} < 1.8 or font-size {font_size}px < 15px")
        else:
            print(f"\n⚠️  UNEXPECTED: UI readability IS good (bug may be fixed)")
            log_test_result("Bug 7 - UI Readability", True, "UI readability good (bug not reproduced)")
    else:
        print(f"\n⚠️  AudioPlayer.ts not found at expected location")
        print(f"   Skipping UI readability test")
        log_test_result("Bug 7 - UI Readability", False, "AudioPlayer.ts not found")
        
except Exception as e:
    print(f"\n❌ Test error: {str(e)}")
    log_test_result("Bug 7 - UI Readability", False, f"Error: {str(e)}")


# ============================================================================
# Test Summary
# ============================================================================
print("\n\n" + "=" * 80)
print("📊 BUG EXPLORATION TEST SUMMARY")
print("=" * 80)

failed_tests = [r for r in test_results if not r['passed']]
passed_tests = [r for r in test_results if r['passed']]

print(f"\n✅ Tests that FAILED (bugs confirmed): {len(failed_tests)}")
for result in failed_tests:
    print(f"   ❌ {result['test']}: {result['details']}")

print(f"\n⚠️  Tests that PASSED (bugs not reproduced): {len(passed_tests)}")
for result in passed_tests:
    print(f"   ✅ {result['test']}: {result['details']}")

print("\n" + "=" * 80)
print("🎯 EXPECTED OUTCOME:")
print("   All 7 tests should FAIL on unfixed code")
print("   Failures confirm the bugs exist and need fixing")
print("=" * 80)

if len(failed_tests) >= 5:
    print("\n✅ GOOD: Most bugs confirmed - ready to implement fixes")
elif len(passed_tests) >= 5:
    print("\n⚠️  WARNING: Most bugs not reproduced - may already be fixed")
else:
    print("\n⚠️  MIXED: Some bugs confirmed, some not reproduced")

print("\n🔍 Next Steps:")
print("   1. Review failed tests to understand bug conditions")
print("   2. Document counterexamples for each confirmed bug")
print("   3. Implement fixes based on root cause analysis")
print("   4. Re-run these tests to verify fixes work")
print("=" * 80)
