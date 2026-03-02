"""Get Cognito User Pool Client ID"""
import boto3
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(env_path)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
COGNITO_USER_POOL_ID = os.getenv('COGNITO_USER_POOL_ID')

cognito = boto3.client('cognito-idp', region_name=AWS_REGION)

print(f"User Pool ID: {COGNITO_USER_POOL_ID}")
print("\nUser Pool Clients:")

try:
    response = cognito.list_user_pool_clients(
        UserPoolId=COGNITO_USER_POOL_ID,
        MaxResults=60
    )
    
    for client in response['UserPoolClients']:
        print(f"  - {client['ClientName']}: {client['ClientId']}")
        
except Exception as e:
    print(f"Error: {e}")
