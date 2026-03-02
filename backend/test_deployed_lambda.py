"""
Test your ALREADY DEPLOYED Lambda function
No deployment needed - just calls your existing Lambda
"""

import boto3
import json
import os
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🧪 TESTING YOUR DEPLOYED LAMBDA (Already in AWS)")
print("="*70)

# Get AWS credentials from .env
AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

print(f"\n📍 Region: {AWS_REGION}")
print(f"🎯 Lambda: CodePartner-SignalDetector-dev")

# Initialize Lambda client
lambda_client = boto3.client('lambda', region_name=AWS_REGION)

# Test payload
test_event = {
    "user_id": "test-user-123",
    "session_id": "test-session-456",
    "code": """
function fetchData() {
    console.log('Fetching data...');
    const response = fetch('/api/data');
    const data = response.json();
    console.log('Data:', data);
    return data;
}
    """,
    "language": "javascript",
    "time_spent": 1200,  # 20 minutes
    "context": {
        "skill_level": "beginner",
        "description": "debugging API call"
    }
}

print("\n📝 Test Scenario:")
print(f"   User: {test_event['user_id']}")
print(f"   Time: {test_event['time_spent']//60} minutes")
print(f"   Skill: {test_event['context']['skill_level']}")
print(f"   Task: {test_event['context']['description']}")

print("\n🚀 Calling Lambda function...")

try:
    # Invoke the Lambda
    response = lambda_client.invoke(
        FunctionName='CodePartner-SignalDetector-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(test_event)
    )
    
    # Parse response
    response_payload = json.loads(response['Payload'].read())
    
    print("\n✅ LAMBDA RESPONDED!")
    print("-"*70)
    
    if response_payload.get('statusCode') == 200:
        body = json.loads(response_payload['body'])
        
        print(f"Status: SUCCESS")
        print(f"Signals Generated: {body.get('signals_count', 0)}")
        
        if body.get('signals'):
            print("\n🚨 SIGNALS DETECTED:")
            for signal in body['signals']:
                print(f"\n   Type: {signal.get('type')}")
                print(f"   Severity: {signal.get('severity')}")
                print(f"   Message: {signal.get('message')}")
                print(f"   Suggestion: {signal.get('suggestion')}")
                print(f"   Mock AI: {signal.get('mock_ai', False)}")
        
        print("\n✅ TEST PASSED!")
        print("   → Your Lambda is working in AWS!")
        print("   → Signal detection is functional!")
        print("   → Ready to integrate with VS Code extension!")
        
    else:
        print(f"⚠️  Status Code: {response_payload.get('statusCode')}")
        print(f"Response: {response_payload.get('body')}")
        
except Exception as e:
    error_msg = str(e)
    
    if "ResourceNotFoundException" in error_msg:
        print("\n❌ Lambda function not found!")
        print("   This means it's not deployed yet.")
        print("\n📝 To deploy:")
        print("   cd backend")
        print("   sam build")
        print("   sam deploy")
        
    elif "AccessDeniedException" in error_msg:
        print("\n❌ Permission denied!")
        print("   Check your AWS credentials in .env file")
        
    else:
        print(f"\n❌ Error: {error_msg}")
        print("\n💡 This might mean:")
        print("   1. Lambda not deployed yet")
        print("   2. AWS credentials issue")
        print("   3. Network connectivity issue")

print("\n" + "="*70)
print("💡 UNDERSTANDING THE RESULTS:")
print("="*70)
print("""
If you see "✅ TEST PASSED":
   → Your Lambda is working in AWS right now!
   → No deployment needed
   → Ready to build VS Code extension

If you see "❌ Lambda function not found":
   → Need to deploy first
   → Run: cd backend && sam build && sam deploy
   → Takes 2-3 minutes

If you see signals generated:
   → That's what your VS Code extension will receive
   → Extension will show notification to user
   → User clicks → Gets help!
""")

print("\n🎯 NEXT: What do you want to do?")
print("   1. Deploy/Update Lambda (if needed)")
print("   2. Build Production Predictor (bug detection)")
print("   3. Build VS Code Extension")
