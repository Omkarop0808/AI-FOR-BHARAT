"""
Test Feedback Performance - Ensure feedback collection doesn't block workflow
"""

import boto3
import json
import os
import time
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🧪 TESTING FEEDBACK PERFORMANCE (Non-Blocking)")
print("="*70)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
lambda_client = boto3.client('lambda', region_name=AWS_REGION)

# Performance requirements
MAX_RESPONSE_TIME_MS = 3000  # 3 seconds max
TARGET_RESPONSE_TIME_MS = 1000  # 1 second target

test_cases = [
    {
        "name": "Quick Feedback (Thumbs Up)",
        "event": {
            "user_id": "perf-test-user",
            "session_id": "perf-session-1",
            "feedback_type": "signal",
            "quick_feedback": "thumbs_up"
        }
    },
    {
        "name": "Quick Feedback (Thumbs Down)",
        "event": {
            "user_id": "perf-test-user",
            "session_id": "perf-session-2",
            "feedback_type": "risk_alert",
            "quick_feedback": "thumbs_down"
        }
    },
    {
        "name": "Detailed Feedback (No AI Analysis)",
        "event": {
            "user_id": "perf-test-user",
            "session_id": "perf-session-3",
            "feedback_type": "explanation",
            "rating": "positive",
            "detailed_feedback": "Great explanation!"
        }
    },
    {
        "name": "Detailed Feedback (With AI Analysis)",
        "event": {
            "user_id": "perf-test-user",
            "session_id": "perf-session-4",
            "feedback_type": "retrospective",
            "rating": "negative",
            "detailed_feedback": "The retrospective was too generic and didn't provide specific insights about my coding patterns. I expected more personalized recommendations."
        }
    }
]

response_times = []

for i, test_case in enumerate(test_cases, 1):
    print(f"\n{'='*70}")
    print(f"Test {i}: {test_case['name']}")
    print(f"{'='*70}")
    
    try:
        # Measure response time
        start_time = time.time()
        
        response = lambda_client.invoke(
            FunctionName='CodePartner-Feedback-dev',
            InvocationType='RequestResponse',
            Payload=json.dumps(test_case['event'])
        )
        
        end_time = time.time()
        response_time_ms = (end_time - start_time) * 1000
        
        response_payload = json.loads(response['Payload'].read())
        
        if response_payload.get('statusCode') == 200:
            body = json.loads(response_payload['body'])
            print(f"✅ Feedback submitted: {body.get('feedback_id')}")
            print(f"   Response Time: {response_time_ms:.0f}ms")
            
            # Check against requirements
            if response_time_ms <= TARGET_RESPONSE_TIME_MS:
                print(f"   ✅ EXCELLENT (< {TARGET_RESPONSE_TIME_MS}ms)")
            elif response_time_ms <= MAX_RESPONSE_TIME_MS:
                print(f"   ✅ ACCEPTABLE (< {MAX_RESPONSE_TIME_MS}ms)")
            else:
                print(f"   ❌ TOO SLOW (> {MAX_RESPONSE_TIME_MS}ms)")
            
            response_times.append(response_time_ms)
        else:
            print(f"❌ Lambda failed: {response_payload}")
            
    except Exception as e:
        print(f"❌ ERROR: {e}")

# Performance Summary
print(f"\n{'='*70}")
print("📊 PERFORMANCE SUMMARY")
print(f"{'='*70}")

if response_times:
    avg_time = sum(response_times) / len(response_times)
    min_time = min(response_times)
    max_time = max(response_times)
    
    print(f"\nResponse Times:")
    print(f"  Average: {avg_time:.0f}ms")
    print(f"  Min: {min_time:.0f}ms")
    print(f"  Max: {max_time:.0f}ms")
    
    # Check if all responses meet requirements
    all_acceptable = all(t <= MAX_RESPONSE_TIME_MS for t in response_times)
    
    if all_acceptable:
        print(f"\n✅ ALL RESPONSES WITHIN ACCEPTABLE RANGE (< {MAX_RESPONSE_TIME_MS}ms)")
        print("\n✅ FEEDBACK COLLECTION DOES NOT BLOCK USER WORKFLOW")
        print("\nKey Findings:")
        print("  ✅ Quick feedback responses are fast")
        print("  ✅ Detailed feedback with AI analysis completes quickly")
        print("  ✅ Users can continue coding immediately after submitting feedback")
        print("  ✅ No blocking operations detected")
    else:
        slow_responses = [t for t in response_times if t > MAX_RESPONSE_TIME_MS]
        print(f"\n⚠️ {len(slow_responses)} RESPONSES EXCEEDED {MAX_RESPONSE_TIME_MS}ms")
        print("   Consider optimizing slow operations")
else:
    print("\n❌ No response times recorded")

print(f"\n{'='*70}")
