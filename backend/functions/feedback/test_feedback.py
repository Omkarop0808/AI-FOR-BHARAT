"""
Unit tests for Feedback Lambda Function
Tests feedback storage, categorization, and validation
"""

import json
import os
import sys
from datetime import datetime
from unittest.mock import Mock, patch, MagicMock

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(__file__))

import handler


def test_feedback_storage_thumbs_up():
    """Test feedback storage with thumbs_up quick feedback"""
    
    # Mock DynamoDB
    with patch('handler.dynamodb') as mock_dynamodb:
        mock_table = Mock()
        mock_dynamodb.Table.return_value = mock_table
        mock_table.put_item.return_value = {}
        
        # Test event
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
        
        # Call handler
        response = handler.lambda_handler(event, None)
        
        # Verify response
        assert response['statusCode'] == 200
        body = json.loads(response['body'])
        assert body['success'] is True
        assert 'feedback_id' in body
        assert body['message'] == 'Thank you for your feedback!'
        
        # Verify DynamoDB was called
        mock_table.put_item.assert_called_once()
        call_args = mock_table.put_item.call_args[1]
        item = call_args['Item']
        
        assert item['user_id'] == 'test-user-123'
        assert item['session_id'] == 'test-session-456'
        assert item['feedback_type'] == 'signal'
        assert item['quick_feedback'] == 'thumbs_up'
        assert item['rating'] == 'positive'
        assert item['is_valid'] is False  # Quick feedback only, not valid
        
        print("✅ Test passed: Feedback storage with thumbs_up")


def test_feedback_storage_thumbs_down():
    """Test feedback storage with thumbs_down quick feedback"""
    
    # Mock DynamoDB
    with patch('handler.dynamodb') as mock_dynamodb:
        mock_table = Mock()
        mock_dynamodb.Table.return_value = mock_table
        mock_table.put_item.return_value = {}
        
        # Test event
        event = {
            'body': json.dumps({
                'user_id': 'test-user-123',
                'session_id': 'test-session-456',
                'feedback_type': 'risk_alert',
                'quick_feedback': 'thumbs_down',
                'context': {
                    'feature_id': 'risk-789',
                    'feature_type': 'security_vulnerability',
                    'timestamp': '2024-01-15T10:30:00Z'
                }
            })
        }
        
        # Call handler
        response = handler.lambda_handler(event, None)
        
        # Verify response
        assert response['statusCode'] == 200
        body = json.loads(response['body'])
        assert body['success'] is True
        
        # Verify DynamoDB was called
        mock_table.put_item.assert_called_once()
        call_args = mock_table.put_item.call_args[1]
        item = call_args['Item']
        
        assert item['quick_feedback'] == 'thumbs_down'
        assert item['rating'] == 'negative'
        assert item['is_valid'] is False  # Quick feedback only, not valid
        
        print("✅ Test passed: Feedback storage with thumbs_down")


def test_feedback_with_detailed_text():
    """Test feedback storage with detailed feedback text"""
    
    # Mock DynamoDB and Bedrock
    with patch('handler.dynamodb') as mock_dynamodb, \
         patch('handler.bedrock_runtime') as mock_bedrock:
        
        mock_table = Mock()
        mock_dynamodb.Table.return_value = mock_table
        mock_table.put_item.return_value = {}
        
        # Mock Bedrock response
        mock_bedrock.invoke_model.return_value = {
            'body': MagicMock(read=lambda: json.dumps({
                'content': [{
                    'text': 'User found the signal helpful for debugging. The timing was appropriate and the suggestion was actionable.'
                }]
            }).encode())
        }
        
        # Test event with detailed feedback
        event = {
            'body': json.dumps({
                'user_id': 'test-user-123',
                'session_id': 'test-session-456',
                'feedback_type': 'explanation',
                'rating': 'positive',
                'quick_feedback': 'thumbs_up',
                'detailed_feedback': 'The voice explanation was very clear and helped me understand promises better!',
                'context': {
                    'feature_id': 'explanation-789',
                    'feature_type': 'voice_explanation',
                    'timestamp': '2024-01-15T10:30:00Z'
                }
            })
        }
        
        # Call handler
        response = handler.lambda_handler(event, None)
        
        # Verify response
        assert response['statusCode'] == 200
        body = json.loads(response['body'])
        assert body['success'] is True
        
        # Verify DynamoDB was called
        mock_table.put_item.assert_called_once()
        call_args = mock_table.put_item.call_args[1]
        item = call_args['Item']
        
        assert item['detailed_feedback'] == 'The voice explanation was very clear and helped me understand promises better!'
        assert item['is_valid'] is True  # Detailed feedback makes it valid
        assert 'insights' in item  # AI insights should be extracted
        
        print("✅ Test passed: Feedback with detailed text")


def test_categorization_logic():
    """Test feedback categorization logic"""
    
    # Test positive feedback with details (valid)
    result = handler.analyze_feedback({
        'rating': 'positive',
        'detailed_feedback': 'Great feature!',
        'feedback_type': 'signal'
    })
    assert result['is_valid'] is True
    assert result['requires_review'] is False
    
    # Test negative feedback with details (valid, requires review)
    result = handler.analyze_feedback({
        'rating': 'negative',
        'detailed_feedback': 'This feature is confusing',
        'feedback_type': 'risk_alert'
    })
    assert result['is_valid'] is True
    assert result['requires_review'] is True
    
    # Test quick feedback only (not valid)
    result = handler.analyze_feedback({
        'rating': 'positive',
        'detailed_feedback': '',
        'feedback_type': 'signal'
    })
    assert result['is_valid'] is False
    assert result['requires_review'] is False
    
    print("✅ Test passed: Categorization logic")


def test_missing_required_fields():
    """Test validation of required fields"""
    
    # Test missing user_id
    event = {
        'body': json.dumps({
            'session_id': 'test-session-456',
            'feedback_type': 'signal'
        })
    }
    
    response = handler.lambda_handler(event, None)
    assert response['statusCode'] == 400
    body = json.loads(response['body'])
    assert 'error' in body
    
    print("✅ Test passed: Missing required fields validation")


def test_invalid_feedback_type():
    """Test validation of feedback_type"""
    
    event = {
        'body': json.dumps({
            'user_id': 'test-user-123',
            'session_id': 'test-session-456',
            'feedback_type': 'invalid_type'
        })
    }
    
    response = handler.lambda_handler(event, None)
    assert response['statusCode'] == 400
    body = json.loads(response['body'])
    assert 'Invalid feedback_type' in body['error']
    
    print("✅ Test passed: Invalid feedback_type validation")


def test_all_feedback_types():
    """Test all valid feedback types"""
    
    valid_types = ['signal', 'risk_alert', 'explanation', 'retrospective', 'session']
    
    with patch('handler.dynamodb') as mock_dynamodb:
        mock_table = Mock()
        mock_dynamodb.Table.return_value = mock_table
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
            assert response['statusCode'] == 200
            
            print(f"✅ Test passed: Feedback type '{feedback_type}'")


def run_all_tests():
    """Run all unit tests"""
    print("\n" + "="*60)
    print("Running Feedback Lambda Unit Tests")
    print("="*60 + "\n")
    
    try:
        test_feedback_storage_thumbs_up()
        test_feedback_storage_thumbs_down()
        test_feedback_with_detailed_text()
        test_categorization_logic()
        test_missing_required_fields()
        test_invalid_feedback_type()
        test_all_feedback_types()
        
        print("\n" + "="*60)
        print("✅ ALL TESTS PASSED!")
        print("="*60 + "\n")
        
    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}\n")
        raise
    except Exception as e:
        print(f"\n❌ ERROR: {e}\n")
        raise


if __name__ == '__main__':
    run_all_tests()
