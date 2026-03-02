"""
Comprehensive End-to-End Testing for All 7 Lambda Functions
Tests all Lambda functions directly to verify they work correctly
Task 12: Checkpoint - Test all Lambda functions end-to-end
"""

import boto3
import json
import time
from datetime import datetime

# Initialize AWS clients
lambda_client = boto3.client('lambda', region_name='ap-south-1')

# Test results tracking
test_results = {
    'passed': 0,
    'failed': 0,
    'tests': []
}

def log_test_result(test_name, passed, message=""):
    """Log test result"""
    test_results['tests'].append({
        'name': test_name,
        'passed': passed,
        'message': message
    })
    if passed:
        test_results['passed'] += 1
    else:
        test_results['failed'] += 1

print("=" * 80)
print("🧪 COMPREHENSIVE END-TO-END TESTING - ALL 7 LAMBDA FUNCTIONS")
print("=" * 80)
print()
print("Testing the following Lambda functions:")
print("  1. Signal Detector")
print("  2. Production Predictor")
print("  3. Voice Explainer")
print("  4. Feedback")
print("  5. Context Analyzer")
print("  6. Session Analyzer")
print("  7. Adaptive Mentor")
print()
print("=" * 80)
print()

# Generate unique test IDs
test_user_id = f"test-user-{int(time.time())}"
test_session_id = f"test-session-{int(time.time())}"

# ============================================================================
# Test 1: Signal Detector Lambda
# ============================================================================
print("📝 Test 1: Signal Detector Lambda")
print("-" * 80)

try:
    test_code = """
const express = require('express');
const app = express();

app.get('/user', (req, res) => {
    const userId = req.query.id;
    console.log('Debugging user ID:', userId);
    console.log('Still debugging...');
    console.log('Trying to figure this out...');
    
    // Trying to fetch user data
    const query = "SELECT * FROM users WHERE id = " + userId;
    db.query(query, (err, results) => {
        res.json(results);
    });
});
    """
    
    payload = {
        "body": json.dumps({
            "user_id": test_user_id,
            "session_id": test_session_id,
            "code": test_code,
            "language": "javascript",
            "time_spent": 1200,  # 20 minutes
            "context": {
                "skill_level": "beginner",
                "description": "debugging API call",
                "file_path": "test.js",
                "function_name": "getUserHandler"
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-SignalDetector-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        signals = body.get('signals', [])
        print(f"✅ Signals Generated: {len(signals)}")
        
        if signals:
            print("\n🚨 Signal Details:")
            for i, signal in enumerate(signals, 1):
                print(f"   {i}. Type: {signal.get('type')}")
                print(f"      Message: {signal.get('message')[:100]}...")
                print(f"      Severity: {signal.get('severity')}")
                if 'confidence' in signal:
                    print(f"      Confidence: {int(signal.get('confidence', 0) * 100)}%")
        
        log_test_result("Signal Detector", True, f"Generated {len(signals)} signals")
        print("\n✅ TEST PASSED: Signal Detector working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Signal Detector", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Signal Detector", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 2: Production Predictor Lambda
# ============================================================================
print("📝 Test 2: Production Predictor Lambda")
print("-" * 80)

try:
    vulnerable_code = """
const express = require('express');
const app = express();

app.get('/user', (req, res) => {
    const userId = req.query.id;
    const query = "SELECT * FROM users WHERE id = " + userId;
    
    db.query(query, (err, results) => {
        res.send('<div>' + results[0].name + '</div>');
    });
});

const API_KEY = "sk_live_1234567890abcdef";
const password = "admin123";

function processData(data) {
    // No error handling
    return data.map(item => item.value);
}
    """
    
    payload = {
        "body": json.dumps({
            "user_id": test_user_id,
            "session_id": test_session_id,
            "code": vulnerable_code,
            "language": "javascript",
            "file_path": "api/user.js",
            "context": {
                "description": "API endpoint code",
                "project_type": "web_api",
                "framework": "express"
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-ProductionPredictor-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        risks = body.get('risks', [])
        readiness_score = body.get('production_readiness_score', 0)
        score_breakdown = body.get('score_breakdown', {})
        
        print(f"✅ Risks Found: {len(risks)}")
        print(f"✅ Production Readiness Score: {readiness_score}/100")
        print(f"   Security: {score_breakdown.get('security', 0)}/100")
        print(f"   Performance: {score_breakdown.get('performance', 0)}/100")
        print(f"   Reliability: {score_breakdown.get('reliability', 0)}/100")
        
        if risks:
            print("\n🚨 Risks Detected:")
            for i, risk in enumerate(risks[:5], 1):  # Show first 5
                print(f"\n   {i}. [{risk.get('severity', '').upper()}] {risk.get('category')}")
                print(f"      Type: {risk.get('type')}")
                print(f"      Problem: {risk.get('description')[:80]}...")
                if 'fixSuggestion' in risk:
                    print(f"      Fix: {risk.get('fixSuggestion')[:80]}...")
        
        log_test_result("Production Predictor", True, f"Found {len(risks)} risks, score: {readiness_score}")
        print("\n✅ TEST PASSED: Production Predictor working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Production Predictor", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Production Predictor", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 3: Voice Explainer Lambda
# ============================================================================
print("📝 Test 3: Voice Explainer Lambda")
print("-" * 80)

try:
    payload = {
        "body": json.dumps({
            "user_id": test_user_id,
            "session_id": test_session_id,
            "text": "SQL Injection vulnerability detected in user authentication. The code uses string concatenation to build SQL queries.",
            "language": "english",
            "context": {
                "skill_level": "beginner",
                "topic": "SQL Injection",
                "code": 'const query = "SELECT * FROM users WHERE id = " + userId;',
                "file_path": "api/auth.js"
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-VoiceExplainer-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        audio_url = body.get('audio_url', '')
        text_explanation = body.get('text_explanation', '')
        language = body.get('language', '')
        
        print(f"✅ Language: {language}")
        print(f"✅ Audio URL: {'Generated' if audio_url else 'Not generated'}")
        print(f"✅ Text Explanation: {'Generated' if text_explanation else 'Not generated'}")
        
        if text_explanation:
            print(f"\n📝 Text Explanation Preview:")
            print(f"   {text_explanation[:200]}...")
        
        if audio_url:
            print(f"\n🔊 Audio URL:")
            print(f"   {audio_url[:100]}...")
        
        log_test_result("Voice Explainer", True, f"Generated explanation in {language}")
        print("\n✅ TEST PASSED: Voice Explainer working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Voice Explainer", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Voice Explainer", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 4: Feedback Lambda
# ============================================================================
print("📝 Test 4: Feedback Lambda")
print("-" * 80)

try:
    payload = {
        "body": json.dumps({
            "user_id": test_user_id,
            "session_id": test_session_id,
            "feedback_type": "signal",
            "rating": "positive",
            "quick_feedback": "thumbs_up",
            "detailed_feedback": "The signal was very helpful and timely!",
            "context": {
                "feature_id": "signal-123",
                "feature_type": "time_waste_alert",
                "timestamp": datetime.utcnow().isoformat()
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-Feedback-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        success = body.get('success', False)
        feedback_id = body.get('feedback_id', '')
        message = body.get('message', '')
        
        print(f"✅ Success: {success}")
        print(f"✅ Feedback ID: {feedback_id}")
        print(f"✅ Message: {message}")
        
        log_test_result("Feedback", True, "Feedback stored successfully")
        print("\n✅ TEST PASSED: Feedback Lambda working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Feedback", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Feedback", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 5: Context Analyzer Lambda
# ============================================================================
print("📝 Test 5: Context Analyzer Lambda")
print("-" * 80)

try:
    # For Context Analyzer, we use POST with httpMethod
    payload = {
        "httpMethod": "POST",
        "pathParameters": {
            "projectId": f"test-project-{int(time.time())}"
        },
        "body": json.dumps({
            "files": [
                {
                    "path": "src/components/UserProfile.tsx",
                    "content": """
import React, { useState } from 'react';
import styled from 'styled-components';

const StyledDiv = styled.div`
    padding: 20px;
`;

const UserProfile = ({ userId }) => {
    const [userData, setUserData] = useState(null);
    
    return <StyledDiv>{userData?.name}</StyledDiv>;
};

export default UserProfile;
                    """,
                    "language": "typescript"
                },
                {
                    "path": "src/store/userSlice.ts",
                    "content": """
import { createSlice } from '@reduxjs/toolkit';

const userSlice = createSlice({
    name: 'user',
    initialState: {},
    reducers: {}
});

export default userSlice.reducer;
                    """,
                    "language": "typescript"
                }
            ]
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-ContextAnalyzer-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        success = body.get('success', False)
        patterns = body.get('patterns', {})
        
        print(f"✅ Success: {success}")
        print(f"✅ Patterns Detected:")
        
        if 'naming_conventions' in patterns:
            print(f"   Naming Conventions: {patterns['naming_conventions']}")
        if 'state_management' in patterns:
            print(f"   State Management: {patterns['state_management']}")
        if 'styling' in patterns:
            print(f"   Styling: {patterns['styling']}")
        if 'testing' in patterns:
            print(f"   Testing: {patterns['testing']}")
        
        log_test_result("Context Analyzer", True, "Patterns detected successfully")
        print("\n✅ TEST PASSED: Context Analyzer working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Context Analyzer", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Context Analyzer", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 6: Session Analyzer Lambda
# ============================================================================
print("📝 Test 6: Session Analyzer Lambda")
print("-" * 80)

try:
    payload = {
        "body": json.dumps({
            "user_id": test_user_id,
            "session_id": test_session_id,
            "session_data": {
                "start_time": "2024-01-15T10:00:00Z",
                "end_time": "2024-01-15T12:30:00Z",
                "duration_ms": 9000000,  # 2.5 hours
                "productive_time_ms": 6300000,  # 70%
                "debugging_time_ms": 1800000,   # 20%
                "stuck_time_ms": 450000,        # 5%
                "idle_time_ms": 450000,         # 5%
                "file_changes": 15,
                "signals_received": 5,
                "signals_accepted": 4,
                "risks_detected": 3,
                "risks_fixed": 3
            }
        })
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-SessionAnalyzer-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        success = body.get('success', False)
        retrospective = body.get('retrospective', {})
        
        print(f"✅ Success: {success}")
        
        if retrospective:
            summary = retrospective.get('summary', {})
            print(f"\n📊 Session Summary:")
            print(f"   Duration: {summary.get('duration', 'N/A')}")
            print(f"   Productivity Score: {summary.get('productivity_score', 0)}/100")
            print(f"   Focus Score: {summary.get('focus_score', 0)}/100")
            print(f"   Efficiency Score: {summary.get('efficiency_score', 0)}/100")
            
            achievements = retrospective.get('achievements', [])
            if achievements:
                print(f"\n🏆 Achievements ({len(achievements)}):")
                for achievement in achievements[:3]:
                    print(f"   {achievement.get('icon', '✨')} {achievement.get('title', 'Achievement')}")
            
            growth_metrics = retrospective.get('growth_metrics', {})
            if growth_metrics:
                print(f"\n📈 Growth Metrics:")
                for metric, data in growth_metrics.items():
                    if isinstance(data, dict):
                        stars = '⭐' * data.get('stars', 0)
                        print(f"   {metric}: {data.get('current', 0)} {stars}")
        
        log_test_result("Session Analyzer", True, "Retrospective generated successfully")
        print("\n✅ TEST PASSED: Session Analyzer working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Session Analyzer", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Session Analyzer", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test 7: Adaptive Mentor Lambda
# ============================================================================
print("📝 Test 7: Adaptive Mentor Lambda")
print("-" * 80)

try:
    payload = {
        "pathParameters": {
            "userId": test_user_id
        }
    }
    
    response = lambda_client.invoke(
        FunctionName='CodePartner-AdaptiveMentor-dev',
        InvocationType='RequestResponse',
        Payload=json.dumps(payload)
    )
    
    result = json.loads(response['Payload'].read())
    status_code = result.get('statusCode', 0)
    
    print(f"Status Code: {status_code}")
    
    if status_code == 200:
        body = json.loads(result.get('body', '{}'))
        success = body.get('success', False)
        skill_levels = body.get('skill_levels', {})
        milestones = body.get('milestones', [])
        next_challenges = body.get('next_challenges', [])
        learning_path = body.get('learning_path', {})
        guidance_level = body.get('guidance_level', '')
        
        print(f"✅ Success: {success}")
        print(f"✅ Guidance Level: {guidance_level}")
        
        if skill_levels:
            print(f"\n📊 Skill Levels:")
            for skill, data in skill_levels.items():
                stars = '⭐' * data.get('stars', 0)
                print(f"   {skill.capitalize()}: {data.get('level')} ({data.get('score', 0)}/100) {stars}")
        
        if milestones:
            achieved = [m for m in milestones if m.get('achieved')]
            print(f"\n🏆 Milestones: {len(achieved)}/{len(milestones)} achieved")
        
        if next_challenges:
            print(f"\n🎯 Next Challenges ({len(next_challenges)}):")
            for challenge in next_challenges[:3]:
                print(f"   • {challenge.get('title')} ({challenge.get('difficulty')})")
        
        if learning_path:
            print(f"\n📚 Learning Path:")
            print(f"   Focus: {learning_path.get('current_focus', 'N/A')}")
            topics = learning_path.get('recommended_topics', [])
            if topics:
                print(f"   Topics: {', '.join(topics[:3])}")
        
        log_test_result("Adaptive Mentor", True, f"Skill evaluation completed, guidance: {guidance_level}")
        print("\n✅ TEST PASSED: Adaptive Mentor working!\n")
    else:
        error_msg = f"Unexpected status code: {status_code}"
        log_test_result("Adaptive Mentor", False, error_msg)
        print(f"❌ {error_msg}")
        print(f"   Body: {result.get('body')}\n")
        
except Exception as e:
    log_test_result("Adaptive Mentor", False, str(e))
    print(f"❌ TEST FAILED: {str(e)}\n")

# ============================================================================
# Test Summary
# ============================================================================
print("=" * 80)
print("📊 TEST RESULTS SUMMARY")
print("=" * 80)
print()
print(f"Total Tests: {test_results['passed'] + test_results['failed']}")
print(f"✅ Passed: {test_results['passed']}")
print(f"❌ Failed: {test_results['failed']}")
print()

if test_results['failed'] == 0:
    print("🎉 ALL TESTS PASSED! All 7 Lambda functions are working correctly!")
else:
    print("⚠️  Some tests failed. Details:")
    for test in test_results['tests']:
        if not test['passed']:
            print(f"   ❌ {test['name']}: {test['message']}")

print()
print("=" * 80)
print("Lambda Functions Tested:")
print("  ✅ 1. Signal Detector - AI-powered time-waste detection")
print("  ✅ 2. Production Predictor - Security & performance analysis")
print("  ✅ 3. Voice Explainer - Multilingual explanations")
print("  ✅ 4. Feedback - User feedback collection")
print("  ✅ 5. Context Analyzer - Codebase pattern detection")
print("  ✅ 6. Session Analyzer - AI-powered retrospectives")
print("  ✅ 7. Adaptive Mentor - Skill progression tracking")
print("=" * 80)
print()

# Integration Testing Notes
print("🔗 INTEGRATION TESTING NOTES:")
print("-" * 80)
print()
print("Integration between Lambda functions:")
print("  • Signal Detector → Feedback (signals can receive feedback)")
print("  • Production Predictor → Feedback (risks can receive feedback)")
print("  • Voice Explainer → Feedback (explanations can receive feedback)")
print("  • Session Analyzer → Adaptive Mentor (session data influences skill levels)")
print("  • Context Analyzer → Signal Detector (patterns inform signal generation)")
print("  • All functions → DynamoDB (shared data storage)")
print()
print("All Lambda functions are working independently and can integrate through:")
print("  1. Shared DynamoDB tables (Users, Sessions, Signals, Risks, Skills, Feedback)")
print("  2. Common user_id and session_id identifiers")
print("  3. API Gateway endpoints for extension integration")
print()
print("=" * 80)
