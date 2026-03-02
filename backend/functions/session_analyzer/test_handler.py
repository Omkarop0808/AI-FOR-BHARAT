"""
Test script for Session Analyzer Lambda
Tests retrospective generation, growth metrics, and recommendations
"""

import json
from handler import (
    calculate_time_allocation,
    calculate_productivity_metrics,
    detect_habit_patterns,
    calculate_growth_metrics,
    calculate_debugging_speed,
    calculate_code_quality,
    generate_fallback_insights,
    format_duration,
    generate_retrospective
)


def test_time_allocation():
    """Test time allocation calculation"""
    print("\n=== Testing Time Allocation Calculation ===")
    
    session_data = {
        'duration_ms': 3600000,  # 1 hour
        'productive_time_ms': 2700000,  # 45 minutes
        'debugging_time_ms': 540000,    # 9 minutes
        'stuck_time_ms': 180000,        # 3 minutes
        'idle_time_ms': 180000          # 3 minutes
    }
    
    result = calculate_time_allocation(session_data)
    print(f"Time allocation: {json.dumps(result, indent=2)}")
    
    # Assertions
    assert result['productive'] == 75.0, f"Expected 75.0% productive, got {result['productive']}"
    assert result['debugging'] == 15.0, f"Expected 15.0% debugging, got {result['debugging']}"
    assert result['stuck'] == 5.0, f"Expected 5.0% stuck, got {result['stuck']}"
    assert result['idle'] == 5.0, f"Expected 5.0% idle, got {result['idle']}"
    
    # Test with zero duration
    zero_session = {'duration_ms': 0}
    zero_result = calculate_time_allocation(zero_session)
    assert all(v == 0 for v in zero_result.values()), "Zero duration should return all zeros"
    
    print("✅ Time allocation calculation test passed!")


def test_productivity_metrics():
    """Test productivity metrics calculation"""
    print("\n=== Testing Productivity Metrics Calculation ===")
    
    session_data = {
        'duration_ms': 3600000,  # 1 hour
        'productive_time_ms': 2700000,
        'debugging_time_ms': 540000,
        'stuck_time_ms': 180000,
        'idle_time_ms': 180000,
        'file_changes': 8,
        'signals_received': 5,
        'signals_accepted': 4,
        'risks_detected': 3,
        'risks_fixed': 3
    }
    
    time_allocation = calculate_time_allocation(session_data)
    result = calculate_productivity_metrics(session_data, time_allocation)
    
    print(f"Productivity metrics: {json.dumps(result, indent=2)}")
    
    # Assertions
    assert 'productivity_score' in result, "Should include productivity_score"
    assert 'focus_score' in result, "Should include focus_score"
    assert 'efficiency_score' in result, "Should include efficiency_score"
    
    assert 0 <= result['productivity_score'] <= 100, "Productivity score should be 0-100"
    assert 0 <= result['focus_score'] <= 100, "Focus score should be 0-100"
    assert 0 <= result['efficiency_score'] <= 100, "Efficiency score should be 0-100"
    
    # High productivity should result in high score
    assert result['productivity_score'] >= 60, f"High productive time should yield high score, got {result['productivity_score']}"
    
    # Good signal acceptance and risk fixing should boost efficiency
    assert result['efficiency_score'] >= 85, f"Good acceptance/fix rates should yield high efficiency, got {result['efficiency_score']}"
    
    print("✅ Productivity metrics calculation test passed!")


def test_habit_pattern_detection():
    """Test habit pattern detection"""
    print("\n=== Testing Habit Pattern Detection ===")
    
    # Test high debugging time pattern
    session_data_high_debug = {
        'duration_ms': 3600000,
        'debugging_time_ms': 1800000,  # 50% debugging
        'stuck_time_ms': 0,
        'signals_received': 5,
      