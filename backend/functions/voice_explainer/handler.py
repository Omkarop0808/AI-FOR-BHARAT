"""
CodePartner - Voice Explainer Lambda Function
Generates multilingual audio explanations using Amazon Polly and Bedrock Claude
"""

import json
import os
import boto3
from datetime import datetime
from typing import Dict

# Initialize clients
polly = boto3.client('polly', region_name=os.environ.get('POLLY_REGION', 'ap-south-1'))
s3 = boto3.client('s3', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))
bedrock = boto3.client('bedrock-runtime', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))

# Environment variables
S3_AUDIO_BUCKET = os.environ.get('AUDIO_BUCKET', 'codepartner-audio-dev-825979908576')
BEDROCK_MODEL_ID = 'anthropic.claude-3-sonnet-20240229-v1:0'


def remove_duplicate_phrases(text: str) -> str:
    """
    Remove duplicate phrases from explanation text (Issue 8 fix)
    Removes repeated phrases like "Hey! Let me explain this issue:"
    """
    # Common repeated phrases to remove
    repeated_phrases = [
        'Hey! Let me explain this issue:',
        'Let me explain this issue:',
        'Hey! Let me explain:',
        'Let me explain:',
        'Here\'s the explanation:',
        'I\'ll explain this:'
    ]
    
    # Remove duplicate occurrences of common phrases
    for phrase in repeated_phrases:
        # Count occurrences
        count = text.count(phrase)
        if count > 1:
            # Keep only the first occurrence
            text = text.replace(phrase, '', count - 1)
            print(f"Removed {count - 1} duplicate occurrence(s) of: {phrase}")
    
    # Remove duplicate paragraphs (exact matches)
    paragraphs = text.split('\n\n')
    unique_paragraphs = []
    seen_paragraphs = set()
    
    for para in paragraphs:
        trimmed = para.strip()
        if trimmed and trimmed not in seen_paragraphs:
            unique_paragraphs.append(para)
            seen_paragraphs.add(trimmed)
        elif trimmed:
            print(f"Removed duplicate paragraph: {trimmed[:50]}...")
    
    text = '\n\n'.join(unique_paragraphs)
    
    # Remove excessive whitespace
    import re
    text = re.sub(r'\n{3,}', '\n\n', text)  # Max 2 consecutive newlines
    text = re.sub(r'[ \t]+', ' ', text)  # Multiple spaces to single space
    text = text.strip()
    
    return text


def lambda_handler(event, context):
    """
    Main Lambda handler for voice explanation generation
    
    Expected event structure:
    {
        "user_id": "user-123",
        "session_id": "session-456",
        "text": "explanation text here",
        "language": "hindi",  # hindi, tamil, telugu, english
        "context": {
            "skill_level": "beginner",
            "topic": "SQL injection"
        }
    }
    """
    
    try:
        if 'body' in event:
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        else:
            body = event
        
        user_id = body.get('user_id')
        session_id = body.get('session_id')
        text = body.get('text', '')
        language = body.get('language', 'english').lower()
        context_data = body.get('context', {})
        
        if not user_id or not session_id or not text:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing required fields: user_id, session_id, text'})
            }
        
        # Generate text explanation using Bedrock Claude
        text_explanation = generate_text_explanation(text, language, context_data)
        
        # Generate audio using Amazon Polly (async, non-blocking for client)
        audio_result = generate_audio(text_explanation, language, session_id)
        
        if not audio_result['success']:
            # Return text explanation even if audio fails
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({
                    'success': True,
                    'text_explanation': text_explanation,
                    'audio_url': None,
                    'audio_error': audio_result.get('error', 'Audio generation failed'),
                    'language': language,
                    'timestamp': datetime.utcnow().isoformat()
                })
            }
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'success': True,
                'text_explanation': text_explanation,
                'audio_url': audio_result['audio_url'],
                'language': language,
                'duration': audio_result.get('duration', 0),
                'timestamp': datetime.utcnow().isoformat()
            })
        }
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': str(e)})
        }


def generate_text_explanation(text: str, language: str, context: Dict) -> str:
    """
    Generates friendly, humanized text explanation using Bedrock Claude
    Adapted to skill level with culturally relevant Indian examples
    """
    try:
        skill_level = context.get('skill_level', 'intermediate')
        topic = context.get('topic', 'coding issue')
        style = context.get('style', 'teacher')
        
        # Extract code context parameters (Bug 2 fix)
        selected_code = context.get('selected_code', '')
        file_path = context.get('file_path', '')
        function_name = context.get('function_name', '')
        line_numbers = context.get('line_numbers', {})
        
        # Map language codes to full names (Bug 3 fix)
        language_names = {
            'hindi': 'Hindi (हिंदी)',
            'tamil': 'Tamil (தமிழ்)',
            'telugu': 'Telugu (తెలుగు)',
            'english': 'English'
        }
        language_name = language_names.get(language, 'English')
        
        # Style-specific instructions (Bug 4 fix)
        style_instructions = {
            'teacher': "Explain in detail like a patient teacher, use analogies, provide examples, be verbose and educational. Break down complex concepts step by step.",
            'expert': "Provide a concise, technical explanation. Use precise terminology. Be brief and to the point. Assume advanced knowledge. Focus on the core issue without excessive elaboration.",
            'simple': "Explain in the simplest possible terms, as if explaining to a 5-year-old. Avoid jargon. Use everyday analogies. Make it fun and easy to understand."
        }
        style_instruction = style_instructions.get(style, style_instructions['teacher'])
        
        # Language instruction (Bug 3 fix)
        language_instruction = ""
        if language != 'english':
            language_instruction = f"\n\nIMPORTANT: Generate the ENTIRE explanation in {language_name} language. Use proper {language_name} vocabulary and grammar. Translate all content including technical terms appropriately. The explanation must be completely in {language_name}, not English."
        
        # Context analysis section (Bug 2 fix)
        context_section = ""
        if selected_code or file_path or function_name:
            context_section = f"""

## Code Context Analysis
The code is from: {file_path if file_path else 'unknown file'}
Function/Method: {function_name if function_name else 'unknown'}
Lines: {line_numbers.get('start', '?')}-{line_numbers.get('end', '?')}

Analyze what this code does in the context of the larger codebase. Explain:
1. What file/module this code belongs to and its purpose
2. What the function/class does and its role
3. How it relates to other parts of the codebase
4. Why this code exists and what problem it solves
5. The surrounding context and how this fits into the application architecture

Generate a "Surrounding Context" section that provides this contextual analysis."""
        
        # Create prompt template for culturally relevant Indian examples
        prompt = f"""You are a friendly software engineer mentor explaining a coding concept to a developer in India.

Skill Level: {skill_level}
Topic: {topic}
Issue to explain: {text}

Explanation Style: {style_instruction}
{language_instruction}
{context_section}

Generate a friendly, humanized explanation that:
1. Starts with a casual greeting like "Hey!" or "Hi there!" (ONLY ONCE at the beginning)
2. Explains the issue in simple terms like a teacher would
3. Uses culturally relevant Indian examples and analogies when appropriate (e.g., ordering food online, railway booking, cricket scores)
4. Includes practical code examples with proper formatting
5. Links the concept to broader programming principles
6. Explains WHY this matters in production/real-world scenarios
7. Keeps the tone conversational and encouraging
8. Follows the specified explanation style above

IMPORTANT: Do NOT repeat the greeting or introduction. Say "Hey! Let me explain this issue:" ONLY ONCE at the very beginning.

Format the explanation with:
- Clear paragraphs
- Code examples in triple backticks with language identifier
- Practical analogies that make sense to Indian developers
- Emphasis on real-world impact

Write as if you're a senior engineer explaining nicely and simply to a colleague over chai.

Generate the explanation now:"""

        # Call Bedrock Claude
        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 2500,  # Increased from 1000 to 2500 for complete explanations (Bug 1 fix)
            "temperature": 0.7,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }
        
        response = bedrock.invoke_model(
            modelId=BEDROCK_MODEL_ID,
            body=json.dumps(request_body)
        )
        
        response_body = json.loads(response['body'].read())
        explanation = response_body['content'][0]['text']
        
        # Remove duplicate phrases (Issue 8 fix)
        explanation = remove_duplicate_phrases(explanation)
        
        print(f"Generated text explanation for {topic} at {skill_level} level")
        return explanation
        
    except Exception as e:
        print(f"Error generating text explanation: {e}")
        # Fallback to original text if Bedrock fails
        return f"Hey! Let me explain this issue:\n\n{text}\n\nThis is important to fix to ensure your code works reliably in production."


def generate_audio(text: str, language: str, session_id: str) -> Dict:
    """
    Generates audio using Amazon Polly and stores in S3
    Supports Hindi, Tamil, Telugu, and English with proper voice mapping
    
    IMPORTANT: Polly voice support for Indian languages:
    - Hindi: Aditi (neural engine supported)
    - Tamil: Aditi (standard engine only, bilingual hi-IN+ta-IN)
    - Telugu: Aditi (standard engine only, bilingual hi-IN+te-IN)
    - English: Joanna (neural engine supported)
    """
    try:
        # Map language to Polly voice, engine, and language code
        # CRITICAL: Aditi only supports neural engine for Hindi (hi-IN)
        # For Tamil and Telugu, use standard engine with bilingual mode
        voice_config = {
            'hindi': {
                'voice': 'Aditi',
                'engine': 'neural',  # Neural supported for Hindi
                'language_code': 'hi-IN'
            },
            'tamil': {
                'voice': 'Aditi',
                'engine': 'standard',  # Neural NOT supported for Tamil, use standard
                'language_code': 'hi-IN'  # Use hi-IN as base, Aditi is bilingual
            },
            'telugu': {
                'voice': 'Aditi',
                'engine': 'standard',  # Neural NOT supported for Telugu, use standard
                'language_code': 'hi-IN'  # Use hi-IN as base, Aditi is bilingual
            },
            'english': {
                'voice': 'Joanna',
                'engine': 'neural',
                'language_code': 'en-US'
            }
        }
        
        config = voice_config.get(language, voice_config['english'])
        voice_id = config['voice']
        engine = config['engine']
        language_code = config['language_code']
        
        # Escape XML special characters in text to prevent SSML parsing errors
        import html
        escaped_text = html.escape(text)
        
        # Wrap text in SSML prosody tags for better speech quality
        # Adjust speaking rate to medium for better comprehension (changed from slow)
        # Add breaks and emphasis for natural-sounding speech
        ssml_text = f'''<speak>
            <prosody rate="medium" pitch="medium" volume="loud">
                <break time="300ms"/>
                {escaped_text}
                <break time="500ms"/>
            </prosody>
        </speak>'''
        
        # Generate speech using Polly with proper language code and SSML
        # Try configured engine first, fall back to standard if it fails
        polly_params = {
            'Text': ssml_text,
            'TextType': 'ssml',  # Enable SSML processing
            'OutputFormat': 'mp3',
            'VoiceId': voice_id,
            'Engine': engine,
            'LanguageCode': language_code  # Always include language code
        }
        
        try:
            response = polly.synthesize_speech(**polly_params)
            print(f"✓ Audio generated using {engine} engine for {language} (voice: {voice_id}, lang_code: {language_code})")
        except Exception as e:
            # Fallback to standard engine if neural fails
            if engine == 'neural':
                print(f"⚠ Neural engine failed: {e}. Falling back to standard engine.")
                polly_params['Engine'] = 'standard'
                response = polly.synthesize_speech(**polly_params)
                print(f"✓ Audio generated using standard engine (fallback) for {language}")
            else:
                raise e
        
        # Generate unique filename with naming convention
        timestamp = int(datetime.utcnow().timestamp() * 1000)
        filename = f"explanation_{language}_{session_id}_{timestamp}.mp3"
        
        # Upload to S3
        audio_stream = response['AudioStream'].read()
        
        s3.put_object(
            Bucket=S3_AUDIO_BUCKET,
            Key=filename,
            Body=audio_stream,
            ContentType='audio/mpeg',
            Metadata={
                'language': language,
                'session_id': session_id,
                'generated_at': datetime.utcnow().isoformat()
            }
        )
        
        # Generate presigned URL (valid for 1 hour)
        audio_url = s3.generate_presigned_url(
            'get_object',
            Params={'Bucket': S3_AUDIO_BUCKET, 'Key': filename},
            ExpiresIn=3600
        )
        
        print(f"Audio generated: {filename} for language: {language}")
        
        return {
            'success': True,
            'audio_url': audio_url,
            'filename': filename,
            'duration': len(audio_stream) / 16000  # Approximate duration
        }
        
    except Exception as e:
        print(f"Error generating audio: {e}")
        return {
            'success': False,
            'error': str(e)
        }
