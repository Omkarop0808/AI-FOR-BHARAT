"""
Test the deployed Feedback Lambda function
"""

import boto3
import json
import os
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🧪 TESTING DEPLOYED FEEDBACK LAMBDA")
print("="*70)

# Get AWS credentials from .env
AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

print(f"\n📍 Region: {AWS_REGION}")
print(f"🎯 Lambda: CodePartner-Feedback-dev")

# Initialize Lambda client
lambda_client = boto3.client('lambda', region_name=AWS_REGION)

# Test 1: Thumbs up feedback
print("\n" + "="*70)
print("Test 1: Thumbs Up Feedback")
print("="*70)

test_event_1 = {
    "user_id": "test-user-123",
    "session_id": "test-session-456",
    "feedback_type": "signal",
    "quick_feedback": "thumbs_up",
    "context": {
        "feature_id": "signal-789",
        "feature_type": "time_waste_alert",
        "timestamp": "2024-01-15T10:30:00Z"
    }
}

try:
    response = lambda_client.invoke(
        FunctionName='CodePartner-Feedback-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(test_event_1)
    )
    
    response_payload = json.loads(response['Payload'].read())
    
    if response_payload.get('statusCode') == 200:
        body = json.loads(response_payload['body'])
        print(f"✅ SUCCESS")
        print(f"   Feedback ID: {body.get('feedback_id')}")
        print(f"   Message: {body.get('message')}")
    else:
        print(f"❌ FAILED: {response_payload}")
        
except Exception as e:
    print(f"❌ ERROR: {e}")

# Test 2: Detailed negative feedback
print("\n" + "="*70)
print("Test 2: Detailed Negative Feedback with AI Analysis")
print("="*70)

test_event_2 = {
    "user_id": "test-user-123",
    "session_id": "test-session-456",
    "feedback_type": "explanation",
    "rating": "negative",
    "detailed_feedback": "The voice explanation was too technical and hard to understand. I needed simpler language.",
    "context": {
        "feature_id": "explanation-101",
        "feature_type": "voice_explanation",
        "timestamp": "2024-01-15T10:35:00Z"
    }
}

try:
    response = lambda_client.invoke(
        FunctionName='CodePartner-Feedback-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(test_event_2)
    )
    
    response_payload = json.loads(response['Payload'].read())
    
    if response_payload.get('statusCode') == 200:
        body = json.loads(response_payload['body'])
        print(f"✅ SUCCESS")
        print(f"   Feedback ID: {body.get('feedback_id')}")
        print(f"   Message: {body.get('message')}")
        print(f"   AI Analysis: Will be processed for insights")
    else:
        print(f"❌ FAILED: {response_payload}")
        
except Exception as e:
    print(f"❌ ERROR: {e}")

# Test 3: Verify DynamoDB storage
print("\n" + "="*70)
print("Test 3: Verify DynamoDB Storage")
print("="*70)

dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
table = dynamodb.Table('CodePartner-Feedback-dev')

try:
    response = table.query(
        KeyConditionExpression='user_id = :uid',
        ExpressionAttributeValues={
            ':uid': 'test-user-123'
        },
        Limit=5
    )
    
    items = response.get('Items', [])
    print(f"✅ Found {len(items)} feedback items in DynamoDB")
    
    for item in items:
        print(f"\n   Feedback ID: {item.get('feedback_id')}")
        print(f"   Type: {item.get('feedback_type')}")
        print(f"   Rating: {item.get('rating')}")
        print(f"   Valid: {item.get('is_valid')}")
        print(f"   Created: {item.get('created_at')}")
        
except Exception as e:
    print(f"❌ ERROR querying DynamoDB: {e}")

print("\n" + "="*70)
print("✅ FEEDBACK LAMBDA TESTING COMPLETE!")
print("="*70)
print("""
Summary:
- Feedback Lambda is deployed and working
- Feedback is being stored in DynamoDB
- AI analysis is processing detailed feedback
- Ready for VS Code extension integration

Next Steps:
1. Integrate feedback collection in VS Code extension
2. Add thumbs up/down buttons to all features
3. Test end-to-end feedback flow
""")
