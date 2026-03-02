"""
Simple Bedrock Test - Invoke Claude to enable it
"""
import boto3
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(env_path)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

print("=" * 60)
print("🤖 Testing Bedrock Claude Access")
print("=" * 60)
print(f"Region: {AWS_REGION}")
print()

bedrock = boto3.client('bedrock-runtime', region_name=AWS_REGION)

# Try different model IDs
model_ids = [
    'anthropic.claude-3-sonnet-20240229-v1:0',  # Direct model ID
    'arn:aws:bedrock:ap-south-1:825979908576:inference-profile/apac.anthropic.claude-3-sonnet-20240229-v1:0'  # Inference profile
]

for model_id in model_ids:
    print(f"\n📝 Testing: {model_id}")
    print("-" * 60)
    
    try:
        response = bedrock.invoke_model(
            modelId=model_id,
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 100,
                'messages': [
                    {
                        'role': 'user',
                        'content': 'Say "Hello from CodePartner!" in exactly one sentence.'
                    }
                ]
            })
        )
        
        response_body = json.loads(response['body'].read())
        ai_response = response_body['content'][0]['text']
        
        print(f"✅ SUCCESS!")
        print(f"Response: {ai_response}")
        print(f"\n🎉 This model ID works! Use this in your code:")
        print(f"   {model_id}")
        break
        
    except Exception as e:
        error_msg = str(e)
        print(f"❌ FAILED: {error_msg[:200]}")
        
        if "INVALID_PAYMENT_INSTRUMENT" in error_msg:
            print("\n💡 Payment Issue Detected!")
            print("   This usually means:")
            print("   1. Payment method needs verification (can take 24-48 hours)")
            print("   2. Or AWS is still processing your payment setup")
            print("   3. Try again in a few hours")
            
        elif "AccessDeniedException" in error_msg:
            print("\n💡 Access Denied!")
            print("   The model might not be available in your region yet.")
            
        elif "ResourceNotFoundException" in error_msg:
            print("\n💡 Model Not Found!")
            print("   This model ID doesn't exist in your region.")

print("\n" + "=" * 60)
print("📊 RECOMMENDATION")
print("=" * 60)

print("""
If all models failed with payment issues:
1. Wait 24-48 hours for AWS to verify your payment method
2. Check AWS Billing dashboard for any alerts
3. Contact AWS Support if issue persists

For now, you can:
- Build the VS Code extension structure
- Build Lambda functions with placeholder AI logic
- Add Bedrock integration later when payment is verified
""")
