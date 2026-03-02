"""Check which Bedrock models are available"""
import boto3
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
load_dotenv(env_path)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')

print("=" * 60)
print("🔍 Checking Available Bedrock Models")
print("=" * 60)

bedrock = boto3.client('bedrock', region_name=AWS_REGION)

try:
    response = bedrock.list_foundation_models()
    
    print(f"\nFound {len(response['modelSummaries'])} models in {AWS_REGION}:")
    print()
    
    for model in response['modelSummaries']:
        model_id = model['modelId']
        model_name = model.get('modelName', 'Unknown')
        provider = model.get('providerName', 'Unknown')
        
        print(f"✓ {provider} - {model_name}")
        print(f"  ID: {model_id}")
        print()
        
except Exception as e:
    print(f"❌ Error: {e}")
    print("\nThis might mean:")
    print("1. Bedrock is not available in your region")
    print("2. Or you need to enable Bedrock service first")
