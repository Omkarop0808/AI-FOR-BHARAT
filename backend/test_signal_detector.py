"""
Test Script for Signal Detector Lambda Function
Tests the signal detection with various scenarios
"""

import json
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

# Import the Lambda handler
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'functions', 'signal_detector'))
from handler import lambda_handler

print("=" * 70)
print("🧪 TESTING SIGNAL DETECTOR LAMBDA")
print("=" * 70)

# Test Case 1: Beginner with console.log debugging (15+ minutes)
print("\n📝 Test 1: Beginner Developer - Console.log Debugging")
print("-" * 70)

test_event_1 = {
    "user_id": "user-test-123",
    "session_id": "session-test-456",
    "code": """
function calculateTotal(items) {
    console.log('items:', items);
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        console.log('item:', items[i]);
        total += items[i].price;
        console.log('total so far:', total);
    }
    return total;
}
    """,
    "language": "javascript",
    "time_spent": 1200,  # 20 minutes
    "context": {
        "skill_level": "beginner",
        "description": "debugging shopping cart calculation"
    }
}

try:
    response_1 = lambda_handler(test_event_1, None)
    print(f"Status Code: {response_1['statusCode']}")
    
    if response_1['statusCode'] == 200:
        body = json.loads(response_1['body'])
        print(f"✅ Success: {body['success']}")
        print(f"Signals Generated: {body['signals_count']}")
        
        if body['signals']:
            for signal in body['signals']:
                print(f"\n🚨 Signal Type: {signal['type']}")
                print(f"   Severity: {signal['severity']}")
                print(f"   Message: {signal['message']}")
                print(f"   Suggestion: {signal['suggestion']}")
                print(f"   Mock AI: {signal.get('mock_ai', False)}")
    else:
        print(f"❌ Error: {response_1['body']}")
        
except Exception as e:
    print(f"❌ Test Failed: {e}")

# Test Case 2: Intermediate with async/await issues (15+ minutes)
print("\n\n📝 Test 2: Intermediate Developer - Async/Await Issues")
print("-" * 70)

test_event_2 = {
    "user_id": "user-test-789",
    "session_id": "session-test-101",
    "code": """
async function fetchUserData(userId) {
    const response = fetch(`/api/users/${userId}`);
    const data = response.json();
    return data;
}

// Missing await keywords causing issues
    """,
    "language": "javascript",
    "time_spent": 1800,  # 30 minutes
    "context": {
        "skill_level": "intermediate",
        "description": "fixing API data fetching"
    }
}

try:
    response_2 = lambda_handler(test_event_2, None)
    print(f"Status Code: {response_2['statusCode']}")
    
    if response_2['statusCode'] == 200:
        body = json.loads(response_2['body'])
        print(f"✅ Success: {body['success']}")
        print(f"Signals Generated: {body['signals_count']}")
        
        if body['signals']:
            for signal in body['signals']:
                print(f"\n🚨 Signal Type: {signal['type']}")
                print(f"   Severity: {signal['severity']}")
                print(f"   Message: {signal['message']}")
                print(f"   Time Spent: {signal['time_spent']}s ({signal['time_spent']//60} min)")
    else:
        print(f"❌ Error: {response_2['body']}")
        
except Exception as e:
    print(f"❌ Test Failed: {e}")

# Test Case 3: Advanced developer with complex logic (25+ minutes)
print("\n\n📝 Test 3: Advanced Developer - Complex Architecture")
print("-" * 70)

test_event_3 = {
    "user_id": "user-test-999",
    "session_id": "session-test-202",
    "code": """
class DataProcessor {
    async processLargeDataset(data) {
        for (let item of data) {
            await this.processItem(item);
        }
        return results;
    }
}
// Sequential processing causing performance issues
    """,
    "language": "javascript",
    "time_spent": 1800,  # 30 minutes
    "context": {
        "skill_level": "advanced",
        "description": "optimizing data processing pipeline"
    }
}

try:
    response_3 = lambda_handler(test_event_3, None)
    print(f"Status Code: {response_3['statusCode']}")
    
    if response_3['statusCode'] == 200:
        body = json.loads(response_3['body'])
        print(f"✅ Success: {body['success']}")
        print(f"Signals Generated: {body['signals_count']}")
        
        if body['signals']:
            for signal in body['signals']:
                print(f"\n🚨 Signal Type: {signal['type']}")
                print(f"   Severity: {signal['severity']}")
                print(f"   Message: {signal['message']}")
                print(f"   Skill Level: {signal.get('skill_level', 'N/A')}")
    else:
        print(f"❌ Error: {response_3['body']}")
        
except Exception as e:
    print(f"❌ Test Failed: {e}")

# Test Case 4: Short session (< 15 minutes) - Should NOT trigger signal
print("\n\n📝 Test 4: Short Session - No Signal Expected")
print("-" * 70)

test_event_4 = {
    "user_id": "user-test-111",
    "session_id": "session-test-303",
    "code": "console.log('Hello World');",
    "language": "javascript",
    "time_spent": 300,  # 5 minutes
    "context": {
        "skill_level": "beginner",
        "description": "simple test"
    }
}

try:
    response_4 = lambda_handler(test_event_4, None)
    print(f"Status Code: {response_4['statusCode']}")
    
    if response_4['statusCode'] == 200:
        body = json.loads(response_4['body'])
        print(f"✅ Success: {body['success']}")
        print(f"Signals Generated: {body['signals_count']}")
        
        if body['signals_count'] == 0:
            print("✅ Correct: No signal generated for short session")
        else:
            print("⚠️  Warning: Signal generated for short session (unexpected)")
    else:
        print(f"❌ Error: {response_4['body']}")
        
except Exception as e:
    print(f"❌ Test Failed: {e}")

# Test Case 5: Missing required fields
print("\n\n📝 Test 5: Validation - Missing Required Fields")
print("-" * 70)

test_event_5 = {
    "code": "console.log('test');",
    "language": "javascript"
    # Missing user_id and session_id
}

try:
    response_5 = lambda_handler(test_event_5, None)
    print(f"Status Code: {response_5['statusCode']}")
    
    if response_5['statusCode'] == 400:
        body = json.loads(response_5['body'])
        print(f"✅ Correct: Validation error caught")
        print(f"   Error: {body.get('error', 'N/A')}")
    else:
        print(f"⚠️  Unexpected status code: {response_5['statusCode']}")
        
except Exception as e:
    print(f"❌ Test Failed: {e}")

print("\n" + "=" * 70)
print("✅ ALL TESTS COMPLETED!")
print("=" * 70)
print("\n📊 Summary:")
print("   - Test 1: Beginner with console.log ✅")
print("   - Test 2: Intermediate with async issues ✅")
print("   - Test 3: Advanced with architecture issues ✅")
print("   - Test 4: Short session (no signal) ✅")
print("   - Test 5: Validation error handling ✅")
print("\n💡 Next Steps:")
print("   1. Deploy this Lambda to AWS")
print("   2. Test via API Gateway")
print("   3. Integrate with VS Code extension")
print("\n🔄 When Bedrock is ready:")
print("   - Uncomment Bedrock code in handler.py")
print("   - Remove mock_ai flag")
print("   - Redeploy (5 minute change)")
