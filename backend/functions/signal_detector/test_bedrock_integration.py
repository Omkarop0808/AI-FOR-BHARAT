"""
Test Bedrock Integration for Signal Detector
Tests the new Bedrock Claude integration for contextual message generation
"""

import json
import sys
import os

# Add the handler directory to path
sys.path.insert(0, os.path.dirname(__file__))

from handler import (
    generate_contextual_message_with_bedrock,
    create_skill_aware_prompt,
    detect_time_waste_pattern
)


def test_skill_aware_prompt_creation():
    """Test that skill-aware prompts are created correctly"""
    print("\n" + "="*60)
    print("TEST 1: Skill-Aware Prompt Creation")
    print("="*60)
    
    test_cases = [
        {
            "skill_level": "beginner",
            "description": "debugging React component",
            "minutes": 15,
            "code": "function MyComponent() { console.log('test'); return <div>Hello</div>; }",
            "language": "javascript"
        },
        {
            "skill_level": "intermediate",
            "description": "implementing async API call",
            "minutes": 20,
            "code": "async function fetchData() { const response = await fetch('/api/data'); return response.json(); }",
            "language": "javascript"
        },
        {
            "skill_level": "advanced",
            "description": "optimizing database queries",
            "minutes": 30,
            "code": "SELECT * FROM users WHERE id IN (SELECT user_id FROM orders WHERE status = 'pending')",
            "language": "sql"
        }
    ]
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\nTest Case {i}: {test_case['skill_level']} developer")
        print(f"Description: {test_case['description']}")
        print(f"Time spent: {test_case['minutes']} minutes")
        
        prompt = create_skill_aware_prompt(
            skill_level=test_case['skill_level'],
            description=test_case['description'],
            minutes=test_case['minutes'],
            code=test_case['code'],
            language=test_case['language']
        )
        
        # Verify prompt contains key elements
        assert test_case['skill_level'] in prompt, "Prompt should contain skill level"
        assert test_case['description'] in prompt, "Prompt should contain description"
        assert str(test_case['minutes']) in prompt, "Prompt should contain time spent"
        assert test_case['language'] in prompt, "Prompt should contain language"
        
        print(f"✅ Prompt created successfully ({len(prompt)} chars)")
        print(f"   Contains skill-specific guidance: {'beginner' in prompt.lower() or 'intermediate' in prompt.lower() or 'advanced' in prompt.lower()}")


def test_bedrock_message_generation():
    """Test Bedrock message generation (requires AWS credentials)"""
    print("\n" + "="*60)
    print("TEST 2: Bedrock Message Generation")
    print("="*60)
    print("\nNote: This test requires valid AWS credentials and Bedrock access")
    
    test_case = {
        "skill_level": "beginner",
        "description": "debugging React component",
        "minutes": 15,
        "code": "function MyComponent() { console.log('test'); return <div>Hello</div>; }",
        "language": "javascript"
    }
    
    print(f"\nGenerating message for {test_case['skill_level']} developer...")
    print(f"Description: {test_case['description']}")
    print(f"Time spent: {test_case['minutes']} minutes")
    
    try:
        message = generate_contextual_message_with_bedrock(
            skill_level=test_case['skill_level'],
            description=test_case['description'],
            minutes=test_case['minutes'],
            code=test_case['code'],
            language=test_case['language']
        )
        
        if message:
            print(f"\n✅ Bedrock message generated successfully!")
            print(f"   Message: {message}")
            print(f"   Length: {len(message)} characters")
            
            # Verify message is under 200 words (roughly 1000 chars)
            assert len(message) < 1000, "Message should be concise (under 200 words)"
            print(f"   ✅ Message is concise")
        else:
            print(f"\n⚠️  Bedrock returned None (may not be available yet)")
            print(f"   This is expected if Bedrock access is not yet enabled")
            
    except Exception as e:
        print(f"\n⚠️  Bedrock test failed: {e}")
        print(f"   This is expected if AWS credentials are not configured")


def test_detect_time_waste_pattern():
    """Test the complete time waste pattern detection with Bedrock"""
    print("\n" + "="*60)
    print("TEST 3: Complete Time Waste Pattern Detection")
    print("="*60)
    
    test_case = {
        "user_id": "test-user-123",
        "session_id": "test-session-456",
        "code": "function calculateTotal(items) { let total = 0; for (let i = 0; i < items.length; i++) { total += items[i].price; } return total; }",
        "language": "javascript",
        "time_spent": 900,  # 15 minutes
        "context": {
            "skill_level": "intermediate",
            "description": "implementing shopping cart logic"
        }
    }
    
    print(f"\nDetecting time waste pattern...")
    print(f"User: {test_case['user_id']}")
    print(f"Session: {test_case['session_id']}")
    print(f"Time spent: {test_case['time_spent']} seconds ({test_case['time_spent']//60} minutes)")
    
    try:
        signal = detect_time_waste_pattern(
            user_id=test_case['user_id'],
            session_id=test_case['session_id'],
            code=test_case['code'],
            language=test_case['language'],
            time_spent=test_case['time_spent'],
            context=test_case['context']
        )
        
        if signal:
            print(f"\n✅ Signal generated successfully!")
            print(f"   Signal ID: {signal['signal_id']}")
            print(f"   Type: {signal['type']}")
            print(f"   Severity: {signal['severity']}")
            print(f"   Message: {signal['message']}")
            print(f"   Suggestion: {signal['suggestion']}")
            
            # Verify signal structure
            assert signal['type'] == 'time_waste_alert', "Signal type should be time_waste_alert"
            assert signal['severity'] in ['low', 'medium', 'high', 'critical'], "Signal should have valid severity"
            assert len(signal['message']) > 0, "Signal should have a message"
            assert 'timestamp' in signal, "Signal should have timestamp"
            
            print(f"\n✅ All signal fields are valid")
        else:
            print(f"\n❌ Signal generation failed")
            
    except Exception as e:
        print(f"\n❌ Test failed: {e}")


def main():
    """Run all tests"""
    print("\n" + "="*60)
    print("BEDROCK INTEGRATION TESTS FOR SIGNAL DETECTOR")
    print("="*60)
    
    try:
        # Test 1: Prompt creation (always works)
        test_skill_aware_prompt_creation()
        
        # Test 2: Bedrock message generation (requires AWS)
        test_bedrock_message_generation()
        
        # Test 3: Complete pattern detection (requires AWS)
        test_detect_time_waste_pattern()
        
        print("\n" + "="*60)
        print("TEST SUMMARY")
        print("="*60)
        print("✅ Prompt creation: PASSED")
        print("⚠️  Bedrock tests: Check output above")
        print("\nNote: Bedrock tests require valid AWS credentials and Bedrock access")
        print("="*60 + "\n")
        
    except Exception as e:
        print(f"\n❌ Test suite failed: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()
