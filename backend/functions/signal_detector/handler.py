"""
CodePartner - Signal Detector Lambda Function
Detects time-wasting patterns and generates progressive signals
"""

import json
import os
import sys
import uuid
from datetime import datetime
from typing import Dict, Any

import boto3
import requests
from botocore.exceptions import ClientError

# Initialize clients
dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'us-east-1'))
bedrock_runtime = boto3.client('bedrock-runtime', region_name=os.environ.get('BEDROCK_REGION', 'us-east-1'))

# Table names from environment
SIGNALS_TABLE = os.environ.get('SIGNALS_TABLE', 'CodePartner-Signals-dev')
SESSIONS_TABLE = os.environ.get('SESSIONS_TABLE', 'CodePartner-Sessions-dev')

# Bedrock configuration - read from environment (set in template.yaml Globals)
BEDROCK_MODEL_ID = os.environ.get('BEDROCK_MODEL_ID', 'us.anthropic.claude-sonnet-4-20250514-v1:0')
BEDROCK_MAX_TOKENS = 200
BEDROCK_TEMPERATURE = 0.7

# Gemini fallback configuration
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')


def invoke_ai(prompt: str, max_tokens: int = BEDROCK_MAX_TOKENS,
              temperature: float = BEDROCK_TEMPERATURE) -> Dict:
    """
    Invoke AI model: tries Bedrock first, falls back to Gemini.
    Returns dict with 'success', 'text', and 'provider' keys.
    """
    # Try Bedrock first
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

    # Fallback to Gemini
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
    """
    Main Lambda handler for signal detection
    
    Expected event structure:
    {
        "user_id": "user-123",
        "session_id": "session-456",
        "code": "source code here",
        "language": "javascript",
        "time_spent": 900,  # seconds
        "context": {
            "skill_level": "beginner",
            "description": "debugging React component"
        }
    }
    """
    
    try:
        # Parse request body
        if 'body' in event:
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        else:
            body = event
        
        # Extract parameters
        user_id = body.get('user_id')
        session_id = body.get('session_id')
        code = body.get('code', '')
        language = body.get('language', 'javascript')
        time_spent = body.get('time_spent', 0)
        context = body.get('context', {})
        
        # Validate required fields
        if not user_id or not session_id:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: user_id, session_id'
                })
            }
        
        # Check if time-wasting pattern detected (10+ minutes)
        time_waste_threshold = 600  # 10 minutes in seconds
        
        signals = []
        
        if time_spent >= time_waste_threshold:
            # Generate time-waste signal
            signal = detect_time_waste_pattern(
                user_id=user_id,
                session_id=session_id,
                code=code,
                language=language,
                time_spent=time_spent,
                context=context
            )
            
            if signal:
                signals.append(signal)
                
                # Store signal in DynamoDB with user_id
                store_signal(session_id, signal, user_id=user_id)
        
        # Analyze code for patterns
        if code:
            code_analysis = analyze_code_patterns(
                code=code,
                language=language,
                context=context
            )
            
            if code_analysis.get('issues'):
                # Generate signals for detected issues
                for issue in code_analysis['issues']:
                    if issue.get('severity') in ['critical', 'high']:
                        issue_signal = {
                            'signal_id': str(uuid.uuid4()),
                            'type': 'code_issue',
                            'severity': issue['severity'],
                            'message': issue['description'],
                            'suggestion': issue.get('suggestion', ''),
                            'timestamp': datetime.utcnow().isoformat()
                        }
                        signals.append(issue_signal)
                        store_signal(session_id, issue_signal, user_id=user_id)
        
        # Return response
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'success': True,
                'signals': signals,
                'signals_count': len(signals),
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        print(f"Error in signal_detector: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Internal server error',
                'message': str(e)
            })
        }


def calculate_intervention_timing(skill_level: str, time_spent: int, historical_data: Dict) -> int:
    """
    Calculates optimal intervention timing based on skill level and historical data
    
    Algorithm:
    - Base threshold: 900 seconds (15 minutes)
    - Beginner: 0.7x multiplier (intervene sooner at 10.5 min)
    - Intermediate: 1.0x multiplier (standard 15 min)
    - Advanced: 1.5x multiplier (intervene later at 22.5 min)
    - Adjust based on signal acceptance rate (if < 30%, wait 20% longer)
    
    Args:
        skill_level: Developer skill level (beginner/intermediate/advanced)
        time_spent: Time spent on current task in seconds
        historical_data: User's historical signal response data
    
    Returns:
        Optimal intervention timing in seconds
    """
    base_threshold = 900  # 15 minutes in seconds
    
    # Adjust based on skill level
    if skill_level == "beginner":
        multiplier = 0.7  # Intervene sooner (10.5 min)
    elif skill_level == "intermediate":
        multiplier = 1.0  # Standard (15 min)
    else:  # advanced
        multiplier = 1.5  # Intervene later (22.5 min)
    
    # Adjust based on historical success rate
    signal_acceptance_rate = historical_data.get("signal_acceptance_rate", 0.5)
    if signal_acceptance_rate < 0.3:
        multiplier *= 1.2  # Wait longer if signals often dismissed
    
    intervention_timing = int(base_threshold * multiplier)
    
    print(f"Intervention timing calculated: {intervention_timing}s for {skill_level} (acceptance rate: {signal_acceptance_rate})")
    
    return intervention_timing


def get_user_historical_data(user_id: str) -> Dict:
    """
    Retrieves user's historical signal response data from DynamoDB
    
    Tracks:
    - Total signals sent
    - Signals accepted (user clicked "Help")
    - Signals dismissed
    - Signal acceptance rate
    
    Args:
        user_id: User identifier
    
    Returns:
        Dictionary with historical data
    """
    try:
        table = dynamodb.Table(SIGNALS_TABLE)
        
        # Query all signals for this user
        response = table.query(
            IndexName='UserIdIndex',  # Assumes GSI exists on user_id
            KeyConditionExpression='user_id = :uid',
            ExpressionAttributeValues={
                ':uid': user_id
            }
        )
        
        signals = response.get('Items', [])
        
        if not signals:
            # No historical data, return defaults
            return {
                'total_signals': 0,
                'signals_accepted': 0,
                'signals_dismissed': 0,
                'signal_acceptance_rate': 0.5  # Default 50%
            }
        
        # Calculate statistics
        total_signals = len(signals)
        signals_accepted = sum(1 for s in signals if s.get('user_response') == 'accepted')
        signals_dismissed = sum(1 for s in signals if s.get('user_response') == 'dismissed')
        
        # Calculate acceptance rate
        responded_signals = signals_accepted + signals_dismissed
        if responded_signals > 0:
            acceptance_rate = signals_accepted / responded_signals
        else:
            acceptance_rate = 0.5  # Default if no responses yet
        
        historical_data = {
            'total_signals': total_signals,
            'signals_accepted': signals_accepted,
            'signals_dismissed': signals_dismissed,
            'signal_acceptance_rate': acceptance_rate
        }
        
        print(f"Historical data for {user_id}: {historical_data}")
        
        return historical_data
        
    except Exception as e:
        print(f"Error retrieving historical data: {e}")
        # Return defaults on error
        return {
            'total_signals': 0,
            'signals_accepted': 0,
            'signals_dismissed': 0,
            'signal_acceptance_rate': 0.5
        }


def track_signal_response(session_id: str, signal_id: str, response: str):
    """
    Tracks user response to a signal (accepted/dismissed/remind_later)
    
    This function should be called by the extension when user interacts with a signal.
    Updates the signal record in DynamoDB with the user's response.
    
    Args:
        session_id: Session identifier
        signal_id: Signal identifier
        response: User response (accepted/dismissed/remind_later)
    """
    try:
        table = dynamodb.Table(SIGNALS_TABLE)
        
        table.update_item(
            Key={
                'session_id': session_id,
                'signal_id': signal_id
            },
            UpdateExpression='SET user_response = :response, response_timestamp = :timestamp',
            ExpressionAttributeValues={
                ':response': response,
                ':timestamp': datetime.utcnow().isoformat()
            }
        )
        
        print(f"Signal response tracked: {signal_id} -> {response}")
        
    except Exception as e:
        print(f"Error tracking signal response: {e}")


def detect_time_waste_pattern(user_id: str, session_id: str, code: str, 
                               language: str, time_spent: int, context: Dict) -> Dict:
    """
    Detects time-wasting patterns using AI analysis with Bedrock Claude
    """
    try:
        skill_level = context.get('skill_level', 'beginner')
        description = context.get('description', 'coding task')
        minutes = time_spent // 60
        
        # Get historical data for adaptive timing
        historical_data = get_user_historical_data(user_id)
        
        # Calculate intervention timing based on skill level and history
        intervention_timing = calculate_intervention_timing(
            skill_level=skill_level,
            time_spent=time_spent,
            historical_data=historical_data
        )
        
        # Generate contextual message using Bedrock Claude
        message = generate_contextual_message_with_bedrock(
            skill_level=skill_level,
            description=description,
            minutes=minutes,
            code=code,
            language=language
        )
        
        # Fallback to mock if Bedrock fails
        if not message:
            message = generate_mock_ai_message(skill_level, description, minutes, code, language)
        
        signal = {
            'signal_id': f"sig_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'time_waste_alert',
            'severity': 'medium',
            'message': message,
            'time_spent': time_spent,
            'suggestion': 'Click for AI-powered debugging assistance',
            'timestamp': datetime.utcnow().isoformat(),
            'intervention_timing': intervention_timing,
            'skill_level': skill_level,
            'language': language
        }
        
        return signal
        
    except Exception as e:
        print(f"Error detecting time waste pattern: {e}")
        return None


def generate_contextual_message_with_bedrock(skill_level: str, description: str, 
                                             minutes: int, code: str, language: str) -> str:
    """
    Generates contextual messages using AWS Bedrock Claude 3 Sonnet
    
    Uses skill-level-aware prompt template with:
    - Max tokens: 200
    - Temperature: 0.7 (creative but focused)
    """
    try:
        # Create skill-level-aware prompt template
        prompt = create_skill_aware_prompt(skill_level, description, minutes, code, language)

        # Invoke AI (Bedrock with Gemini fallback)
        result = invoke_ai(prompt, max_tokens=BEDROCK_MAX_TOKENS, temperature=BEDROCK_TEMPERATURE)

        if result['success']:
            message = result['text'].strip()
            print(f"✅ AI message generated via {result['provider']}: {message[:50]}...")
            return message
        else:
            print("⚠️ All AI providers failed")
            return None
            
    except Exception as e:
        print(f"⚠️ Bedrock error: {e}")
        return None


def create_skill_aware_prompt(skill_level: str, description: str, 
                              minutes: int, code: str, language: str) -> str:
    """
    Creates a skill-level-aware prompt template for Bedrock Claude
    
    Adapts tone and suggestions based on developer skill level:
    - Beginner: More guidance, simpler explanations
    - Intermediate: Balanced approach, pattern suggestions
    - Advanced: Architectural thinking, optimization focus
    """
    # Truncate code to avoid token limits (keep first 500 chars)
    code_snippet = code[:500] if code else "No code provided"
    
    # Base context
    base_prompt = f"""You are an AI coding mentor helping a {skill_level} developer who has been working on {description} for {minutes} minutes.

Code snippet ({language}):
```{language}
{code_snippet}
```

Generate a helpful, encouraging message (under 50 words) that:
1. Acknowledges their effort
2. Provides a specific, actionable suggestion based on their skill level
3. Offers to help

"""
    
    # Add skill-level-specific guidance
    if skill_level == "beginner":
        base_prompt += """For beginners:
- Use simple, clear language
- Suggest basic debugging techniques (console.log, debugger, print statements)
- Encourage them to break down the problem
- Offer to explain concepts step-by-step

Keep it supportive and non-intimidating."""
    
    elif skill_level == "intermediate":
        base_prompt += """For intermediate developers:
- Suggest design patterns or best practices
- Point out potential logic issues or edge cases
- Recommend debugging tools or techniques
- Encourage systematic problem-solving

Keep it practical and actionable."""
    
    else:  # advanced
        base_prompt += """For advanced developers:
- Suggest architectural considerations
- Point out performance or scalability concerns
- Recommend advanced debugging or profiling techniques
- Encourage stepping back to reconsider the approach

Keep it thought-provoking and strategic."""
    
    return base_prompt


def generate_mock_ai_message(skill_level: str, description: str, minutes: int, 
                              code: str, language: str) -> str:
    """
    Generates intelligent mock AI messages based on context
    This simulates what Bedrock Claude would say
    """
    # Analyze code for common patterns
    code_lower = code.lower() if code else ""
    
    # Detect common issues
    has_console_log = 'console.log' in code_lower or 'print(' in code_lower
    has_try_catch = 'try' in code_lower and ('catch' in code_lower or 'except' in code_lower)
    has_loops = any(keyword in code_lower for keyword in ['for', 'while', 'foreach'])
    has_async = 'async' in code_lower or 'await' in code_lower or 'promise' in code_lower
    
    # Generate contextual messages
    if skill_level == 'beginner':
        if has_console_log:
            return f"🔄 {minutes} min on {description}. I see you're using console.log for debugging. Let me show you VS Code's debugger - it's much faster! Want a quick tutorial?"
        elif not has_try_catch and minutes > 20:
            return f"💡 {minutes} min debugging. Have you tried adding try-catch blocks? They help catch errors early. I can show you how!"
        else:
            return f"🔄 Time Alert: You've been working on this {description} for {minutes} minutes. I notice you're trying similar approaches. Would you like some debugging tips?"
    
    elif skill_level == 'intermediate':
        if has_async and minutes > 15:
            return f"⚡ {minutes} min on async code. Common issue: Promise handling. Have you checked if you're awaiting all promises? I can help debug!"
        elif has_loops and minutes > 20:
            return f"🔍 {minutes} min with loops. Might be a logic issue or infinite loop. Want me to analyze the loop conditions?"
        else:
            return f"💡 Hey! {minutes} minutes on this {description}. I see a pattern here - let me suggest an alternative approach that might help."
    
    else:  # advanced
        if minutes > 25:
            return f"🤔 {minutes} min invested. This might need architectural rethinking. Want to discuss design patterns or alternative approaches?"
        elif has_async:
            return f"⚡ {minutes} min on async logic. Consider using Promise.all() or async/await patterns. Want to explore optimizations?"
        else:
            return f"🤔 {minutes} minutes invested. I've analyzed your approach - there might be a more efficient solution. Want to explore it?"


def analyze_code_patterns(code: str, language: str, context: Dict) -> Dict:
    """
    Analyzes code for patterns and issues using AI (Bedrock with Gemini fallback)
    """
    if not code or len(code.strip()) < 10:
        return {}

    skill_level = context.get('skill_level', 'intermediate')
    description = context.get('description', '')

    prompt = f"""Analyze this {language} code for a {skill_level} developer. Return JSON only.

Code:
```{language}
{code[:3000]}
```

Context: {description[:200]}

Return JSON with:
{{
  "issues": [
    {{
      "type": "bug|performance|security|style",
      "severity": "critical|high|medium|low",
      "line": 0,
      "message": "Brief issue description",
      "suggestion": "How to fix"
    }}
  ],
  "quality_score": 0-100,
  "patterns_detected": ["list of patterns"]
}}"""

    result = invoke_ai(prompt, max_tokens=500, temperature=0.3)
    if not result['success']:
        return {}

    text = result['text']

    try:
        import re as _re
        json_match = _re.search(r'\{[\s\S]*\}', text)
        if json_match:
            return json.loads(json_match.group())
        return {}
    except Exception as e:
        print(f"Error parsing code analysis response: {e}")
        return {}


def store_signal(session_id: str, signal: Dict, user_id: str = None, max_retries: int = 3):
    """
    Stores signal in DynamoDB with exponential backoff retry
    
    Args:
        session_id: Session identifier
        signal: Signal data dictionary
        user_id: User identifier (optional, for tracking)
        max_retries: Maximum number of retry attempts (default: 3)
    """
    retry_count = 0
    base_delay = 0.1  # 100ms base delay
    
    while retry_count <= max_retries:
        try:
            table = dynamodb.Table(SIGNALS_TABLE)
            
            # Generate UUID for signal if not present
            if 'signal_id' not in signal or not signal['signal_id']:
                signal['signal_id'] = str(uuid.uuid4())
            
            item = {
                'session_id': session_id,
                'signal_id': signal['signal_id'],
                'type': signal['type'],
                'severity': signal.get('severity', 'medium'),
                'message': signal['message'],
                'suggestion': signal.get('suggestion', ''),
                'timestamp': signal['timestamp'],
                'intervention_timing': signal.get('intervention_timing', 900),
                'user_response': 'pending',
                'skill_level': signal.get('skill_level', 'intermediate'),
                'language': signal.get('language', 'unknown'),
                'time_spent': signal.get('time_spent', 0)
            }
            
            # Add user_id if provided
            if user_id:
                item['user_id'] = user_id
            
            # Store in DynamoDB
            table.put_item(Item=item)
            print(f"✅ Signal stored successfully: {signal['signal_id']}")
            return True
            
        except ClientError as e:
            error_code = e.response['Error']['Code']
            
            # Check if error is retryable
            if error_code in ['ProvisionedThroughputExceededException', 'ThrottlingException', 'ServiceUnavailable']:
                retry_count += 1
                
                if retry_count <= max_retries:
                    # Calculate exponential backoff delay
                    delay = base_delay * (2 ** retry_count)
                    print(f"⚠️ DynamoDB error ({error_code}), retrying in {delay}s... (attempt {retry_count}/{max_retries})")
                    
                    import time
                    time.sleep(delay)
                else:
                    print(f"❌ Max retries exceeded for signal storage: {e}")
                    return False
            else:
                # Non-retryable error
                print(f"❌ Non-retryable DynamoDB error: {e}")
                return False
                
        except Exception as e:
            print(f"❌ Unexpected error storing signal: {e}")
            return False
    
    return False
