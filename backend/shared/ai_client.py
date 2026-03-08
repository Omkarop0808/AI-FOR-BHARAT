"""
CodePartner - Unified AI Client
Tries AWS Bedrock first, falls back to Google Gemini if Bedrock fails.
Used by all Lambda handlers for AI model invocation.

To revert to Bedrock-only: delete this file and gemini_client.py,
remove GEMINI_API_KEY from template.yaml, restore direct bedrock calls in handlers.
"""

import json
import os
import boto3
from typing import Dict, Optional
from datetime import datetime


class AIClient:
    """Unified AI client with Bedrock primary + Gemini fallback"""

    def __init__(self):
        # Bedrock setup
        self.bedrock = boto3.client(
            'bedrock-runtime',
            region_name=os.environ.get('BEDROCK_REGION', 'us-east-1')
        )
        self.bedrock_model_id = os.environ.get(
            'BEDROCK_MODEL_ID', 'us.anthropic.claude-sonnet-4-20250514-v1:0'
        )

        # Gemini fallback (lazy import to avoid issues if not needed)
        self._gemini = None

    @property
    def gemini(self):
        if self._gemini is None:
            from shared.gemini_client import GeminiClient
            self._gemini = GeminiClient()
        return self._gemini

    def invoke_model(self, prompt: str, system_prompt: Optional[str] = None,
                     max_tokens: int = 2000, temperature: float = 0.7) -> Dict:
        """
        Invoke AI model: tries Bedrock first, falls back to Gemini.

        Returns dict with:
            success: bool
            text: str (response text)
            provider: 'bedrock' | 'gemini'
            ...other metadata
        """
        # Try Bedrock first
        bedrock_result = self._invoke_bedrock(prompt, system_prompt, max_tokens, temperature)
        if bedrock_result['success']:
            bedrock_result['provider'] = 'bedrock'
            return bedrock_result

        print(f"⚠️ Bedrock failed: {bedrock_result.get('error', 'unknown')}. Trying Gemini fallback...")

        # Try Gemini fallback
        if self.gemini.is_configured():
            gemini_result = self.gemini.invoke_model(prompt, system_prompt, max_tokens, temperature)
            if gemini_result['success']:
                print("✅ Gemini fallback succeeded")
                return gemini_result
            else:
                print(f"❌ Gemini also failed: {gemini_result.get('error', 'unknown')}")
                return gemini_result
        else:
            print("❌ Gemini not configured (GEMINI_API_KEY missing). No fallback available.")
            return bedrock_result

    def _invoke_bedrock(self, prompt: str, system_prompt: Optional[str] = None,
                        max_tokens: int = 2000, temperature: float = 0.7) -> Dict:
        """Invoke AWS Bedrock Claude model"""
        try:
            messages = [{'role': 'user', 'content': prompt}]

            body = {
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': max_tokens,
                'temperature': temperature,
                'messages': messages
            }

            if system_prompt:
                body['system'] = system_prompt

            response = self.bedrock.invoke_model(
                modelId=self.bedrock_model_id,
                body=json.dumps(body)
            )

            response_body = json.loads(response['body'].read())

            return {
                'success': True,
                'text': response_body['content'][0]['text'],
                'stop_reason': response_body.get('stop_reason'),
                'usage': response_body.get('usage', {}),
                'timestamp': datetime.utcnow().isoformat()
            }

        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'timestamp': datetime.utcnow().isoformat()
            }

    def invoke_bedrock_raw(self, request_body: dict) -> Dict:
        """
        Raw Bedrock invocation for handlers that build their own request body.
        Falls back to Gemini by extracting prompt from request body.
        """
        try:
            response = self.bedrock.invoke_model(
                modelId=self.bedrock_model_id,
                body=json.dumps(request_body)
            )
            result = json.loads(response['body'].read())
            return {
                'success': True,
                'body': result,
                'provider': 'bedrock'
            }
        except Exception as e:
            print(f"⚠️ Bedrock raw invoke failed: {e}. Trying Gemini fallback...")

            # Extract prompt from bedrock request body for Gemini
            if self.gemini.is_configured():
                messages = request_body.get('messages', [])
                prompt = ''
                for msg in messages:
                    if msg.get('role') == 'user':
                        content = msg.get('content', '')
                        if isinstance(content, str):
                            prompt = content
                        elif isinstance(content, list):
                            prompt = ' '.join(
                                p.get('text', '') for p in content if isinstance(p, dict)
                            )

                system_prompt = request_body.get('system', None)
                max_tokens = request_body.get('max_tokens', 2000)
                temperature = request_body.get('temperature', 0.7)

                gemini_result = self.gemini.invoke_model(
                    prompt, system_prompt, max_tokens, temperature
                )

                if gemini_result['success']:
                    print("✅ Gemini fallback succeeded (raw invoke)")
                    # Convert to Bedrock-compatible response format
                    return {
                        'success': True,
                        'body': {
                            'content': [{'text': gemini_result['text']}],
                            'stop_reason': 'end_turn',
                            'usage': gemini_result.get('usage', {})
                        },
                        'provider': 'gemini'
                    }
                else:
                    return {
                        'success': False,
                        'error': gemini_result.get('error', 'Gemini fallback failed'),
                        'provider': 'gemini'
                    }
            else:
                return {
                    'success': False,
                    'error': str(e),
                    'provider': 'bedrock'
                }


# Singleton instance
_ai_client = None


def get_ai_client() -> AIClient:
    """Get singleton AI client instance"""
    global _ai_client
    if _ai_client is None:
        _ai_client = AIClient()
    return _ai_client
