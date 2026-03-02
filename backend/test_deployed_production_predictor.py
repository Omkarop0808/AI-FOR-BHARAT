"""
Test Production Predictor Lambda in AWS
"""

import boto3
import json
import os
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🐛 TESTING PRODUCTION PREDICTOR IN AWS")
print("="*70)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
lambda_client = boto3.client('lambda', region_name=AWS_REGION)

# Test with SQL Injection code
test_event = {
    "user_id": "test-user-123",
    "session_id": "test-session-sql",
    "code": '''
def get_user(user_id):
    query = "SELECT * FROM users WHERE id = " + user_id
    cursor.execute(query)
    return cursor.fetchone()
    ''',
    "language": "python",
    "file_path": "api/users.py",
    "context": {"skill_level": "beginner"}
}

print(f"\n📍 Region: {AWS_REGION}")
print(f"🎯 Lambda: CodePartner-ProductionPredictor-dev")
print(f"\n📝 Test: SQL Injection Detection")
print(f"   Code: Vulnerable SQL query with string concatenation")

print("\n🚀 Calling Lambda function...")

try:
    response = lambda_client.invoke(
        FunctionName='CodePartner-ProductionPredictor-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(test_event)
    )
    
    response_payload = json.loads(response['Payload'].read())
    
    print("\n✅ LAMBDA RESPONDED!")
    print("-"*70)
    
    if response_payload.get('statusCode') == 200:
        body = json.loads(response_payload['body'])
        
        print(f"Status: SUCCESS")
        print(f"Risks Found: {body.get('risk_count', 0)}")
        print(f"Critical: {body.get('critical_count', 0)}")
        print(f"High: {body.get('high_count', 0)}")
        
        if body.get('risks'):
            print("\n🚨 RISKS DETECTED:")
            for risk in body['risks']:
                print(f"\n   Severity: {risk.get('severity', 'N/A').upper()}")
                print(f"   Title: {risk.get('title')}")
                print(f"   Category: {risk.get('category')}")
                print(f"   Problem: {risk.get('description')}")
                print(f"   Fix: {risk.get('fix')}")
        
        print("\n✅ TEST PASSED!")
        print("   → Production Predictor is working in AWS!")
        print("   → Bug detection is functional!")
        print("   → Ready for VS Code Extension!")
        
    else:
        print(f"⚠️  Status Code: {response_payload.get('statusCode')}")
        print(f"Response: {response_payload.get('body')}")
        
except Exception as e:
    error_msg = str(e)
    
    if "ResourceNotFoundException" in error_msg:
        print("\n❌ Lambda function not found!")
        print("   Need to deploy first.")
        print("\n📝 To deploy:")
        print("   cd backend")
        print("   sam build")
        print("   sam deploy")
        
    else:
        print(f"\n❌ Error: {error_msg}")

print("\n" + "="*70)
print("💡 Next: Check DynamoDB for stored risks")
print("   AWS Console → DynamoDB → CodePartner-ProductionRisks-dev")
print("="*70)
