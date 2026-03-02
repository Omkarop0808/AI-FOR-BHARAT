"""
Test the Feedback DynamoDB GSI (Global Secondary Index)
"""

import boto3
import os
from dotenv import load_dotenv

load_dotenv()

print("\n" + "="*70)
print("🧪 TESTING FEEDBACK GSI (feedback-type-index)")
print("="*70)

AWS_REGION = os.getenv('AWS_REGION', 'ap-south-1')
dynamodb = boto3.resource('dynamodb', region_name=AWS_REGION)
table = dynamodb.Table('CodePartner-Feedback-dev')

# Test querying by feedback_type using GSI
print("\nQuerying feedback by type using GSI...")

feedback_types = ['signal', 'risk_alert', 'explanation', 'retrospective', 'session']

for feedback_type in feedback_types:
    try:
        response = table.query(
            IndexName='feedback-type-index',
            KeyConditionExpression='feedback_type = :type',
            ExpressionAttributeValues={
                ':type': feedback_type
            },
            Limit=5
        )
        
        items = response.get('Items', [])
        print(f"\n✅ {feedback_type}: Found {len(items)} items")
        
        for item in items:
            print(f"   - {item.get('feedback_id')[:8]}... | {item.get('rating')} | {item.get('created_at')}")
            
    except Exception as e:
        print(f"❌ Error querying {feedback_type}: {e}")

print("\n" + "="*70)
print("✅ GSI TESTING COMPLETE!")
print("="*70)
print("""
The GSI allows efficient querying of feedback by type:
- Query all signal feedback
- Query all risk_alert feedback
- Query all explanation feedback
- Query all retrospective feedback
- Query all session feedback

This is useful for:
- Analytics dashboards
- Feedback reports by feature
- System improvement analysis
""")
