"""List all deployed AWS resources"""
import boto3
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(env_path)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

lambda_client = boto3.client('lambda', region_name=AWS_REGION)
cognito = boto3.client('cognito-idp', region_name=AWS_REGION)

print("=" * 60)
print("📋 Listing Deployed AWS Resources")
print("=" * 60)

# List Lambda functions
print("\n⚡ Lambda Functions:")
try:
    response = lambda_client.list_functions()
    codepartner_functions = [f for f in response['Functions'] if 'codepartner' in f['FunctionName'].lower()]
    
    if codepartner_functions:
        for func in codepartner_functions:
            print(f"  - {func['FunctionName']}")
    else:
        print("  No CodePartner functions found")
except Exception as e:
    print(f"  Error: {e}")

# List Cognito User Pools
print("\n🔐 Cognito User Pools:")
try:
    response = cognito.list_user_pools(MaxResults=60)
    codepartner_pools = [p for p in response['UserPools'] if 'codepartner' in p['Name'].lower()]
    
    if codepartner_pools:
        for pool in codepartner_pools:
            print(f"  - {pool['Name']} (ID: {pool['Id']})")
    else:
        print("  No CodePartner user pools found")
except Exception as e:
    print(f"  Error: {e}")

print("=" * 60)
