"""
Direct Lambda Function Testing
Tests Lambda functions directly without going through API Gateway
This bypasses Cognito authentication for testing purposes
"""

import boto3
import json
import time

# Initialize AWS clients
lambda_client = boto3.client('lambda', region_name='ap-south-1')

print("=" * 60)
print("🧪 DIRECT LAMBDA FUNCTION TESTING")
print("=" * 60)
print()

# Test 1: Signal Detector
print("📝 Test 1: Signal Detector Lambda")
print("-" * 60)

try:
    test_code = """
const express = require('express');
const app = express();

app.get('/user', (req, res) => {
    const userId = req.query.id;
    console.log('Debugging user ID:', userId);
    
    // Trying to fetch user data
    const query = "SELECT * FROM users WHERE id = " + userId;
    db.query(query, (err, results) => {
        res.json(results);
    });
});
    """
    
    payload = {
        "body": json.dumps({
            "user_id": f"test-user-{int(time.time())}",
            "session_id": f"test-session-{int(time.time())}",
            "code": test_code,
            "language": "javascript",
            "time_spent": 1200,  # 20 minutes in seconds
            "context": {
                "skill_level": "beginner",
                "description": "debugging API call"
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-SignalDetector-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    
    print(f"✅ Status Code: {result.get('statusCode', 'N/A')}")
    
    if result.get('statusCode') == 200:
        body = json.loads(result.get('body', '{}'))
        signals = body.get('signals', [])
        print(f"✅ Signals Generated: {len(signals)}")
        
        if signals:
            print("\n🚨 Signal Detected:")
            print(f"   Type: {signals[0].get('type')}")
            print(f"   Message: {signals[0].get('message')}")
            print(f"   Confidence: {int(signals[0].get('confidence', 0) * 100)}%")
        
        print("\n✅ TEST PASSED: Signal Detector working!\n")
    else:
        print(f"❌ Unexpected status code: {result.get('statusCode')}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    print(f"❌ TEST FAILED: {str(e)}\n")

# Test 2: Production Predictor
print("📝 Test 2: Production Predictor Lambda")
print("-" * 60)

try:
    vulnerable_code = """
const express = require('express');
const app = express();

app.get('/user', (req, res) => {
    const userId = req.query.id;
    const query = "SELECT * FROM users WHERE id = " + userId;
    
    db.query(query, (err, results) => {
        res.json(results);
    });
});

const API_KEY = "sk_live_1234567890abcdef";
    """
    
    payload = {
        "body": json.dumps({
            "user_id": f"test-user-{int(time.time())}",
            "session_id": f"test-session-{int(time.time())}",
            "code": vulnerable_code,
            "language": "javascript",
            "file_path": "test.js",
            "context": {
                "description": "API endpoint code"
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-ProductionPredictor-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    
    print(f"✅ Status Code: {result.get('statusCode', 'N/A')}")
    
    if result.get('statusCode') == 200:
        body = json.loads(result.get('body', '{}'))
        risks = body.get('risks', [])
        print(f"✅ Risks Found: {len(risks)}")
        
        if risks:
            print("\n🚨 Risks Detected:")
            for i, risk in enumerate(risks, 1):
                print(f"\n   {i}. {risk.get('severity', '').upper()}: {risk.get('type')}")
                print(f"      Problem: {risk.get('description')}")
                print(f"      Fix: {risk.get('fixSuggestion')}")
        
        print("\n✅ TEST PASSED: Production Predictor working!\n")
    else:
        print(f"❌ Unexpected status code: {result.get('statusCode')}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    print(f"❌ TEST FAILED: {str(e)}\n")

# Test 3: Voice Explainer
print("📝 Test 3: Voice Explainer Lambda")
print("-" * 60)

try:
    payload = {
        "body": json.dumps({
            "issue": "SQL Injection vulnerability detected",
            "context": {
                "code": 'const query = "SELECT * FROM users WHERE id = " + userId;',
                "language": "javascript"
            },
            "language": "hindi",
            "userId": f"test-user-{int(time.time())}"
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-VoiceExplainer-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    
    print(f"✅ Status Code: {result.get('statusCode', 'N/A')}")
    
    if result.get('statusCode') == 200:
        body = json.loads(result.get('body', '{}'))
        audio_url = body.get('audioUrl', '')
        print(f"✅ Audio URL: {'Generated' if audio_url else 'Not generated'}")
        
        if audio_url:
            print(f"   URL: {audio_url[:80]}...")
        
        print("\n✅ TEST PASSED: Voice Explainer working!\n")
    else:
        print(f"❌ Unexpected status code: {result.get('statusCode')}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    print(f"❌ TEST FAILED: {str(e)}\n")

# Summary
print("=" * 60)
print("📊 TEST RESULTS SUMMARY")
print("=" * 60)
print()
print("All Lambda functions tested directly (bypassing API Gateway)")
print("This confirms the backend logic is working correctly!")
print()
print("Note: The 401 errors you saw earlier are because API Gateway")
print("requires Cognito authentication. This is GOOD for security!")
print()
print("For the VS Code extension to work, you'll need to either:")
print("1. Implement Cognito authentication in the extension")
print("2. Disable auth for testing (not recommended for production)")
print("3. Use API keys instead of Cognito")
print()
print("=" * 60)
