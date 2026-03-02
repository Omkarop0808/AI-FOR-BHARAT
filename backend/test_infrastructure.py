"""
CodePartner - Infrastructure Verification Script
Tests all deployed AWS resources to ensure they're working correctly
"""

import boto3
import json
import os
import sys
from datetime import datetime

# Add parent directory to path to load .env from root
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

try:
    from dotenv import load_dotenv
    # Load .env from parent directory
    env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env')
    load_dotenv(env_path)
except ImportError:
    print("⚠️  python-dotenv not installed. Install with: pip install python-dotenv")
    sys.exit(1)

# AWS Configuration
AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
API_GATEWAY_URL = os.getenv('API_GATEWAY_URL')
COGNITO_USER_POOL_ID = os.getenv('COGNITO_USER_POOL_ID')
COGNITO_CLIENT_ID = os.getenv('COGNITO_CLIENT_ID')

# Initialize AWS clients
try:
    dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
    s3 = boto3.client('s3', region_name=AWS_REGION)
    lambda_client = boto3.client('lambda', region_name=AWS_REGION)
    cognito = boto3.client('cognito-idp', region_name=AWS_REGION)
    bedrock = boto3.client('bedrock-runtime', region_name=AWS_REGION)
    polly = boto3.client('polly', region_name=AWS_REGION)
except Exception as e:
    print(f"❌ Failed to initialize AWS clients: {e}")
    print("Make sure AWS credentials are configured correctly.")
    sys.exit(1)

def print_test(test_name, status, message=""):
    """Print test results with color coding"""
    status_symbol = "✅" if status else "❌"
    print(f"{status_symbol} {test_name}: {message}")
    return status

def test_dynamodb_tables():
    """Test all DynamoDB tables exist and are accessible"""
    print("\n📊 Testing DynamoDB Tables...")
    
    tables = [
        'CodePartner-Users-dev',
        'CodePartner-Sessions-dev',
        'CodePartner-Signals-dev',
        'CodePartner-ProductionRisks-dev',
        'CodePartner-Skills-dev',
        'CodePartner-Context-dev'
    ]
    
    all_passed = True
    for table_name in tables:
        try:
            table = dynamodb.Table(table_name)
            table.load()
            print_test(f"Table {table_name}", True, "EXISTS")
            
        except Exception as e:
            print_test(f"Table {table_name}", False, str(e))
            all_passed = False
    
    return all_passed

def test_s3_buckets():
    """Test S3 buckets exist and are accessible"""
    print("\n📦 Testing S3 Buckets...")
    
    buckets = [
        'codepartner-audio-dev-825979908576',
        'codepartner-context-dev-825979908576'
    ]
    
    all_passed = True
    for bucket_name in buckets:
        try:
            s3.head_bucket(Bucket=bucket_name)
            print_test(f"Bucket {bucket_name}", True, "EXISTS")
            
        except Exception as e:
            print_test(f"Bucket {bucket_name}", False, str(e))
            all_passed = False
    
    return all_passed

def test_lambda_functions():
    """Test all Lambda functions exist"""
    print("\n⚡ Testing Lambda Functions...")
    
    functions = [
        'CodePartner-SignalDetector-dev',
        'CodePartner-ProductionPredictor-dev',
        'CodePartner-VoiceExplainer-dev',
        'CodePartner-ContextAnalyzer-dev',
        'CodePartner-SessionAnalyzer-dev',
        'CodePartner-AdaptiveMentor-dev'
    ]
    
    all_passed = True
    for function_name in functions:
        try:
            response = lambda_client.get_function(FunctionName=function_name)
            print_test(f"Function {function_name}", True, "EXISTS")
                
        except Exception as e:
            print_test(f"Function {function_name}", False, str(e))
            all_passed = False
    
    return all_passed

def test_cognito():
    """Test Cognito User Pool"""
    print("\n🔐 Testing Cognito...")
    
    try:
        response = cognito.describe_user_pool(UserPoolId=COGNITO_USER_POOL_ID)
        print_test("Cognito User Pool", True, f"ID: {COGNITO_USER_POOL_ID}")
        
        response = cognito.describe_user_pool_client(
            UserPoolId=COGNITO_USER_POOL_ID,
            ClientId=COGNITO_CLIENT_ID
        )
        print_test("Cognito User Pool Client", True, f"ID: {COGNITO_CLIENT_ID}")
        
        return True
    except Exception as e:
        print_test("Cognito", False, str(e))
        return False

def test_bedrock():
    """Test Bedrock Claude access"""
    print("\n🤖 Testing Bedrock Claude...")
    
    try:
        test_prompt = "Say 'Hello from CodePartner!' in one sentence."
        
        response = bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 100,
                'messages': [
                    {'role': 'user', 'content': test_prompt}
                ]
            })
        )
        
        response_body = json.loads(response['body'].read())
        ai_response = response_body['content'][0]['text']
        
        print_test("Bedrock Claude", True, f"Response: {ai_response[:50]}...")
        return True
        
    except Exception as e:
        print_test("Bedrock Claude", False, str(e))
        return False

def test_polly():
    """Test Amazon Polly"""
    print("\n🔊 Testing Amazon Polly...")
    
    try:
        response = polly.synthesize_speech(
            Text='Hello from CodePartner',
            OutputFormat='mp3',
            VoiceId='Joanna',
            LanguageCode='en-US'
        )
        
        audio_stream = response['AudioStream'].read()
        if len(audio_stream) > 0:
            print_test("Polly English", True, f"Audio generated: {len(audio_stream)} bytes")
            return True
        else:
            print_test("Polly", False, "No audio generated")
            return False
            
    except Exception as e:
        print_test("Polly", False, str(e))
        return False

def main():
    """Run all infrastructure tests"""
    print("=" * 60)
    print("🚀 CodePartner - Infrastructure Verification")
    print("=" * 60)
    print(f"Region: {AWS_REGION}")
    print(f"API Gateway: {API_GATEWAY_URL}")
    print("=" * 60)
    
    results = {
        'DynamoDB': test_dynamodb_tables(),
        'S3': test_s3_buckets(),
        'Lambda': test_lambda_functions(),
        'Cognito': test_cognito(),
        'Bedrock': test_bedrock(),
        'Polly': test_polly()
    }
    
    print("\n" + "=" * 60)
    print("📊 FINAL RESULTS")
    print("=" * 60)
    
    all_passed = True
    for service, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{service}: {status}")
        if not passed:
            all_passed = False
    
    print("=" * 60)
    
    if all_passed:
        print("🎉 ALL TESTS PASSED! Infrastructure is ready!")
        print("\n✅ Next Step: Start Phase 1 - Implement Lambda Functions")
    else:
        print("⚠️  SOME TESTS FAILED! Please fix issues before proceeding.")
    
    print("=" * 60)

if __name__ == "__main__":
    main()
