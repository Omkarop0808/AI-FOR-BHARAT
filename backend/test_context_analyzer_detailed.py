"""
Detailed test for Context Analyzer to see full error
"""

import boto3
import json
import time

lambda_client = boto3.client('lambda', region_name='ap-south-1')
logs_client = boto3.client('logs', region_name='ap-south-1')

print("Testing Context Analyzer with detailed error logging...")
print("=" * 80)

# Simple test payload
payload = {
    "httpMethod": "POST",
    "pathParameters": {
        "projectId": f"test-{int(time.time())}"
    },
    "body": json.dumps({
        "files": [
            {
                "path": "test.js",
                "content": "const x = 1;",
                "language": "javascript"
            }
        ]
    })
}

print("\nInvoking Lambda function...")
response = lambda_client.invoke(
    FunctionName='CodePartner-ContextAnalyzer-dev',
    InvocationType='RequestResponse',
    Payload=json.dumps(payload),
    LogType='Tail'  # Get logs
)

result = json.loads(response['Payload'].read())

print(f"\nStatus Code: {result.get('statusCode')}")
print(f"Response: {json.dumps(result, indent=2)}")

# Get logs
if 'LogResult' in response:
    import base64
    log_output = base64.b64decode(response['LogResult']).decode('utf-8')
    print("\n" + "=" * 80)
    print("LAMBDA LOGS:")
    print("=" * 80)
    print(log_output)
    print("=" * 80)
