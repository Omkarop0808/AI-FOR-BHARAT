"""
Test script for Session Analyzer Lambda function
"""

import json
import sys
import os

# Add the function directory to the path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'functions', 'session_analyzer'))

# Mock boto3 before importing handler
import unittest.mock as mock

# Mock DynamoDB and Bedrock
mock_dynamodb = mock.MagicMock()
mock_bedrock = mock.MagicMock()

# Mock the boto3 clients
with mock.patch('boto3.resource', return_value=mock_dynamodb):
    with mock.patch('boto3.client', return_value=mock_bedrock):
        import handler

def test_session_analyzer():
    """Test the session analyzer with sample data"""
    
    # Mock DynamoDB table
    mock_table = mock.MagicMock()
    mock_dynamodb.Table.return_value = mock_table
    
    # Mock query response (empty historical sessions)
    mock_table.query.return_value = {'Items': []}
    
    # Mock update_item response
    mock_table.update_item.return_value = {}
    
    # Mock Bedrock response
    mock_bedrock.invoke_model.return_value = {
        'body': mock.MagicMock(read=lambda: json.dumps({
            'content': [{
                'text': json.dumps({
                    'achievements': [
                        {
                            'title': 'High Productivity',
                            'description': 'Maintained excellent focus throughout the session',
                            'icon': '🚀'
                        },
                        {
                            'title': 'Quality Code',
                            'description': 'Fixed all detected production risks',
                            'icon': '✅'
                        }
                    ],
                    'improvement_areas': [
                        {
                            'area': 'Testing',
                            'description': 'Consider adding more unit tests',
                            'priority': 'medium'
                        }
                    ],
                    'recommendations': [
                        {
                            'title': 'Test-Driven Development',
                            'description': 'Write tests before implementing features',
                            'resources': ['https://martinfowler.com/bliki/TestDrivenDevelopment.html']
                        }
                    ]
                })
            }]
        }).encode())
    }
    
    # Sample session data
    event = {
        'body': json.dumps({
            'user_id': 'test-user-123',
            'session_id': 'session-456',
            'session_data': {
                'start_time': '2024-01-15T10:00:00Z',
                'end_time': '2024-01-15T12:30:00Z',
                'duration_ms': 9000000,  # 2.5 hours
                'productive_time_ms': 6300000,  # 70%
                'debugging_time_ms': 1800000,   # 20%
                'stuck_time_ms': 450000,        # 5%
                'idle_time_ms': 450000,         # 5%
                'file_changes': 15,
                'signals_received': 5,
                'signals_accepted': 4,
                'risks_detected': 3,
                'risks_fixed': 3
            }
        })
    }
    
    # Call the handler
    response = handler.lambda_handler(event, None)
    
    # Parse response
    assert response['statusCode'] == 200, f"Expected 200, got {response['statusCode']}"
    
    body = json.loads(response['body'])
    assert body['success'] == True, "Expected success=True"
    assert 'retrospective' in body, "Missing retrospective in response"
    
    retrospective = body['retrospective']
    
    # Verify structure
    assert 'summary' in retrospective, "Missing summary"
    assert 'time_allocation' in retrospective, "Missing time_allocation"
    assert 'achievements' in retrospective, "Missing achievements"
    assert 'improvement_areas' in retrospective, "Missing improvement_areas"
    assert 'recommendations' in retrospective, "Missing recommendations"
    assert 'habit_patterns' in retrospective, "Missing habit_patterns"
    assert 'growth_metrics' in retrospective, "Missing growth_metrics"
    
    # Verify summary
    summary = retrospective['summary']
    assert 'duration' in summary, "Missing duration"
    assert 'productivity_score' in summary, "Missing productivity_score"
    assert 'focus_score' in summary, "Missing focus_score"
    assert 'efficiency_score' in summary, "Missing efficiency_score"
    
    print("✅ Summary:")
    print(f"   Duration: {summary['duration']}")
    print(f"   Productivity: {summary['productivity_score']}/100")
    print(f"   Focus: {summary['focus_score']}/100")
    print(f"   Efficiency: {summary['efficiency_score']}/100")
    
    # Verify time allocation
    time_allocation = retrospective['time_allocation']
    assert time_allocation['productive'] == 70.0, f"Expected 70%, got {time_allocation['productive']}%"
    assert time_allocation['debugging'] == 20.0, f"Expected 20%, got {time_allocation['debugging']}%"
    
    print("\n✅ Time Allocation:")
    print(f"   Productive: {time_allocation['productive']}%")
    print(f"   Debugging: {time_allocation['debugging']}%")
    print(f"   Stuck: {time_allocation['stuck']}%")
    print(f"   Idle: {time_allocation['idle']}%")
    
    # Verify achievements
    achievements = retrospective['achievements']
    assert len(achievements) > 0, "No achievements generated"
    assert all('title' in a and 'description' in a and 'icon' in a for a in achievements), \
        "Achievement missing required fields"
    
    print(f"\n✅ Achievements ({len(achievements)}):")
    for achievement in achievements:
        print(f"   {achievement['icon']} {achievement['title']}: {achievement['description']}")
    
    # Verify improvement areas
    improvement_areas = retrospective['improvement_areas']
    assert len(improvement_areas) > 0, "No improvement areas generated"
    assert all('area' in i and 'description' in i and 'priority' in i for i in improvement_areas), \
        "Improvement area missing required fields"
    
    print(f"\n✅ Improvement Areas ({len(improvement_areas)}):")
    for area in improvement_areas:
        print(f"   [{area['priority'].upper()}] {area['area']}: {area['description']}")
    
    # Verify recommendations
    recommendations = retrospective['recommendations']
    assert len(recommendations) > 0, "No recommendations generated"
    assert all('title' in r and 'description' in r and 'resources' in r for r in recommendations), \
        "Recommendation missing required fields"
    
    print(f"\n✅ Recommendations ({len(recommendations)}):")
    for rec in recommendations:
        print(f"   {rec['title']}: {rec['description']}")
        print(f"      Resources: {', '.join(rec['resources'][:2])}")
    
    # Verify growth metrics
    growth_metrics = retrospective['growth_metrics']
    assert 'debugging_speed' in growth_metrics, "Missing debugging_speed metric"
    assert 'code_quality' in growth_metrics, "Missing code_quality metric"
    
    debugging_speed = growth_metrics['debugging_speed']
    assert 'current' in debugging_speed and 'previous' in debugging_speed, \
        "Debugging speed missing current/previous"
    assert 'trend' in debugging_speed and 'stars' in debugging_speed, \
        "Debugging speed missing trend/stars"
    assert 1 <= debugging_speed['stars'] <= 5, "Stars must be 1-5"
    
    code_quality = growth_metrics['code_quality']
    assert 'current' in code_quality and 'previous' in code_quality, \
        "Code quality missing current/previous"
    assert 'trend' in code_quality and 'stars' in code_quality, \
        "Code quality missing trend/stars"
    assert 1 <= code_quality['stars'] <= 5, "Stars must be 1-5"
    
    print(f"\n✅ Growth Metrics:")
    print(f"   Debugging Speed: {debugging_speed['current']}% (trend: {debugging_speed['trend']}) {'⭐' * debugging_speed['stars']}")
    print(f"   Code Quality: {code_quality['current']}/100 (trend: {code_quality['trend']}) {'⭐' * code_quality['stars']}")
    
    # Verify DynamoDB storage was called
    assert mock_table.update_item.called, "Retrospective was not stored in DynamoDB"
    
    print("\n✅ Retrospective stored in DynamoDB")
    
    print("\n" + "="*60)
    print("✅ ALL TESTS PASSED!")
    print("="*60)
    print("\nSession Analyzer Lambda is working correctly!")
    print("\nImplemented features:")
    print("  ✅ Sub-task 6.1: Session data collection and processing")
    print("  ✅ Sub-task 6.2: Habit pattern detection")
    print("  ✅ Sub-task 6.3: AI-powered insights with Bedrock Claude")
    print("  ✅ Sub-task 6.4: Growth tracking metrics with star ratings")
    print("  ✅ Sub-task 6.5: Retrospective storage to DynamoDB")


if __name__ == '__main__':
    try:
        test_session_analyzer()
    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
