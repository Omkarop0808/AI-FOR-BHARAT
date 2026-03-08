"""
CodePartner - Voice Explainer Lambda Function
Generates multilingual audio explanations using Amazon Polly and Bedrock Claude
With Edge TTS fallback for reliable multilingual speech synthesis
"""

import json
import os
import asyncio
import boto3
import requests
import edge_tts
from datetime import datetime
from typing import Dict

# Initialize clients
polly = boto3.client('polly', region_name=os.environ.get('POLLY_REGION', 'us-east-1'))
s3 = boto3.client('s3', region_name=os.environ.get('AWS_REGION', 'us-east-1'))
bedrock = boto3.client('bedrock-runtime', region_name=os.environ.get('BEDROCK_REGION', 'us-east-1'))

# Environment variables
S3_AUDIO_BUCKET = os.environ.get('AUDIO_BUCKET', 'codepartner-audio-dev-825979908576')
BEDROCK_MODEL_ID = os.environ.get('BEDROCK_MODEL_ID', 'us.anthropic.claude-sonnet-4-20250514-v1:0')

# Gemini fallback configuration
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY', '')
GEMINI_MODEL = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')


def invoke_ai(prompt, max_tokens=2500, temperature=0.7):
    """Invoke AI: tries Bedrock first, falls back to Gemini."""
    try:
        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": [{"role": "user", "content": prompt}]
        }
        response = bedrock.invoke_model(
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


# Edge TTS voice mapping - dedicated voices per language and explanation style
# Each language has a unique, high-quality voice (unlike Polly which uses one voice for all Indian languages)
EDGE_TTS_VOICES = {
    'hindi': {
        'teacher': 'hi-IN-SwaraNeural',    # Female, warm and clear - great for teaching
        'expert': 'hi-IN-MadhurNeural',     # Male, professional tone
        'simple': 'hi-IN-SwaraNeural',      # Female, friendly for simple explanations
    },
    'tamil': {
        'teacher': 'ta-IN-PallaviNeural',   # Female, clear Tamil voice
        'expert': 'ta-IN-ValluvarNeural',   # Male, professional Tamil voice
        'simple': 'ta-IN-PallaviNeural',    # Female, friendly
    },
    'telugu': {
        'teacher': 'te-IN-ShrutiNeural',    # Female, clear Telugu voice
        'expert': 'te-IN-MohanNeural',      # Male, professional Telugu voice
        'simple': 'te-IN-ShrutiNeural',     # Female, friendly
    },
    'english': {
        'teacher': 'en-IN-NeerjaNeural',    # Female, Indian English - warm teacher tone
        'expert': 'en-IN-PrabhatNeural',    # Male, Indian English - professional
        'simple': 'en-IN-NeerjaNeural',     # Female, Indian English - friendly
    }
}


async def _generate_edge_tts(text: str, voice: str, output_path: str):
    """Async helper to generate audio using Edge TTS."""
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(output_path)


def generate_audio_edge_tts(text: str, language: str, session_id: str, style: str = 'teacher') -> Dict:
    """
    Fallback TTS using Edge TTS (Microsoft) when Polly fails.
    Free, no API key needed, with dedicated voices for Hindi, Tamil, Telugu, English.
    """
    try:
        # Get the right voice for language + style
        lang_voices = EDGE_TTS_VOICES.get(language, EDGE_TTS_VOICES['english'])
        voice = lang_voices.get(style, lang_voices['teacher'])

        # Generate audio to a temp file
        timestamp = int(datetime.utcnow().timestamp() * 1000)
        filename = f"explanation_{language}_{session_id}_{timestamp}.mp3"
        tmp_path = f"/tmp/{filename}"

        # Run async edge-tts in sync context
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_until_complete(_generate_edge_tts(text, voice, tmp_path))
        finally:
            loop.close()

        # Read generated file and upload to S3
        with open(tmp_path, 'rb') as f:
            audio_data = f.read()

        # Clean up temp file
        os.remove(tmp_path)

        s3.put_object(
            Bucket=S3_AUDIO_BUCKET,
            Key=filename,
            Body=audio_data,
            ContentType='audio/mpeg',
            Metadata={
                'language': language,
                'session_id': session_id,
                'tts_provider': 'edge-tts',
                'voice': voice,
                'generated_at': datetime.utcnow().isoformat()
            }
        )

        audio_url = s3.generate_presigned_url(
            'get_object',
            Params={'Bucket': S3_AUDIO_BUCKET, 'Key': filename},
            ExpiresIn=3600
        )

        print(f"✅ Edge TTS fallback succeeded: {filename} (voice: {voice})")

        return {
            'success': True,
            'audio_url': audio_url,
            'filename': filename,
            'duration': len(audio_data) / 16000,
            'provider': 'edge-tts'
        }

    except Exception as e:
        print(f"❌ Edge TTS fallback failed: {e}")
        return {
            'success': False,
            'error': str(e),
            'provider': 'edge-tts'
        }


def clean_text_for_speech(text: str) -> str:
    """
    Strip markdown formatting and code blocks from text before sending to TTS.
    TTS engines should not read code syntax, backticks, or markdown symbols.
    """
    import re

    # Remove code blocks entirely - replace with spoken reference
    cleaned = re.sub(r'```[\s\S]*?```', ' (see the code example in the text explanation) ', text)

    # Remove inline code backticks
    cleaned = re.sub(r'`([^`]+)`', r'\1', cleaned)

    # Remove markdown bold/italic markers
    cleaned = re.sub(r'\*\*([^*]+)\*\*', r'\1', cleaned)
    cleaned = re.sub(r'\*([^*]+)\*', r'\1', cleaned)

    # Remove markdown headers
    cleaned = re.sub(r'^#{1,3}\s+', '', cleaned, flags=re.MULTILINE)

    # Remove section header markers like **Header**:
    cleaned = re.sub(r'\*\*[^*]+\*\*:?\s*', '', cleaned)

    # Remove bullet/list markers
    cleaned = re.sub(r'^[-•*]\s+', '', cleaned, flags=re.MULTILINE)
    cleaned = re.sub(r'^\d+\.\s+', '', cleaned, flags=re.MULTILINE)

    # Remove URLs
    cleaned = re.sub(r'https?://\S+', '', cleaned)

    # Clean up excessive whitespace
    cleaned = re.sub(r'\n{3,}', '\n\n', cleaned)
    cleaned = re.sub(r'[ \t]+', ' ', cleaned)
    cleaned = cleaned.strip()

    return cleaned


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
        custom_instructions = body.get('custom_instructions', '')
        
        if not user_id or not session_id or not text:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing required fields: user_id, session_id, text'})
            }
        
        # Generate text explanation using Bedrock Claude
        text_explanation = generate_text_explanation(text, language, context_data, custom_instructions)

        # Clean text for speech - strip markdown/code before sending to TTS
        speech_text = clean_text_for_speech(text_explanation)

        # Generate audio using Amazon Polly with Edge TTS fallback
        style = context_data.get('style', 'teacher')
        audio_result = generate_audio(speech_text, language, session_id, style)
        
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


def generate_text_explanation(text: str, language: str, context: Dict, custom_instructions: str = '') -> str:
    """
    Generates structured text explanation using Bedrock Claude with Gemini fallback.
    If custom_instructions is provided, uses it as the prompt directly.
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
        
        # If custom_instructions provided (from frontend PromptTemplates), use it directly
        if custom_instructions and len(custom_instructions) > 50:
            prompt = custom_instructions
        else:
            # Create prompt template for well-structured code explanation
            prompt = f"""You are an expert code mentor explaining code to a developer.

Skill Level: {skill_level}
Topic: {topic}
Code/Issue to explain:
```
{text}
```

Explanation Style: {style_instruction}
{language_instruction}
{context_section}

You MUST respond in EXACTLY this structured format with these section headers:

**Problem Description**: [1-2 sentences: what this code does and what problem or concept it addresses]

**Why It's Important**: [1-2 sentences: why understanding this matters for real applications]

**Solution Approach**: [Detailed step-by-step explanation of how the code works]

Step 1: [First key concept or operation in the code]
Step 2: [Second key concept or operation]
Step 3: [Third key concept or operation]
(Add more steps as needed)

**Code Examples**:
```
[Show a clean, properly formatted code example - either the corrected version or a usage example]
```

**Best Practices**:
- [Practice 1 related to this code pattern]
- [Practice 2 for production use]
- [Practice 3 for maintainability]

RULES:
- Reference specific variable names, function names, and line numbers from the code
- Format ALL code inside triple backtick code blocks with language identifier
- Keep each section focused and concise
- Use bullet points and numbered lists for clarity
- Do NOT repeat greetings or introductions
- Do NOT include unnecessary filler text
- Make the explanation concrete, specific, and actionable
- Use the {style} explanation style throughout"""

        # Call AI (Bedrock with Gemini fallback)
        result = invoke_ai(prompt, max_tokens=2500, temperature=0.7)

        if result['success']:
            explanation = result['text']
        else:
            raise Exception('All AI providers failed')
        
        # Remove duplicate phrases (Issue 8 fix)
        explanation = remove_duplicate_phrases(explanation)
        
        print(f"Generated text explanation for {topic} at {skill_level} level")
        return explanation
        
    except Exception as e:
        print(f"Error generating text explanation: {e}")
        # Return structured fallback instead of raw text dump
        return f"""**Problem Description**: This code needs explanation but the AI service is temporarily unavailable.

**Why It's Important**: Understanding your code helps you write better, more maintainable software.

**Solution Approach**:
The code you selected appears to be related to: {topic}

Please try again in a moment, or use a different explanation style.

**Code Examples**:
```
{text[:500] if len(text) > 500 else text}
```

**Best Practices**:
- Break complex code into smaller, well-named functions
- Add comments for non-obvious logic
- Write tests to verify behavior"""


def generate_audio(text: str, language: str, session_id: str, style: str = 'teacher') -> Dict:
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
        print(f"⚠️ Polly failed completely: {e}. Trying Edge TTS fallback...")
        return generate_audio_edge_tts(text, language, session_id, style)
