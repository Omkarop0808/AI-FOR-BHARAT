"""
Quick deploy - Update Signal Detector Lambda only
No SAM build needed, just zip and upload
"""

import boto3
import zipfile
import os
from pathlib import Path

print("\n" + "="*70)
print("🚀 QUICK DEPLOY - Signal Detector Lambda")
print("="*70)

# Initialize Lambda client
lambda_client = boto3.client('lambda', region_name='ap-south-1')

# Create zip file
print("\n📦 Creating deployment package...")
zip_path = 'signal_detector_deploy.zip'

with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
    # Add handler.py
    handler_path = 'functions/signal_detector/handler.py'
    zipf.write(handler_path, 'handler.py')
    print(f"   ✓ Added {handler_path}")

print(f"   ✓ Package created: {zip_path}")

# Upload to Lambda
print("\n🚀 Uploading to AWS Lambda...")
try:
    with open(zip_path, 'rb') as f:
        zip_content = f.read()
    
    response = lambda_client.update_function_code(
        FunctionName='CodePartner-SignalDetector-dev',
        ZipFile=zip_content
    )
    
    print("   ✓ Upload successful!")
    print(f"   Function: {response['FunctionName']}")
    print(f"   Runtime: {response['Runtime']}")
    print(f"   Last Modified: {response['LastModified']}")
    
    print("\n✅ DEPLOYMENT COMPLETE!")
    print("   → Signal Detector updated with mock AI")
    print("   → Ready to test!")
    
except Exception as e:
    print(f"\n❌ Deployment failed: {e}")
    print("\n💡 This might mean:")
    print("   1. Lambda function doesn't exist yet")
    print("   2. AWS credentials issue")
    print("   3. Permission denied")

# Cleanup
if os.path.exists(zip_path):
    os.remove(zip_path)
    print(f"\n🧹 Cleaned up {zip_path}")

print("\n" + "="*70)
print("🧪 TEST NOW:")
print("="*70)
print("python test_deployed_lambda.py")
print("="*70)
