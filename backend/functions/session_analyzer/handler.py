"""
CodePartner - Session Analyzer Lambda Function
Generates AI-powered session retrospectives with insights, achievements, and recommendations
"""

import json
import os
import uuid
from datetime import datetime
from typing import Dict, List
from decimal import Decimal

import boto3
import requests

dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'us-east-1'))
bedrock_runtime = boto3.client('bedrock-runtime', region_name=os.environ.get('BEDROCK_REGION', 'us-east-1'))

SESSIONS_TABLE = os.environ.get('SESSIONS_TABLE', 'CodePartner-Sessions-dev')
SIGNALS_TABLE = os.environ.get('SIGNALS_TABLE', 'CodePartner-Signals-dev')
BEDROCK_MODEL_ID = os.environ.get('BEDROCK_MODEL_ID', 'us.anthropic.claude-sonnet-4-20250514-v1:0')

# Gemini fallback configuration
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')


def invoke_ai(prompt, max_tokens=1000, temperature=0.7):
    """Invoke AI: tries Bedrock first, falls back to Gemini."""
    try:
        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": [{"role": "user", "content": prompt}]
        }
        response = bedrock_runtime.invoke_model(
            modelId=BEDROCK_MODEL_ID,
            body=json.dumps(request_body)
        )
        result = json.loads(response['body'].read())
        if result.get('content') and len(result['content']) > 0:
            return {'success': True, 'text': result['content'][0]['text'], 'provider': 'bedrock'}
    except Exception as e:
        print(f"⚠️ Bedrock failed: {e}")

    if GEMINI_API_KEY:
        try:
            url = f'https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}'
            body = {
                'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                'generationConfig': {'maxOutputTokens': max_tokens, 'temperature': temperature}
            }
            resp = requests.post(url, json=body, timeout=30)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get('candidates', [])
                if candidates and candidates[0].get('content', {}).get('parts'):
                    text = candidates[0]['content']['parts'][0].get('text', '')
                    print("✅ Gemini fallback succeeded")
                    return {'success': True, 'text': text, 'provider': 'gemini'}
            print(f"❌ Gemini error {resp.status_code}: {resp.text[:200]}")
        except Exception as e:
            print(f"❌ Gemini fallback failed: {e}")

    return {'success': False, 'text': '', 'provider': 'none'}


def lambda_handler(event, context):
    """Main Lambda handler for session analysis"""
    try:
        if 'body' in event:
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        else:
            body = event
        
        user_id = body.get('user_id')
        session_id = body.get('session_id')
        session_data = body.get('session_data', {})
        
        if not user_id or not session_id or not session_data:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing required fields: user_id, session_id, session_data'})
            }
        
        # Generate comprehensive retrospective
        retrospective = generate_retrospective(user_id, session_id, session_data)
        
        # Store retrospective in DynamoDB
        store_retrospective(user_id, session_id, retrospective)
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'success': True,
                'retrospective': retrospective,
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        print(f"Error in session analyzer: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': str(e)})
        }


def generate_retrospective(user_id: str, session_id: str, session_data: Dict) -> Dict:
    """
    Generates comprehensive session retrospective with AI-powered insights
    Implements sub-tasks 6.1, 6.2, 6.3, 6.4
    """
    # Sub-task 6.1: Collect and process session data
    time_allocation = calculate_time_allocation(session_data)
    productivity_metrics = calculate_productivity_metrics(session_data, time_allocation)
    
    # Sub-task 6.2: Detect habit patterns
    habit_patterns = detect_habit_patterns(user_id, session_data)
    
    # Sub-task 6.4: Calculate growth metrics
    growth_metrics = calculate_growth_metrics(user_id, session_data)
    
    # Sub-task 6.3: Generate AI-powered insights
    ai_insights = generate_ai_insights(session_data, time_allocation, productivity_metrics, habit_patterns)
    
    # Build comprehensive retrospective
    retrospective = {
        'summary': {
            'duration': format_duration(session_data.get('duration_ms', 0)),
            'productivity_score': productivity_metrics['productivity_score'],
            'focus_score': productivity_metrics['focus_score'],
            'efficiency_score': productivity_metrics['efficiency_score']
        },
        'time_allocation': time_allocation,
        'achievements': ai_insights['achievements'],
        'improvement_areas': ai_insights['improvement_areas'],
        'recommendations': ai_insights['recommendations'],
        'habit_patterns': habit_patterns,
        'growth_metrics': growth_metrics
    }
    
    return retrospective


def calculate_time_allocation(session_data: Dict) -> Dict:
    """
    Sub-task 6.1: Calculate time allocation percentages
    """
    duration_ms = session_data.get('duration_ms', 0)
    
    if duration_ms == 0:
        return {
            'productive': 0,
            'debugging': 0,
            'stuck': 0,
            'idle': 0
        }
    
    productive_ms = session_data.get('productive_time_ms', 0)
    debugging_ms = session_data.get('debugging_time_ms', 0)
    stuck_ms = session_data.get('stuck_time_ms', 0)
    idle_ms = session_data.get('idle_time_ms', 0)
    
    return {
        'productive': round((productive_ms / duration_ms) * 100, 1),
        'debugging': round((debugging_ms / duration_ms) * 100, 1),
        'stuck': round((stuck_ms / duration_ms) * 100, 1),
        'idle': round((idle_ms / duration_ms) * 100, 1)
    }


def calculate_productivity_metrics(session_data: Dict, time_allocation: Dict) -> Dict:
    """
    Sub-task 6.1: Calculate productivity, focus, and efficiency scores
    """
    # Productivity score: based on productive time vs stuck/idle time
    productive_pct = time_allocation['productive']
    stuck_pct = time_allocation['stuck']
    idle_pct = time_allocation['idle']
    
    productivity_score = max(0, min(100, productive_pct - (stuck_pct * 0.5) - (idle_pct * 0.3)))
    
    # Focus score: based on consistency and lack of context switching
    file_changes = session_data.get('file_changes', 0)
    duration_hours = session_data.get('duration_ms', 0) / (1000 * 60 * 60)
    
    if duration_hours > 0:
        # Ideal: 5-10 file changes per hour
        changes_per_hour = file_changes / duration_hours
        if 5 <= changes_per_hour <= 10:
            focus_score = 100
        elif changes_per_hour < 5:
            focus_score = max(50, 100 - (5 - changes_per_hour) * 10)
        else:
            focus_score = max(50, 100 - (changes_per_hour - 10) * 5)
    else:
        focus_score = 50
    
    # Efficiency score: based on signals accepted and risks fixed
    signals_received = session_data.get('signals_received', 0)
    signals_accepted = session_data.get('signals_accepted', 0)
    risks_detected = session_data.get('risks_detected', 0)
    risks_fixed = session_data.get('risks_fixed', 0)
    
    efficiency_score = 70  # Base score
    
    if signals_received > 0:
        acceptance_rate = signals_accepted / signals_received
        efficiency_score += acceptance_rate * 15
    
    if risks_detected > 0:
        fix_rate = risks_fixed / risks_detected
        efficiency_score += fix_rate * 15
    
    efficiency_score = min(100, round(efficiency_score))
    
    return {
        'productivity_score': round(productivity_score),
        'focus_score': round(focus_score),
        'efficiency_score': efficiency_score
    }


def detect_habit_patterns(user_id: str, session_data: Dict) -> List[Dict]:
    """
    Sub-task 6.2: Detect habit patterns across sessions
    """
    patterns = []
    
    # Get historical session data
    historical_sessions = get_user_sessions(user_id, limit=10)
    
    # Pattern 1: Consistent productivity
    if len(historical_sessions) >= 3:
        productive_times = [s.get('productive_time_ms', 0) / s.get('duration_ms', 1) 
                           for s in historical_sessions if s.get('duration_ms', 0) > 0]
        
        if productive_times:
            avg_productive = sum(productive_times) / len(productive_times)
            if avg_productive > 0.7:
                patterns.append({
                    'pattern': 'High Productivity Consistency',
                    'frequency': 'Regular',
                    'impact': 'positive',
                    'description': 'You consistently maintain high productivity across sessions'
                })
    
    # Pattern 2: Debugging time trends
    current_debugging_pct = session_data.get('debugging_time_ms', 0) / max(1, session_data.get('duration_ms', 1))
    if current_debugging_pct > 0.4:
        patterns.append({
            'pattern': 'High Debugging Time',
            'frequency': 'Current session',
            'impact': 'negative',
            'description': 'Spending significant time debugging - consider adding more tests'
        })
    
    # Pattern 3: Stuck time patterns
    current_stuck_pct = session_data.get('stuck_time_ms', 0) / max(1, session_data.get('duration_ms', 1))
    if current_stuck_pct > 0.2:
        patterns.append({
            'pattern': 'Getting Stuck Frequently',
            'frequency': 'Current session',
            'impact': 'negative',
            'description': 'Consider breaking down complex problems or seeking help earlier'
        })
    
    # Pattern 4: Signal acceptance
    signals_received = session_data.get('signals_received', 0)
    signals_accepted = session_data.get('signals_accepted', 0)
    
    if signals_received > 0:
        acceptance_rate = signals_accepted / signals_received
        if acceptance_rate > 0.7:
            patterns.append({
                'pattern': 'Responsive to Guidance',
                'frequency': 'Regular',
                'impact': 'positive',
                'description': 'You actively respond to suggestions and improve your code'
            })
        elif acceptance_rate < 0.3:
            patterns.append({
                'pattern': 'Dismissing Suggestions',
                'frequency': 'Regular',
                'impact': 'neutral',
                'description': 'Consider reviewing dismissed suggestions - they might be valuable'
            })
    
    # Pattern 5: Risk fixing behavior
    risks_detected = session_data.get('risks_detected', 0)
    risks_fixed = session_data.get('risks_fixed', 0)
    
    if risks_detected > 0:
        fix_rate = risks_fixed / risks_detected
        if fix_rate > 0.8:
            patterns.append({
                'pattern': 'Proactive Risk Management',
                'frequency': 'Regular',
                'impact': 'positive',
                'description': 'You quickly address detected security and quality issues'
            })
    
    return patterns


def calculate_growth_metrics(user_id: str, session_data: Dict) -> Dict:
    """
    Sub-task 6.4: Calculate growth tracking metrics with star ratings
    """
    # Get historical data for comparison
    historical_sessions = get_user_sessions(user_id, limit=5)
    
    # Debugging speed metric
    debugging_speed = calculate_debugging_speed(session_data, historical_sessions)
    
    # Code quality metric
    code_quality = calculate_code_quality(session_data, historical_sessions)
    
    return {
        'debugging_speed': debugging_speed,
        'code_quality': code_quality
    }


def calculate_debugging_speed(current_session: Dict, historical_sessions: List[Dict]) -> Dict:
    """Calculate debugging speed with trend analysis"""
    current_debugging_time = current_session.get('debugging_time_ms', 0)
    current_duration = current_session.get('duration_ms', 1)
    current_ratio = current_debugging_time / current_duration if current_duration > 0 else 0
    
    # Calculate historical average
    if historical_sessions:
        historical_ratios = [
            s.get('debugging_time_ms', 0) / s.get('duration_ms', 1)
            for s in historical_sessions
            if s.get('duration_ms', 0) > 0
        ]
        previous_avg = sum(historical_ratios) / len(historical_ratios) if historical_ratios else current_ratio
    else:
        previous_avg = current_ratio
    
    # Determine trend
    if previous_avg == 0:
        trend = 'stable'
    elif current_ratio < previous_avg * 0.9:
        trend = 'improving'
    elif current_ratio > previous_avg * 1.1:
        trend = 'declining'
    else:
        trend = 'stable'
    
    # Calculate star rating (1-5)
    # Lower debugging time = better
    if current_ratio < 0.1:
        stars = 5
    elif current_ratio < 0.2:
        stars = 4
    elif current_ratio < 0.3:
        stars = 3
    elif current_ratio < 0.4:
        stars = 2
    else:
        stars = 1
    
    return {
        'current': round(current_ratio * 100, 1),
        'previous': round(previous_avg * 100, 1),
        'trend': trend,
        'stars': stars
    }


def calculate_code_quality(current_session: Dict, historical_sessions: List[Dict]) -> Dict:
    """Calculate code quality score with historical comparison"""
    # Quality based on risks detected and fixed
    risks_detected = current_session.get('risks_detected', 0)
    risks_fixed = current_session.get('risks_fixed', 0)
    file_changes = max(1, current_session.get('file_changes', 1))
    
    # Current quality score (fewer risks = better quality)
    risks_per_file = risks_detected / file_changes
    current_score = max(0, 100 - (risks_per_file * 20))
    
    # Historical average
    if historical_sessions:
        historical_scores = []
        for s in historical_sessions:
            h_risks = s.get('risks_detected', 0)
            h_files = max(1, s.get('file_changes', 1))
            h_risks_per_file = h_risks / h_files
            h_score = max(0, 100 - (h_risks_per_file * 20))
            historical_scores.append(h_score)
        
        previous_avg = sum(historical_scores) / len(historical_scores) if historical_scores else current_score
    else:
        previous_avg = current_score
    
    # Determine trend
    if current_score > previous_avg * 1.1:
        trend = 'improving'
    elif current_score < previous_avg * 0.9:
        trend = 'declining'
    else:
        trend = 'stable'
    
    # Calculate star rating (1-5)
    if current_score >= 90:
        stars = 5
    elif current_score >= 75:
        stars = 4
    elif current_score >= 60:
        stars = 3
    elif current_score >= 45:
        stars = 2
    else:
        stars = 1
    
    return {
        'current': round(current_score, 1),
        'previous': round(previous_avg, 1),
        'trend': trend,
        'stars': stars
    }


def generate_ai_insights(session_data: Dict, time_allocation: Dict, 
                        productivity_metrics: Dict, habit_patterns: List[Dict]) -> Dict:
    """
    Sub-task 6.3: Generate AI-powered insights using Bedrock Claude
    """
    try:
        prompt = f"""You are an AI coding mentor analyzing a developer's coding session. Generate insights in JSON format.

Session Data:
- Duration: {format_duration(session_data.get('duration_ms', 0))}
- Time Allocation: {time_allocation['productive']}% productive, {time_allocation['debugging']}% debugging, {time_allocation['stuck']}% stuck, {time_allocation['idle']}% idle
- Productivity Score: {productivity_metrics['productivity_score']}/100
- Focus Score: {productivity_metrics['focus_score']}/100
- Efficiency Score: {productivity_metrics['efficiency_score']}/100
- File Changes: {session_data.get('file_changes', 0)}
- Signals Received: {session_data.get('signals_received', 0)}, Accepted: {session_data.get('signals_accepted', 0)}
- Risks Detected: {session_data.get('risks_detected', 0)}, Fixed: {session_data.get('risks_fixed', 0)}

Generate a JSON response with:
1. "achievements": Array of 2-4 achievements with "title", "description", and "icon" (emoji)
2. "improvement_areas": Array of 2-3 areas with "area", "description", and "priority" (high/medium/low)
3. "recommendations": Array of 2-4 recommendations with "title", "description", and "resources" (array of URLs)

Focus on being encouraging, specific, and actionable. Use emojis for achievements.

Example format:
{{
  "achievements": [
    {{"title": "High Productivity", "description": "Maintained 75% productive time", "icon": "🚀"}}
  ],
  "improvement_areas": [
    {{"area": "Debugging Time", "description": "Consider adding more unit tests", "priority": "medium"}}
  ],
  "recommendations": [
    {{"title": "Test-Driven Development", "description": "Write tests before code", "resources": ["https://martinfowler.com/bliki/TestDrivenDevelopment.html"]}}
  ]
}}"""

        result = invoke_ai(prompt, max_tokens=1000, temperature=0.7)

        if not result['success']:
            raise Exception('All AI providers failed')

        ai_response = result['text']
        
        # Try to parse JSON response
        try:
            # Extract JSON from response (might have markdown code blocks)
            if '```json' in ai_response:
                json_start = ai_response.find('```json') + 7
                json_end = ai_response.find('```', json_start)
                ai_response = ai_response[json_start:json_end].strip()
            elif '```' in ai_response:
                json_start = ai_response.find('```') + 3
                json_end = ai_response.find('```', json_start)
                ai_response = ai_response[json_start:json_end].strip()
            
            ai_insights = json.loads(ai_response)
            return ai_insights
            
        except json.JSONDecodeError:
            print(f"Failed to parse AI response as JSON: {ai_response}")
            return generate_fallback_insights(session_data, time_allocation, productivity_metrics)
            
    except Exception as e:
        print(f"Error generating AI insights: {e}")
        return generate_fallback_insights(session_data, time_allocation, productivity_metrics)


def generate_fallback_insights(session_data: Dict, time_allocation: Dict, 
                               productivity_metrics: Dict) -> Dict:
    """Generate fallback insights when AI is unavailable"""
    achievements = []
    improvement_areas = []
    recommendations = []
    
    # Generate achievements based on metrics
    if productivity_metrics['productivity_score'] >= 80:
        achievements.append({
            'title': 'Excellent Productivity',
            'description': f"Maintained {productivity_metrics['productivity_score']}% productivity score",
            'icon': '🚀'
        })
    
    if time_allocation['productive'] >= 70:
        achievements.append({
            'title': 'High Focus',
            'description': f"Spent {time_allocation['productive']}% of time in productive coding",
            'icon': '🎯'
        })
    
    file_changes = session_data.get('file_changes', 0)
    if file_changes >= 10:
        achievements.append({
            'title': 'Active Development',
            'description': f"Modified {file_changes} files during this session",
            'icon': '💻'
        })
    
    risks_fixed = session_data.get('risks_fixed', 0)
    if risks_fixed > 0:
        achievements.append({
            'title': 'Quality Focused',
            'description': f"Fixed {risks_fixed} production risks",
            'icon': '✅'
        })
    
    if not achievements:
        achievements.append({
            'title': 'Session Completed',
            'description': 'Successfully completed your coding session',
            'icon': '✨'
        })
    
    # Generate improvement areas
    if time_allocation['stuck'] > 20:
        improvement_areas.append({
            'area': 'Problem Solving',
            'description': 'Consider breaking down complex problems into smaller tasks',
            'priority': 'high'
        })
    
    if time_allocation['debugging'] > 30:
        improvement_areas.append({
            'area': 'Testing Strategy',
            'description': 'Add more unit tests to catch issues earlier',
            'priority': 'medium'
        })
    
    if time_allocation['idle'] > 15:
        improvement_areas.append({
            'area': 'Focus Management',
            'description': 'Try using Pomodoro technique to maintain focus',
            'priority': 'low'
        })
    
    if not improvement_areas:
        improvement_areas.append({
            'area': 'Keep Learning',
            'description': 'Continue exploring new patterns and best practices',
            'priority': 'low'
        })
    
    # Generate recommendations
    if time_allocation['debugging'] > 25:
        recommendations.append({
            'title': 'Test-Driven Development',
            'description': 'Write tests before implementing features to catch bugs early',
            'resources': [
                'https://martinfowler.com/bliki/TestDrivenDevelopment.html',
                'https://www.freecodecamp.org/news/test-driven-development-what-it-is-and-what-it-is-not-41fa6bca02a2/'
            ]
        })
    
    if time_allocation['stuck'] > 15:
        recommendations.append({
            'title': 'Rubber Duck Debugging',
            'description': 'Explain your problem out loud to clarify your thinking',
            'resources': [
                'https://rubberduckdebugging.com/',
                'https://en.wikipedia.org/wiki/Rubber_duck_debugging'
            ]
        })
    
    recommendations.append({
        'title': 'Code Review Best Practices',
        'description': 'Learn effective code review techniques to improve code quality',
        'resources': [
            'https://google.github.io/eng-practices/review/',
            'https://www.atlassian.com/agile/software-development/code-reviews'
        ]
    })
    
    return {
        'achievements': achievements[:4],
        'improvement_areas': improvement_areas[:3],
        'recommendations': recommendations[:4]
    }


def get_user_sessions(user_id: str, limit: int = 10) -> List[Dict]:
    """Retrieve user's historical sessions from DynamoDB"""
    try:
        table = dynamodb.Table(SESSIONS_TABLE)
        
        response = table.query(
            KeyConditionExpression='user_id = :uid',
            ExpressionAttributeValues={
                ':uid': user_id
            },
            ScanIndexForward=False,  # Most recent first
            Limit=limit
        )
        
        return response.get('Items', [])
        
    except Exception as e:
        print(f"Error retrieving user sessions: {e}")
        return []


def store_retrospective(user_id: str, session_id: str, retrospective: Dict):
    """
    Sub-task 6.5: Store retrospective in DynamoDB
    """
    try:
        table = dynamodb.Table(SESSIONS_TABLE)
        
        # Convert float values to Decimal for DynamoDB
        retrospective_decimal = json.loads(
            json.dumps(retrospective), 
            parse_float=Decimal
        )
        
        # Update session with retrospective
        table.update_item(
            Key={
                'user_id': user_id,
                'session_id': session_id
            },
            UpdateExpression='SET retrospective = :retro, retrospective_generated = :gen, updated_at = :updated',
            ExpressionAttributeValues={
                ':retro': retrospective_decimal,
                ':gen': True,
                ':updated': datetime.utcnow().isoformat()
            }
        )
        
        print(f"Retrospective stored for session {session_id}")
        
    except Exception as e:
        print(f"Error storing retrospective: {e}")
        raise


def format_duration(duration_ms: int) -> str:
    """Format duration in milliseconds to human-readable string"""
    if duration_ms == 0:
        return "0m"
    
    hours = duration_ms // (1000 * 60 * 60)
    minutes = (duration_ms % (1000 * 60 * 60)) // (1000 * 60)
    
    if hours > 0:
        return f"{hours}h {minutes}m"
    else:
        return f"{minutes}m"
