"""
CodePartner - Adaptive Mentor Lambda Function
Tracks skill progression and adapts guidance based on developer skill level
"""

import json
import os
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Tuple
from decimal import Decimal

import boto3

dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'us-east-1'))

SKILLS_TABLE = os.environ.get('SKILLS_TABLE', 'CodePartner-Skills-dev')
USERS_TABLE = os.environ.get('USERS_TABLE', 'CodePartner-Users-dev')
SESSIONS_TABLE = os.environ.get('SESSIONS_TABLE', 'CodePartner-Sessions-dev')
SIGNALS_TABLE = os.environ.get('SIGNALS_TABLE', 'CodePartner-Signals-dev')

# Skill level thresholds
SKILL_THRESHOLDS = {
    'beginner': (0, 40),
    'intermediate': (40, 75),
    'advanced': (75, 100)
}

# Milestone definitions for each skill dimension
MILESTONES = {
    'debugging': [
        {'id': 'debug_1', 'title': 'First Bug Fixed', 'description': 'Fixed your first bug efficiently', 'threshold': 20},
        {'id': 'debug_2', 'title': 'Debugging Apprentice', 'description': 'Consistently solve bugs quickly', 'threshold': 40},
        {'id': 'debug_3', 'title': 'Bug Hunter', 'description': 'Expert at identifying and fixing issues', 'threshold': 60},
        {'id': 'debug_4', 'title': 'Debugging Master', 'description': 'Prevent bugs before they happen', 'threshold': 80}
    ],
    'architecture': [
        {'id': 'arch_1', 'title': 'Code Organizer', 'description': 'Write well-structured code', 'threshold': 20},
        {'id': 'arch_2', 'title': 'Pattern Practitioner', 'description': 'Apply design patterns effectively', 'threshold': 40},
        {'id': 'arch_3', 'title': 'Architecture Architect', 'description': 'Design scalable systems', 'threshold': 60},
        {'id': 'arch_4', 'title': 'System Designer', 'description': 'Master of software architecture', 'threshold': 80}
    ],
    'best_practices': [
        {'id': 'bp_1', 'title': 'Clean Coder', 'description': 'Follow coding standards', 'threshold': 20},
        {'id': 'bp_2', 'title': 'Quality Advocate', 'description': 'Consistently write quality code', 'threshold': 40},
        {'id': 'bp_3', 'title': 'Best Practice Champion', 'description': 'Expert in code quality', 'threshold': 60},
        {'id': 'bp_4', 'title': 'Code Excellence', 'description': 'Master of best practices', 'threshold': 80}
    ]
}


def lambda_handler(event, context):
    """Main Lambda handler for adaptive mentoring"""
    try:
        # Extract user_id from path parameters
        user_id = event.get('pathParameters', {}).get('userId')
        
        if not user_id:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing required parameter: userId'})
            }
        
        # Get user's skill progression data
        skill_levels = get_skill_levels(user_id)
        
        # Get milestones
        milestones = get_milestones(user_id, skill_levels)
        
        # Generate next challenges
        next_challenges = generate_challenges(skill_levels)
        
        # Generate learning path
        learning_path = generate_learning_path(skill_levels)
        
        # Determine guidance level
        guidance_level = determine_guidance_level(skill_levels)
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'success': True,
                'user_id': user_id,
                'skill_levels': skill_levels,
                'milestones': milestones,
                'next_challenges': next_challenges,
                'learning_path': learning_path,
                'guidance_level': guidance_level,
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        print(f"Error in adaptive mentor: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': str(e)})
        }


def get_skill_levels(user_id: str) -> Dict:
    """
    Sub-task 7.1 & 7.2: Get and evaluate skill levels across all dimensions
    Implements multi-dimensional skill evaluation and progression tracking
    """
    # Get user's historical data
    user_history = get_user_history(user_id)
    
    # Evaluate each skill dimension
    debugging_skill = evaluate_debugging_skill(user_history)
    architecture_skill = evaluate_architecture_skill(user_history)
    best_practices_skill = evaluate_best_practices_skill(user_history)
    
    # Store updated skill levels
    store_skill_level(user_id, 'debugging', debugging_skill)
    store_skill_level(user_id, 'architecture', architecture_skill)
    store_skill_level(user_id, 'best_practices', best_practices_skill)
    
    return {
        'debugging': debugging_skill,
        'architecture': architecture_skill,
        'best_practices': best_practices_skill
    }


def evaluate_debugging_skill(user_history: Dict) -> Dict:
    """
    Sub-task 7.1: Evaluate debugging skill based on problem-solving speed
    Requirements: 10.1, 10.2
    """
    sessions = user_history.get('sessions', [])
    
    if not sessions:
        return create_default_skill('beginner')
    
    # Calculate problem-solving speed metrics
    debugging_times = []
    stuck_times = []
    
    for session in sessions:
        debugging_time = session.get('debugging_time_ms', 0)
        stuck_time = session.get('stuck_time_ms', 0)
        duration = session.get('duration_ms', 1)
        
        if duration > 0:
            debugging_times.append(debugging_time / duration)
            stuck_times.append(stuck_time / duration)
    
    # Calculate average ratios
    avg_debugging_ratio = sum(debugging_times) / len(debugging_times) if debugging_times else 0.5
    avg_stuck_ratio = sum(stuck_times) / len(stuck_times) if stuck_times else 0.3
    
    # Score calculation (0-100)
    # Lower debugging time = higher score
    # Lower stuck time = higher score
    debugging_score = max(0, 100 - (avg_debugging_ratio * 150))
    stuck_penalty = avg_stuck_ratio * 100
    
    score = max(0, min(100, debugging_score - stuck_penalty))
    
    # Track improvement over time (Sub-task 7.2)
    if len(sessions) >= 2:
        recent_debugging = sum(debugging_times[-3:]) / min(3, len(debugging_times[-3:]))
        older_debugging = sum(debugging_times[:-3]) / max(1, len(debugging_times[:-3]))
        
        if recent_debugging < older_debugging * 0.9:
            score += 10  # Bonus for improvement
    
    level = classify_skill_level(score)
    progress = calculate_progress_to_next(score, level)
    stars = calculate_stars(score)
    
    return {
        'level': level,
        'score': round(score, 1),
        'progress_to_next': round(progress, 1),
        'stars': stars
    }


def evaluate_architecture_skill(user_history: Dict) -> Dict:
    """
    Sub-task 7.1: Evaluate architecture skill based on code structure quality
    Requirements: 10.1, 10.3
    """
    sessions = user_history.get('sessions', [])
    risks = user_history.get('risks', [])
    
    if not sessions:
        return create_default_skill('beginner')
    
    # Analyze code structure quality from risks
    architecture_risks = [r for r in risks if r.get('category') in ['architecture', 'design_pattern', 'code_organization']]
    performance_risks = [r for r in risks if r.get('type') == 'performance_issue']
    
    total_files_changed = sum(s.get('file_changes', 0) for s in sessions)
    
    # Score calculation
    if total_files_changed > 0:
        architecture_risk_ratio = len(architecture_risks) / total_files_changed
        performance_risk_ratio = len(performance_risks) / total_files_changed
        
        # Lower risk ratio = better architecture
        score = max(0, 100 - (architecture_risk_ratio * 200) - (performance_risk_ratio * 100))
    else:
        score = 50  # Default for new users
    
    # Bonus for consistent patterns (Sub-task 7.2)
    if len(sessions) >= 5:
        recent_risk_ratio = len([r for r in architecture_risks if is_recent(r)]) / max(1, sum(s.get('file_changes', 0) for s in sessions[-3:]))
        if recent_risk_ratio < architecture_risk_ratio * 0.8:
            score += 15  # Improvement bonus
    
    level = classify_skill_level(score)
    progress = calculate_progress_to_next(score, level)
    stars = calculate_stars(score)
    
    return {
        'level': level,
        'score': round(score, 1),
        'progress_to_next': round(progress, 1),
        'stars': stars
    }


def evaluate_best_practices_skill(user_history: Dict) -> Dict:
    """
    Sub-task 7.1: Evaluate best practices skill based on error patterns
    Requirements: 10.1, 10.3, 10.4, 10.5
    """
    sessions = user_history.get('sessions', [])
    risks = user_history.get('risks', [])
    signals = user_history.get('signals', [])
    
    if not sessions:
        return create_default_skill('beginner')
    
    # Analyze error patterns
    security_risks = [r for r in risks if r.get('type') == 'security_vulnerability']
    reliability_risks = [r for r in risks if r.get('type') == 'reliability_risk']
    
    # Track basic syntax errors (Sub-task 7.2: Requirement 10.5)
    syntax_signals = [s for s in signals if 'syntax' in s.get('type', '').lower()]
    
    total_files_changed = sum(s.get('file_changes', 0) for s in sessions)
    
    # Score calculation
    if total_files_changed > 0:
        security_risk_ratio = len(security_risks) / total_files_changed
        reliability_risk_ratio = len(reliability_risks) / total_files_changed
        syntax_error_ratio = len(syntax_signals) / total_files_changed
        
        # Lower error ratios = better practices
        score = max(0, 100 - (security_risk_ratio * 300) - (reliability_risk_ratio * 150) - (syntax_error_ratio * 100))
    else:
        score = 50
    
    # Detect concept mastery (Sub-task 7.2: Requirement 10.4)
    if len(sessions) >= 5:
        recent_sessions = sessions[-5:]
        older_sessions = sessions[:-5] if len(sessions) > 5 else sessions[:1]
        
        recent_error_rate = calculate_error_rate(recent_sessions, risks, signals)
        older_error_rate = calculate_error_rate(older_sessions, risks, signals)
        
        # Concept mastery bonus for error reduction
        if recent_error_rate < older_error_rate * 0.7:
            score += 20  # Significant improvement
        elif recent_error_rate < older_error_rate * 0.9:
            score += 10  # Moderate improvement
    
    score = min(100, score)
    
    level = classify_skill_level(score)
    progress = calculate_progress_to_next(score, level)
    stars = calculate_stars(score)
    
    return {
        'level': level,
        'score': round(score, 1),
        'progress_to_next': round(progress, 1),
        'stars': stars
    }


def get_user_history(user_id: str) -> Dict:
    """
    Sub-task 7.2: Retrieve user's historical data for skill tracking
    Requirements: 10.2, 10.3
    """
    try:
        # Get sessions
        sessions_table = dynamodb.Table(SESSIONS_TABLE)
        sessions_response = sessions_table.query(
            KeyConditionExpression='user_id = :uid',
            ExpressionAttributeValues={':uid': user_id},
            ScanIndexForward=False,
            Limit=20
        )
        sessions = sessions_response.get('Items', [])
        
        # Get signals (using UserIdIndex GSI since partition key is session_id)
        signals_table = dynamodb.Table(SIGNALS_TABLE)
        signals_response = signals_table.query(
            IndexName='UserIdIndex',
            KeyConditionExpression='user_id = :uid',
            ExpressionAttributeValues={':uid': user_id},
            ScanIndexForward=False,
            Limit=50
        )
        signals = signals_response.get('Items', [])
        
        # Get risks from sessions
        risks = []
        for session in sessions:
            session_risks = session.get('risks', [])
            if isinstance(session_risks, list):
                risks.extend(session_risks)
        
        return {
            'sessions': sessions,
            'signals': signals,
            'risks': risks
        }
        
    except Exception as e:
        print(f"Error retrieving user history: {e}")
        return {'sessions': [], 'signals': [], 'risks': []}


def calculate_error_rate(sessions: List[Dict], risks: List[Dict], signals: List[Dict]) -> float:
    """Calculate error rate for a set of sessions"""
    if not sessions:
        return 0.0
    
    total_files = sum(s.get('file_changes', 0) for s in sessions)
    if total_files == 0:
        return 0.0
    
    session_ids = {s.get('session_id') for s in sessions}
    
    # Count errors in these sessions
    session_risks = [r for r in risks if r.get('session_id') in session_ids]
    session_signals = [s for s in signals if s.get('session_id') in session_ids]
    
    total_errors = len(session_risks) + len(session_signals)
    
    return total_errors / total_files


def is_recent(item: Dict, days: int = 7) -> bool:
    """Check if an item is from the last N days"""
    try:
        created_at = item.get('created_at', item.get('detected_at', ''))
        if not created_at:
            return False
        
        item_date = datetime.fromisoformat(created_at.replace('Z', '+00:00'))
        cutoff_date = datetime.utcnow() - timedelta(days=days)
        
        return item_date >= cutoff_date
    except:
        return False


def classify_skill_level(score: float) -> str:
    """Classify skill level based on score"""
    for level, (min_score, max_score) in SKILL_THRESHOLDS.items():
        if min_score <= score < max_score:
            return level
    return 'advanced' if score >= 75 else 'beginner'


def calculate_progress_to_next(score: float, level: str) -> float:
    """Calculate progress percentage to next level"""
    if level == 'advanced':
        return 100.0  # Already at max level
    
    if level == 'beginner':
        # Progress from 0 to 40
        return (score / 40) * 100
    elif level == 'intermediate':
        # Progress from 40 to 75
        return ((score - 40) / 35) * 100
    
    return 0.0


def calculate_stars(score: float) -> int:
    """Calculate star rating (1-5) based on score"""
    if score >= 90:
        return 5
    elif score >= 75:
        return 4
    elif score >= 60:
        return 3
    elif score >= 40:
        return 2
    else:
        return 1


def create_default_skill(level: str = 'beginner') -> Dict:
    """Create default skill object for new users"""
    score = 20.0 if level == 'beginner' else 50.0
    return {
        'level': level,
        'score': score,
        'progress_to_next': 50.0,
        'stars': 1 if level == 'beginner' else 2
    }


def store_skill_level(user_id: str, skill_area: str, skill_data: Dict):
    """
    Sub-task 7.5: Store skill levels in DynamoDB
    Requirements: 10.6
    """
    try:
        table = dynamodb.Table(SKILLS_TABLE)
        
        # Convert float to Decimal for DynamoDB
        skill_data_decimal = json.loads(json.dumps(skill_data), parse_float=Decimal)
        
        # Store skill level with history
        table.put_item(
            Item={
                'user_id': user_id,
                'skill_area': skill_area,
                'level': skill_data['level'],
                'score': skill_data_decimal['score'],
                'progress_to_next': skill_data_decimal['progress_to_next'],
                'stars': skill_data['stars'],
                'updated_at': datetime.utcnow().isoformat(),
                'history': []  # Will be populated with historical data points
            }
        )
        
        print(f"Stored skill level for {user_id} - {skill_area}: {skill_data['level']} ({skill_data['score']})")
        
    except Exception as e:
        print(f"Error storing skill level: {e}")


def get_milestones(user_id: str, skill_levels: Dict) -> List[Dict]:
    """
    Sub-task 7.4: Get milestones and detect achievements
    Requirements: 10.10
    """
    all_milestones = []
    
    for skill_area, skill_data in skill_levels.items():
        score = skill_data['score']
        
        # Get milestones for this skill area
        skill_milestones = MILESTONES.get(skill_area, [])
        
        for milestone in skill_milestones:
            achieved = score >= milestone['threshold']
            
            milestone_data = {
                'milestone_id': milestone['id'],
                'title': milestone['title'],
                'description': milestone['description'],
                'skill_area': skill_area,
                'threshold': milestone['threshold'],
                'achieved': achieved
            }
            
            # Check if this is a new achievement
            if achieved:
                achievement_date = check_milestone_achievement(user_id, milestone['id'])
                if achievement_date:
                    milestone_data['achieved_at'] = achievement_date
            
            all_milestones.append(milestone_data)
    
    return all_milestones


def check_milestone_achievement(user_id: str, milestone_id: str) -> str:
    """
    Sub-task 7.4: Check if milestone was recently achieved and return timestamp
    Requirements: 10.10
    """
    try:
        table = dynamodb.Table(SKILLS_TABLE)
        
        # Query for milestone achievement record
        # In a real implementation, we'd have a separate achievements table
        # For now, we'll return current timestamp for achieved milestones
        return datetime.utcnow().isoformat()
        
    except Exception as e:
        print(f"Error checking milestone achievement: {e}")
        return datetime.utcnow().isoformat()


def generate_challenges(skill_levels: Dict) -> List[Dict]:
    """
    Sub-task 7.3: Generate progressive challenges based on skill level
    Requirements: 10.8
    """
    challenges = []
    
    for skill_area, skill_data in skill_levels.items():
        level = skill_data['level']
        score = skill_data['score']
        
        # Generate appropriate challenges based on level
        if skill_area == 'debugging':
            if level == 'beginner':
                challenges.append({
                    'challenge_id': f'debug_beginner_{score}',
                    'skill_area': 'debugging',
                    'title': 'Master Console Debugging',
                    'description': 'Learn to use console.log effectively and understand error messages',
                    'difficulty': 'easy',
                    'estimated_time': '30 minutes'
                })
            elif level == 'intermediate':
                challenges.append({
                    'challenge_id': f'debug_intermediate_{score}',
                    'skill_area': 'debugging',
                    'title': 'Advanced Debugging Tools',
                    'description': 'Master browser DevTools and debugger statements',
                    'difficulty': 'medium',
                    'estimated_time': '1 hour'
                })
            else:
                challenges.append({
                    'challenge_id': f'debug_advanced_{score}',
                    'skill_area': 'debugging',
                    'title': 'Performance Profiling',
                    'description': 'Use profiling tools to identify and fix performance bottlenecks',
                    'difficulty': 'hard',
                    'estimated_time': '2 hours'
                })
        
        elif skill_area == 'architecture':
            if level == 'beginner':
                challenges.append({
                    'challenge_id': f'arch_beginner_{score}',
                    'skill_area': 'architecture',
                    'title': 'Code Organization Basics',
                    'description': 'Learn to organize code into functions and modules',
                    'difficulty': 'easy',
                    'estimated_time': '45 minutes'
                })
            elif level == 'intermediate':
                challenges.append({
                    'challenge_id': f'arch_intermediate_{score}',
                    'skill_area': 'architecture',
                    'title': 'Design Patterns Practice',
                    'description': 'Implement common design patterns in your projects',
                    'difficulty': 'medium',
                    'estimated_time': '1.5 hours'
                })
            else:
                challenges.append({
                    'challenge_id': f'arch_advanced_{score}',
                    'skill_area': 'architecture',
                    'title': 'System Design Challenge',
                    'description': 'Design a scalable microservices architecture',
                    'difficulty': 'hard',
                    'estimated_time': '3 hours'
                })
        
        elif skill_area == 'best_practices':
            if level == 'beginner':
                challenges.append({
                    'challenge_id': f'bp_beginner_{score}',
                    'skill_area': 'best_practices',
                    'title': 'Code Style Consistency',
                    'description': 'Follow a consistent code style guide in your projects',
                    'difficulty': 'easy',
                    'estimated_time': '30 minutes'
                })
            elif level == 'intermediate':
                challenges.append({
                    'challenge_id': f'bp_intermediate_{score}',
                    'skill_area': 'best_practices',
                    'title': 'Security Best Practices',
                    'description': 'Implement input validation and secure coding practices',
                    'difficulty': 'medium',
                    'estimated_time': '1 hour'
                })
            else:
                challenges.append({
                    'challenge_id': f'bp_advanced_{score}',
                    'skill_area': 'best_practices',
                    'title': 'Code Review Mastery',
                    'description': 'Conduct thorough code reviews and mentor others',
                    'difficulty': 'hard',
                    'estimated_time': '2 hours'
                })
    
    return challenges[:3]  # Return top 3 challenges


def generate_learning_path(skill_levels: Dict) -> Dict:
    """
    Sub-task 7.3: Generate learning path recommendations
    Requirements: 10.9
    """
    # Identify weakest skill area
    weakest_skill = min(skill_levels.items(), key=lambda x: x[1]['score'])
    skill_area, skill_data = weakest_skill
    
    # Generate focus area and recommendations
    focus_map = {
        'debugging': {
            'focus': 'Debugging Techniques',
            'topics': ['Console debugging', 'Breakpoints', 'Error handling', 'Stack traces'],
            'resources': [
                {'title': 'Chrome DevTools Guide', 'url': 'https://developer.chrome.com/docs/devtools/', 'type': 'article'},
                {'title': 'Debugging JavaScript', 'url': 'https://javascript.info/debugging-chrome', 'type': 'article'},
                {'title': 'Advanced Debugging', 'url': 'https://www.youtube.com/watch?v=H0XScE08hy8', 'type': 'video'}
            ]
        },
        'architecture': {
            'focus': 'Software Architecture',
            'topics': ['Design patterns', 'SOLID principles', 'Code organization', 'Scalability'],
            'resources': [
                {'title': 'Design Patterns', 'url': 'https://refactoring.guru/design-patterns', 'type': 'article'},
                {'title': 'Clean Architecture', 'url': 'https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html', 'type': 'article'},
                {'title': 'System Design Primer', 'url': 'https://github.com/donnemartin/system-design-primer', 'type': 'course'}
            ]
        },
        'best_practices': {
            'focus': 'Code Quality & Best Practices',
            'topics': ['Code style', 'Security', 'Testing', 'Documentation'],
            'resources': [
                {'title': 'Clean Code', 'url': 'https://www.amazon.com/Clean-Code-Handbook-Software-Craftsmanship/dp/0132350882', 'type': 'course'},
                {'title': 'OWASP Top 10', 'url': 'https://owasp.org/www-project-top-ten/', 'type': 'article'},
                {'title': 'Testing Best Practices', 'url': 'https://testingjavascript.com/', 'type': 'course'}
            ]
        }
    }
    
    learning_path = focus_map.get(skill_area, focus_map['debugging'])
    
    return {
        'current_focus': learning_path['focus'],
        'recommended_topics': learning_path['topics'],
        'resources': learning_path['resources']
    }


def determine_guidance_level(skill_levels: Dict) -> str:
    """
    Sub-task 7.3: Determine appropriate guidance complexity level
    Requirements: 10.7, 10.11
    """
    # Calculate average skill score
    avg_score = sum(skill['score'] for skill in skill_levels.values()) / len(skill_levels)
    
    if avg_score < 30:
        return 'basic_syntax'
    elif avg_score < 60:
        return 'intermediate_patterns'
    else:
        return 'advanced_architecture'
