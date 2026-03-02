"""
Update Context Analyzer Lambda function with the regex fix
"""

import zipfile
import os
import boto3

print("Creating deployment package for Context Analyzer...")

# Create zip file
zip_path = 'context_analyzer_update.zip'
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
    # Add handler.py
    handler_path = 'functions/context_analyzer/handler.py'
    zipf.write(handler_path, 'handler.py')
    print(f"✅ Added {handler_path}")
    
    # Add requirements.txt
    req_path = 'functions/context_analyzer/requirements.txt'
    if os.path.exists(req_path):
        zipf.write(req_path, 'requirements.txt')
        print(f"✅ Added {req_path}")

print(f"\n✅ Created {zip_path}")
print(f"   Size: {os.path.getsize(zip_path)} bytes")

# Update Lambda function
print("\nUpdating Lambda function...")
lambda_client = boto3.client('lambda', region_name='ap-south-1')

try:
    with open(zip_path, 'rb') as f:
        zip_content = f.read()
    
    response = lambda_client.update_function_code(
        FunctionName='CodePartner-ContextAnalyzer-dev',
        ZipFile=zip_content
    )
    
    print(f"✅ Lambda function updated successfully!")
    print(f"   Function: {response['FunctionName']}")
    print(f"   Version: {response['Version']}")
    print(f"   Last Modified: {response['LastModified']}")
    print(f"   Code Size: {response['CodeSize']} bytes")
    
    # Clean up
    os.remove(zip_path)
    print(f"\n✅ Cleaned up {zip_path}")
    
except Exception as e:
    print(f"❌ Error updating Lambda function: {e}")
    import traceback
    traceback.print_exc()
