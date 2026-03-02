"""
Simple validation script for Feedback Lambda
Tests the handler directly without pytest
"""

import json
import sys
import os

# Add functions directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'functions', 'feedback'))

# Mock AWS services before importing handler
from unittest.mock import Mock, patch, MagicMock

# Mock boto3 before importing handler
mock_dynamodb = Mock()
mock_bedrock = Mock()

with patch.dict('sys.modules', {
    'boto3': Mock(
        resource=Mock(return_value=mock_dynamodb),
        client=Mock(return_value=mock_bedrock)
    )
}):
    import handler

print("\n" + "="*60)
print("Feedback Lambda Validation Tests")
print("="*60 + "\n")

# Test 1: Thumbs up feedback
print("Test 1: Thumbs up feedback...")
with patch('handler.dynamodb') as mock_db:
    mock_table = Mock()
    mock_db.Table.return_value = mock_table
    mock_table.put_item.return_value = {}
    
    event = {
        'body': json.dumps({
            'user_id': 'test-user-123',
            'session_id': 'test-session-456',
            'feedback_type': 'signal',
            'quick_feedback': 'thumbs_up',
            'context': {
                'feature_id': 'signal-789',
                'feature_type': 'time_waste_alert',
                'timestamp': '2024-01-15T10:30:00Z'
            }
        })
    }
    
    response = handler.lambda_handler(event, None)
    assert response['statusCode'] == 200, f"Expected 200, got {response['statusCode']}"
    body = json.loads(response['body'])
    assert body['success'] is True, "Expected success=True"
    assert 'feedback_id' in body, "Expected feedback_id in response"
    print("✅ PASSED: Thumbs up feedback\n")

# Test 2: Thumbs down feedback
print("Test 2: Thumbs down feedback...")
with patch('handler.dynamodb') as mock_db:
    mock_table = Mock()
    mock_db.Table.return_value = mock_table
    mock_table.put_item.return_value = {}
    
    event = {
        'body': json.dumps({
            'user_id': 'test-user-123',
            'session_id': 'test-session-456',
            'feedback_type': 'risk_alert',
            'quick_feedback': 'thumbs_down',
            'context': {}
        })
    }
    
    response = handler.lambda_handler(event, None)
    assert response['statusCode'] == 200, f"Expected 200, got {response['statusCode']}"
    print("✅ PASSED: Thumbs down feedback\n")

# Test 3: Detailed feedback
print("Test 3: Detailed feedback with AI analysis...")
with patch('handler.dynamodb') as mock_db, \
     patch('handler.bedrock_runtime') as mock_bedrock_client:
    
    mock_table = Mock()
    mock_db.Table.return_value = mock_table
    mock_table.put_item.return_value = {}
    
    # Mock Bedrock response
    mock_bedrock_client.invoke_model.return_value = {
        'body': MagicMock(read=lambda: json.dumps({
            'content': [{
                'text': 'User found the explanation helpful and clear.'
            }]
        }).encode())
    }
    
    event = {
        'body': json.dumps({
            'user_id': 'test-user-123',
            'session_id': 'test-session-456',
            'feedback_type': 'explanation',
            'rating': 'positive',
            'detailed_feedback': 'The voice explanation was very clear!',
            'context': {}
        })
    }
    
    response = handler.lambda_handler(event, None)
    assert response['statusCode'] == 200, f"Expected 200, got {response['statusCode']}"
    print("✅ PASSED: Detailed feedback with AI analysis\n")

# Test 4: Categorization logic
print("Test 4: Feedback categorization...")
result = handler.analyze_feedback({
    'rating': 'positive',
    'detailed_feedback': 'Great feature!',
    'feedback_type': 'signal'
})
assert result['is_valid'] is True, "Expected valid=True for detailed positive feedback"
assert result['requires_review'] is False, "Expected requires_review=False for positive feedback"

result = handler.analyze_feedback({
    'rating': 'negative',
    'detailed_feedback': 'This is confusing',
    'feedback_type': 'risk_alert'
})
assert result['is_valid'] is True, "Expected valid=True for detailed negative feedback"
assert result['requires_review'] is True, "Expected requires_review=True for negative feedback"

result = handler.analyze_feedback({
    'rating': 'positive',
    'detailed_feedback': '',
    'feedback_type': 'signal'
})
assert result['is_valid'] is False, "Expected valid=False for quick feedback only"
print("✅ PASSED: Feedback categorization\n")

# Test 5: Missing required fields
print("Test 5: Validation of required fields...")
event = {
    'body': json.dumps({
        'session_id': 'test-session-456',
        'feedback_type': 'signal'
    })
}
response = handler.lambda_handler(event, None)
assert response['statusCode'] == 400, f"Expected 400, got {response['statusCode']}"
body = json.loads(response['body'])
assert 'error' in body, "Expected error in response"
print("✅ PASSED: Missing required fields validation\n")

# Test 6: Invalid feedback type
print("Test 6: Invalid feedback type validation...")
event = {
    'body': json.dumps({
        'user_id': 'test-user-123',
        'session_id': 'test-session-456',
        'feedback_type': 'invalid_type'
    })
}
response = handler.lambda_handler(event, None)
assert response['statusCode'] == 400, f"Expected 400, got {response['statusCode']}"
body = json.loads(response['body'])
assert 'Invalid feedback_type' in body['error'], "Expected 'Invalid feedback_type' in error"
print("✅ PASSED: Invalid feedback type validation\n")

# Test 7: All valid feedback types
print("Test 7: All valid feedback types...")
valid_types = ['signal', 'risk_alert', 'explanation', 'retrospective', 'session']
with patch('handler.dynamodb') as mock_db:
    mock_table = Mock()
    mock_db.Table.return_value = mock_table
    mock_table.put_item.return_value = {}
    
    for feedback_type in valid_types:
        event = {
            'body': json.dumps({
                'user_id': 'test-user-123',
                'session_id': 'test-session-456',
                'feedback_type': feedback_type,
                'quick_feedback': 'thumbs_up',
                'context': {}
            })
        }
        response = handler.lambda_handler(event, None)
        assert response['statusCode'] == 200, f"Expected 200 for {feedback_type}, got {response['statusCode']}"
        print(f"  ✓ {feedback_type}")

print("✅ PASSED: All valid feedback types\n")

print("="*60)
print("✅ ALL TESTS PASSED!")
print("="*60 + "\n")
