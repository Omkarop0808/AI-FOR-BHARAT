"""
CodePartner - Feedback Lambda Function
Collects user feedback on all features and stores it in DynamoDB for analysis
Similar to GitHub Copilot's feedback system
"""

import json
import os
import uuid
from datetime import datetime
from typing import Dict, Any

import boto3
import requests
from botocore.exceptions import ClientError

# Initialize clients
dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'us-east-1'))
bedrock_runtime = boto3.client('bedrock-runtime', region_name=os.environ.get('BEDROCK_REGION', 'us-east-1'))

# Table name from environment
FEEDBACK_TABLE = os.environ.get('FEEDBACK_TABLE', 'CodePartner-Feedback-dev')

# Bedrock configuration for AI analysis - read from environment
BEDROCK_MODEL_ID = os.environ.get('BEDROCK_MODEL_ID', 'us.anthropic.claude-sonnet-4-20250514-v1:0')
BEDROCK_MAX_TOKENS = 300
BEDROCK_TEMPERATURE = 0.5

# Gemini fallback configuration
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')


def lambda_handler(event, context):
    """
    Main Lambda handler for feedback collection
    
    Expected event structure:
    {
        "user_id": "user-123",
        "session_id": "session-456",
        "feedback_type": "signal|risk_alert|explanation|retrospective|session",
        "rating": "positive|negative|neutral",
        "quick_feedback": "thumbs_up|thumbs_down",
        "detailed_feedback": "Optional detailed text feedback",
        "context": {
            "feature_id": "signal-789",
            "feature_type": "time_waste_alert",
            "timestamp": "2024-01-15T10:30:00Z"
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
        feedback_type = body.get('feedback_type')
        rating = body.get('rating')
        quick_feedback = body.get('quick_feedback')
        detailed_feedback = body.get('detailed_feedback', '')
        context = body.get('context', {})
        
        # Validate required fields
        if not user_id or not session_id or not feedback_type:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Missing required fields: user_id, session_id, feedback_type'
                })
            }
        
        # Validate feedback_type
        valid_types = ['signal', 'risk_alert', 'explanation', 'retrospective', 'session']
        if feedback_type not in valid_types:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Invalid feedback_type. Must be one of: {", ".join(valid_types)}'
                })
            }
        
        # Validate rating
        valid_ratings = ['positive', 'negative', 'neutral']
        if rating and rating not in valid_ratings:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Invalid rating. Must be one of: {", ".join(valid_ratings)}'
                })
            }
        
        # Validate quick_feedback
        valid_quick_feedback = ['thumbs_up', 'thumbs_down']
        if quick_feedback and quick_feedback not in valid_quick_feedback:
            return {
                'statusCode': 400,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': f'Invalid quick_feedback. Must be one of: {", ".join(valid_quick_feedback)}'
                })
            }
        
        # Determine rating from quick_feedback if not provided
        if not rating and quick_feedback:
            rating = 'positive' if quick_feedback == 'thumbs_up' else 'negative'
        
        # Generate feedback ID
        feedback_id = str(uuid.uuid4())
        
        # Categorize and analyze feedback
        analysis = analyze_feedback({
            'rating': rating,
            'quick_feedback': quick_feedback,
            'detailed_feedback': detailed_feedback,
            'feedback_type': feedback_type
        })
        
        # Store feedback in DynamoDB
        success = store_feedback(
            user_id=user_id,
            feedback_id=feedback_id,
            session_id=session_id,
            feedback_type=feedback_type,
            rating=rating,
            quick_feedback=quick_feedback,
            detailed_feedback=detailed_feedback,
            context=context,
            is_valid=analysis['is_valid'],
            insights=analysis.get('insights')
        )
        
        if not success:
            return {
                'statusCode': 500,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({
                    'error': 'Failed to store feedback'
                })
            }
        
        # Return success response
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'success': True,
                'feedback_id': feedback_id,
                'message': 'Thank you for your feedback!',
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        print(f"Error in feedback handler: {str(e)}")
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


def analyze_feedback(feedback_data: Dict) -> Dict:
    """
    Categorizes feedback and flags valid feedback for system improvement
    
    Valid feedback criteria:
    - Positive feedback with detailed text: Identifies what worked well
    - Negative feedback with detailed text: Identifies improvement areas
    - Quick feedback only: Less actionable, not flagged as valid
    
    Args:
        feedback_data: Dictionary containing feedback information
    
    Returns:
        Dictionary with analysis results:
        {
            'is_valid': bool,
            'insights': str or None,
            'requires_review': bool
        }
    """
    try:
        rating = feedback_data.get('rating')
        detailed_feedback = feedback_data.get('detailed_feedback', '').strip()
        feedback_type = feedback_data.get('feedback_type')
        
        # Categorize feedback
        if rating == 'positive' and detailed_feedback:
            # Valid positive feedback - identify what worked well
            is_valid = True
            insights = extract_positive_insights(detailed_feedback, feedback_type)
            requires_review = False
            
        elif rating == 'negative' and detailed_feedback:
            # Valid negative feedback - identify improvement areas
            is_valid = True
            insights = extract_improvement_areas(detailed_feedback, feedback_type)
            requires_review = True
            
        else:
            # Quick feedback only - less actionable
            is_valid = False
            insights = None
            requires_review = False
        
        print(f"Feedback analysis: is_valid={is_valid}, requires_review={requires_review}")
        
        return {
            'is_valid': is_valid,
            'insights': insights,
            'requires_review': requires_review
        }
        
    except Exception as e:
        print(f"Error analyzing feedback: {e}")
        return {
            'is_valid': False,
            'insights': None,
            'requires_review': False
        }


def extract_positive_insights(detailed_feedback: str, feedback_type: str) -> str:
    """
    Extracts insights from positive feedback using AI
    
    Uses Bedrock Claude to identify:
    - What features users appreciate
    - What workflows are effective
    - What should be maintained or enhanced
    
    Args:
        detailed_feedback: User's detailed feedback text
        feedback_type: Type of feature being reviewed
    
    Returns:
        Extracted insights as string
    """
    try:
        prompt = f"""Analyze this positive user feedback about a {feedback_type} feature in a coding assistant tool.

User feedback: "{detailed_feedback}"

Extract key insights about:
1. What the user found helpful
2. What workflow or feature worked well
3. What should be maintained or enhanced

Provide a concise summary (2-3 sentences) of actionable insights."""

        # Use Bedrock for AI analysis
        insights = invoke_bedrock_for_insights(prompt)
        
        if insights:
            return insights
        else:
            # Fallback to simple extraction
            return f"User appreciated {feedback_type} feature. Detailed feedback: {detailed_feedback[:100]}"
            
    except Exception as e:
        print(f"Error extracting positive insights: {e}")
        return f"Positive feedback on {feedback_type}"


def extract_improvement_areas(detailed_feedback: str, feedback_type: str) -> str:
    """
    Extracts improvement areas from negative feedback using AI
    
    Uses Bedrock Claude to identify:
    - Specific pain points
    - Feature gaps or issues
    - Suggested improvements
    
    Args:
        detailed_feedback: User's detailed feedback text
        feedback_type: Type of feature being reviewed
    
    Returns:
        Extracted improvement areas as string
    """
    try:
        prompt = f"""Analyze this negative user feedback about a {feedback_type} feature in a coding assistant tool.

User feedback: "{detailed_feedback}"

Extract key improvement areas:
1. Specific pain points or issues
2. Feature gaps or problems
3. Suggested improvements or fixes

Provide a concise summary (2-3 sentences) of actionable improvement areas."""

        # Use Bedrock for AI analysis
        insights = invoke_bedrock_for_insights(prompt)
        
        if insights:
            return insights
        else:
            # Fallback to simple extraction
            return f"User reported issues with {feedback_type} feature. Detailed feedback: {detailed_feedback[:100]}"
            
    except Exception as e:
        print(f"Error extracting improvement areas: {e}")
        return f"Negative feedback on {feedback_type}"


def invoke_bedrock_for_insights(prompt: str) -> str:
    """
    Invokes AI (Bedrock with Gemini fallback) to extract insights from feedback

    Args:
        prompt: Analysis prompt

    Returns:
        Extracted insights or None if failed
    """
    # Try Bedrock first
    try:
        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": BEDROCK_MAX_TOKENS,
            "temperature": BEDROCK_TEMPERATURE,
            "messages": [{"role": "user", "content": prompt}]
        }
        response = bedrock_runtime.invoke_model(
            modelId=BEDROCK_MODEL_ID,
            body=json.dumps(request_body)
        )
        response_body = json.loads(response['body'].read())
        if response_body.get('content') and len(response_body['content']) > 0:
            insights = response_body['content'][0]['text'].strip()
            print(f"✅ Bedrock insights extracted: {insights[:50]}...")
            return insights
    except Exception as e:
        print(f"⚠️ Bedrock error: {e}")

    # Fallback to Gemini
    if GEMINI_API_KEY:
        try:
            url = f'https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}'
            body = {
                'contents': [{'role': 'user', 'parts': [{'text': prompt}]}],
                'generationConfig': {'maxOutputTokens': BEDROCK_MAX_TOKENS, 'temperature': BEDROCK_TEMPERATURE}
            }
            resp = requests.post(url, json=body, timeout=30)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get('candidates', [])
                if candidates and candidates[0].get('content', {}).get('parts'):
                    text = candidates[0]['content']['parts'][0].get('text', '')
                    print("✅ Gemini fallback succeeded for insights")
                    return text.strip()
        except Exception as e:
            print(f"❌ Gemini fallback failed: {e}")

    return None


def store_feedback(user_id: str, feedback_id: str, session_id: str, 
                   feedback_type: str, rating: str, quick_feedback: str,
                   detailed_feedback: str, context: Dict, is_valid: bool,
                   insights: str = None, max_retries: int = 3) -> bool:
    """
    Stores feedback in DynamoDB with exponential backoff retry
    
    Args:
        user_id: User identifier
        feedback_id: Feedback UUID
        session_id: Session identifier
        feedback_type: Type of feedback (signal, risk_alert, etc.)
        rating: Feedback rating (positive, negative, neutral)
        quick_feedback: Quick feedback (thumbs_up, thumbs_down)
        detailed_feedback: Detailed feedback text
        context: Context information (feature_id, feature_type, timestamp)
        is_valid: Whether feedback is valid for system improvement
        insights: Extracted insights from AI analysis
        max_retries: Maximum number of retry attempts
    
    Returns:
        True if successful, False otherwise
    """
    retry_count = 0
    base_delay = 0.1  # 100ms base delay
    
    while retry_count <= max_retries:
        try:
            table = dynamodb.Table(FEEDBACK_TABLE)
            
            # Prepare item
            item = {
                'user_id': user_id,
                'feedback_id': feedback_id,
                'session_id': session_id,
                'feedback_type': feedback_type,
                'rating': rating,
                'quick_feedback': quick_feedback,
                'detailed_feedback': detailed_feedback,
                'context': context,
                'is_valid': is_valid,
                'created_at': datetime.utcnow().isoformat(),
                'processed': False
            }
            
            # Add insights if available
            if insights:
                item['insights'] = insights
            
            # Store in DynamoDB
            table.put_item(Item=item)
            print(f"✅ Feedback stored successfully: {feedback_id}")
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
                    print(f"❌ Max retries exceeded for feedback storage: {e}")
                    return False
            else:
                # Non-retryable error
                print(f"❌ Non-retryable DynamoDB error: {e}")
                return False
                
        except Exception as e:
            print(f"❌ Unexpected error storing feedback: {e}")
            return False
    
    return False
