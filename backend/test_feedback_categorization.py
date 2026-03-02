"""
Test Feedback Categorization Accuracy
Verifies that feedback is correctly categorized as valid/invalid
"""

import boto3
import json
import os
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🧪 TESTING FEEDBACK CATEGORIZATION ACCURACY")
print("="*70)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
lambda_client = boto3.client('lambda', region_name=AWS_REGION)
dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
table = dynamodb.Table('CodePartner-Feedback-dev')

test_cases = [
    {
        "name": "Quick Thumbs Up (Should be INVALID - no details)",
        "event": {
            "user_id": "test-categorization-user",
            "session_id": "test-session-cat-1",
            "feedback_type": "signal",
            "quick_feedback": "thumbs_up"
        },
        "expected_valid": False
    },
    {
        "name": "Quick Thumbs Down (Should be INVALID - no details)",
        "event": {
            "user_id": "test-categorization-user",
            "session_id": "test-session-cat-2",
            "feedback_type": "risk_alert",
            "quick_feedback": "thumbs_down"
        },
        "expected_valid": False
    },
    {
        "name": "Positive with Details (Should be VALID)",
        "event": {
            "user_id": "test-categorization-user",
            "session_id": "test-session-cat-3",
            "feedback_type": "explanation",
            "rating": "positive",
            "detailed_feedback": "The explanation was very clear and helped me understand async/await better!"
        },
        "expected_valid": True
    },
    {
        "name": "Negative with Details (Should be VALID)",
        "event": {
            "user_id": "test-categorization-user",
            "session_id": "test-session-cat-4",
            "feedback_type": "retrospective",
            "rating": "negative",
            "detailed_feedback": "The retrospective was too generic and didn't provide actionable insights."
        },
        "expected_valid": True
    },
    {
        "name": "Neutral with Details (Should be INVALID - neutral not actionable)",
        "event": {
            "user_id": "test-categorization-user",
            "session_id": "test-session-cat-5",
            "feedback_type": "session",
            "rating": "neutral",
            "detailed_feedback": "It was okay, nothing special."
        },
        "expected_valid": False
    }
]

results = []

for i, test_case in enumerate(test_cases, 1):
    print(f"\n{'='*70}")
    print(f"Test {i}: {test_case['name']}")
    print(f"{'='*70}")
    
    try:
        # Invoke Lambda
        response = lambda_client.invoke(
            FunctionName='CodePartner-Feedback-dev',
            InvocationType='RequestResponse',
            Payload=json.dumps(test_case['event'])
        )
        
        response_payload = json.loads(response['Payload'].read())
        
        if response_payload.get('statusCode') == 200:
            body = json.loads(response_payload['body'])
            feedback_id = body.get('feedback_id')
            
            print(f"✅ Feedback submitted: {feedback_id}")
            
            # Query DynamoDB to check is_valid flag
            db_response = table.get_item(
                Key={
                    'user_id': test_case['event']['user_id'],
                    'feedback_id': feedback_id
                }
            )
            
            item = db_response.get('Item', {})
            is_valid = item.get('is_valid', False)
            expected_valid = test_case['expected_valid']
            
            print(f"   Expected Valid: {expected_valid}")
            print(f"   Actual Valid: {is_valid}")
            
            if is_valid == expected_valid:
                print(f"   ✅ CATEGORIZATION CORRECT")
                results.append(True)
            else:
                print(f"   ❌ CATEGORIZATION INCORRECT")
                results.append(False)
                
            # Show insights if available
            if item.get('insights'):
                print(f"   AI Insights: {item['insights'][:100]}...")
                
        else:
            print(f"❌ Lambda failed: {response_payload}")
            results.append(False)
            
    except Exception as e:
        print(f"❌ ERROR: {e}")
        results.append(False)

# Summary
print(f"\n{'='*70}")
print("📊 CATEGORIZATION TEST SUMMARY")
print(f"{'='*70}")

passed = sum(results)
total = len(results)
accuracy = (passed / total * 100) if total > 0 else 0

print(f"\nTests Passed: {passed}/{total}")
print(f"Accuracy: {accuracy:.1f}%")

if accuracy == 100:
    print("\n✅ ALL CATEGORIZATION TESTS PASSED!")
    print("\nFeedback categorization is working correctly:")
    print("  ✅ Quick feedback only → Marked as INVALID")
    print("  ✅ Positive with details → Marked as VALID")
    print("  ✅ Negative with details → Marked as VALID")
    print("  ✅ Neutral feedback → Marked as INVALID")
else:
    print(f"\n⚠️ SOME TESTS FAILED ({total - passed} failures)")

print(f"\n{'='*70}")
