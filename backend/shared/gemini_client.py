"""
CodePartner - Gemini API Fallback Client
Temporary fallback when AWS Bedrock is unavailable.
Remove this file when Bedrock access is restored.
"""

import json
import os
import requests
from typing import Dict, Optional
from datetime import datetime


class GeminiClient:
    """Client for Google Gemini API - used as fallback when Bedrock is unavailable"""

    def __init__(self):
        self.api_key = os.environ.get('GEMINI_API_KEY', '')
        self.model = os.environ.get('GEMINI_MODEL', 'gemini-2.0-flash')
        self.base_url = 'https://generativelanguage.googleapis.com/v1beta'

    def is_configured(self) -> bool:
        """Check if Gemini API key is set"""
        return bool(self.api_key)

    def invoke_model(self, prompt: str, system_prompt: Optional[str] = None,
                     max_tokens: int = 2000, temperature: float = 0.7) -> Dict:
        """
        Invokes Gemini model with given prompt.
        Returns response in same format as BedrockClient.invoke_model for compatibility.
        """
        if not self.api_key:
            return {
                'success': False,
                'error': 'GEMINI_API_KEY not configured',
                'timestamp': datetime.utcnow().isoformat()
            }

        try:
            url = f'{self.base_url}/models/{self.model}:generateContent?key={self.api_key}'

            # Build the request
            contents = []

            # Gemini uses system_instruction for system prompts
            system_instruction = None
            if system_prompt:
                system_instruction = {
                    'parts': [{'text': system_prompt}]
                }

            contents.append({
                'role': 'user',
                'parts': [{'text': prompt}]
            })

            body = {
                'contents': contents,
                'generationConfig': {
                    'maxOutputTokens': max_tokens,
                    'temperature': temperature,
                }
            }

            if system_instruction:
                body['systemInstruction'] = system_instruction

            response = requests.post(
                url,
                json=body,
                headers={'Content-Type': 'application/json'},
                timeout=30
            )

            if response.status_code != 200:
                return {
                    'success': False,
                    'error': f'Gemini API error {response.status_code}: {response.text[:200]}',
                    'timestamp': datetime.utcnow().isoformat()
                }

            result = response.json()

            # Extract text from Gemini response
            candidates = result.get('candidates', [])
            if candidates and candidates[0].get('content', {}).get('parts'):
                text = candidates[0]['content']['parts'][0].get('text', '')
            else:
                text = ''

            return {
                'success': True,
                'text': text,
                'stop_reason': candidates[0].get('finishReason', 'STOP') if candidates else 'UNKNOWN',
                'usage': result.get('usageMetadata', {}),
                'timestamp': datetime.utcnow().isoformat(),
                'provider': 'gemini'
            }

        except requests.exceptions.Timeout:
            return {
                'success': False,
                'error': 'Gemini API request timed out',
                'timestamp': datetime.utcnow().isoformat()
            }
        except Exception as e:
            return {
                'success': False,
                'error': f'Gemini error: {str(e)}',
                'timestamp': datetime.utcnow().isoformat()
            }
