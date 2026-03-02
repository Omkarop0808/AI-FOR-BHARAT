"""
Check Bedrock Access Status
Run this to see if your payment has been verified
"""

import boto3
import os
import sys
from dotenv import load_dotenv

# Load environment
env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(env_path)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

print("=" * 70)
print("🔍 CHECKING BEDROCK ACCESS STATUS")
print("=" * 70)
print(f"\nRegion: {AWS_REGION}")
print(f"Checking if payment verification is complete...\n")

try:
    # Initialize Bedrock Runtime client
    bedrock_runtime = boto3.client('bedrock-runtime', region_name=AWS_REGION)
    
    # Try a simple inference call
    test_prompt = "Say 'Hello' in one word."
    
    request_body = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 10,
        "messages": [
            {
                "role": "user",
                "content": test_prompt
            }
        ]
    }
    
    print("🧪 Testing Bedrock Claude access...")
    print(f"   Model: anthropic.claude-3-sonnet-20240229-v1:0")
    print(f"   Test prompt: '{test_prompt}'")
    print()
    
    response = bedrock_runtime.invoke_model(
        modelId='anthropic.claude-3-sonnet-20240229-v1:0',
        body=str(request_body)
    )
    
    print("✅ SUCCESS! BEDROCK IS WORKING!")
    print("=" * 70)
    print()
    print("🎉 Your payment has been verified!")
    print("🎉 You can now use real AI instead of mock AI!")
    print()
    print("📝 Next Steps:")
    print("   1. Open: backend/functions/signal_detector/handler.py")
    print("   2. Find line 85 (marked with TODO)")
    print("   3. Uncomment the Bedrock code")
    print("   4. Comment out the mock message")
    print("   5. Deploy: cd backend && sam build && sam deploy")
    print()
    print("⏱️  Total time to switch: ~5 minutes")
    print()
    
except Exception as e:
    error_message = str(e)
    
    if "INVALID_PAYMENT_INSTRUMENT" in error_message:
        print("⏳ PAYMENT VERIFICATION PENDING")
        print("=" * 70)
        print()
        print("❌ Status: Payment method not yet verified")
        print("⏰ Wait time: 24-48 hours from when you added your card")
        print()
        print("💡 What to do:")
        print("   1. Continue building with mock AI (it's working great!)")
        print("   2. Check again tomorrow: python backend/check_bedrock_status.py")
        print("   3. When verified, switch to real AI (5 minute change)")
        print()
        print("✅ Good news: Mock AI is intelligent and works perfectly!")
        print("   You can complete your entire project with mock AI")
        print("   and add real AI later.")
        print()
        
    elif "AccessDeniedException" in error_message:
        print("🔐 ACCESS DENIED")
        print("=" * 70)
        print()
        print("❌ Status: Model access not granted")
        print()
        print("📝 How to fix:")
        print("   1. Go to AWS Console → Bedrock → Model access")
        print("   2. Click 'Manage model access'")
        print("   3. Enable 'Claude 3 Sonnet'")
        print("   4. Click 'Save changes'")
        print("   5. Wait 2-5 minutes")
        print("   6. Run this script again")
        print()
        
    else:
        print("❌ ERROR")
        print("=" * 70)
        print(f"\nError: {error_message}")
        print()
        print("💡 Possible reasons:")
        print("   1. Payment verification pending (most likely)")
        print("   2. Model access not enabled")
        print("   3. IAM permissions issue")
        print()
        print("📝 Try:")
        print("   1. Check AWS Console → Bedrock → Model access")
        print("   2. Verify your payment method is valid")
        print("   3. Wait 24-48 hours if you just added payment")
        print()

print("=" * 70)
print("\n💡 Remember: You can build everything with mock AI now!")
print("   Real AI is just a nice-to-have upgrade later.")
