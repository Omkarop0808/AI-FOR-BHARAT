"""
CodePartner - AI Engineering Guardian
AWS Bedrock Client for Claude 3 Sonnet Integration
"""

import json
import boto3
import os
from typing import Dict, List, Optional
from datetime import datetime


class BedrockClient:
    """Client for AWS Bedrock Claude 3 Sonnet model"""
    
    def __init__(self):
        self.client = boto3.client('bedrock-runtime', region_name=os.environ.get('BEDROCK_REGION', 'ap-south-1'))
        self.model_id = os.environ.get('BEDROCK_MODEL_ID', 'arn:aws:bedrock:ap-south-1:825979908576:inference-profile/apac.anthropic.claude-3-sonnet-20240229-v1:0')
    
    def invoke_model(self, prompt: str, system_prompt: Optional[str] = None, max_tokens: int = 2000) -> Dict:
        """
        Invokes Claude 3 Sonnet model with given prompt
        
        Args:
            prompt: User prompt/question
            system_prompt: Optional system instructions
            max_tokens: Maximum tokens in response
            
        Returns:
            Dict with response text and metadata
        """
        try:
            messages = [{'role': 'user', 'content': prompt}]
            
            body = {
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': max_tokens,
                'messages': messages
            }
            
            if system_prompt:
                body['system'] = system_prompt
            
            response = self.client.invoke_model(
                modelId=self.model_id,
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
    
    def analyze_code(self, code: str, language: str, context: Dict) -> Dict:
        """
        Analyzes code for issues, patterns, and learning opportunities
        
        Args:
            code: Source code to analyze
            language: Programming language
            context: Additional context (skill_level, description, etc.)
            
        Returns:
            Dict with analysis results
        """
        system_prompt = """
        You are an expert coding mentor for Indian students and junior developers.
        Analyze code for:
        1. Bugs and logical errors
        2. Security vulnerabilities
        3. Performance issues
        4. Best practice violations
        5. Learning opportunities
        
        Provide constructive, educational feedback that helps students learn.
        Be encouraging and supportive while being technically accurate.
        """
        
        user_prompt = f"""
        Analyze this code written by a {context.get('skill_level', 'beginner')} developer:
        
        Language: {language}
        Code:
        ```{language}
        {code}
        ```
        
        Context: {context.get('description', 'No additional context provided')}
        
        Provide analysis in JSON format with:
        {{
            "issues": [
                {{
                    "type": "bug|security|performance|style",
                    "severity": "critical|high|medium|low",
                    "line": line_number,
                    "description": "clear explanation",
                    "suggestion": "how to fix",
                    "learning_point": "concept to learn"
                }}
            ],
            "overall_quality": "score 0-100",
            "strengths": ["positive aspects"],
            "learning_opportunities": ["concepts to study"]
        }}
        """
        
        response = self.invoke_model(user_prompt, system_prompt, max_tokens=2000)
        
        if response['success']:
            try:
                # Parse JSON from response
                analysis = json.loads(response['text'])
                return {
                    'success': True,
                    'analysis': analysis,
                    'raw_response': response['text']
                }
            except json.JSONDecodeError:
                # If JSON parsing fails, return raw text
                return {
                    'success': True,
                    'analysis': {'raw_text': response['text']},
                    'raw_response': response['text']
                }
        else:
            return response
    
    def generate_explanation(self, issue: Dict, context: Dict, language_preference: str = 'english') -> str:
        """
        Generates contextual explanation for a coding issue
        
        Args:
            issue: Issue details (type, description, code context)
            context: Developer context (skill_level, etc.)
            language_preference: Preferred language (hindi, english, tamil, telugu)
            
        Returns:
            Explanation text suitable for voice synthesis
        """
        language_instructions = {
            'hindi': 'Explain in Hindi (Hinglish is acceptable). Use simple, conversational language.',
            'tamil': 'Explain in Tamil. Use simple, conversational language.',
            'telugu': 'Explain in Telugu. Use simple, conversational language.',
            'english': 'Explain in English. Use simple, conversational language.'
        }
        
        system_prompt = f"""
        You are a patient coding mentor explaining concepts to a {context.get('skill_level', 'beginner')} developer.
        {language_instructions.get(language_preference, language_instructions['english'])}
        
        Keep explanations:
        - Under 100 words
        - Encouraging and supportive
        - Focused on learning, not just fixing
        - Culturally appropriate for Indian students
        """
        
        user_prompt = f"""
        Explain this coding issue:
        
        Issue Type: {issue.get('type')}
        Problem: {issue.get('description')}
        Code Context: {issue.get('code_context', 'Not provided')}
        
        Help the developer understand:
        1. What went wrong
        2. Why it's a problem
        3. How to fix it
        4. What concept to learn
        """
        
        response = self.invoke_model(user_prompt, system_prompt, max_tokens=500)
        
        if response['success']:
            return response['text']
        else:
            return f"Unable to generate explanation: {response.get('error', 'Unknown error')}"
    
    def generate_session_insights(self, session_data: List[Dict]) -> Dict:
        """
        Generates learning insights from session data
        
        Args:
            session_data: List of session events and activities
            
        Returns:
            Dict with insights and recommendations
        """
        system_prompt = """
        You are an AI mentor analyzing a coding session to provide learning insights.
        Focus on:
        - Patterns in mistakes
        - Time efficiency
        - Learning progress
        - Areas for improvement
        - Positive achievements
        
        Be encouraging and provide actionable recommendations.
        """
        
        user_prompt = f"""
        Analyze this coding session:
        
        Session Data:
        {json.dumps(session_data, indent=2)}
        
        Provide insights in JSON format:
        {{
            "key_achievements": ["accomplishments"],
            "areas_for_improvement": ["specific areas"],
            "time_efficiency_analysis": "analysis text",
            "recurring_patterns": ["patterns observed"],
            "recommended_next_steps": ["actionable steps"],
            "concepts_to_review": ["topics to study"],
            "progress_assessment": "overall progress evaluation"
        }}
        """
        
        response = self.invoke_model(user_prompt, system_prompt, max_tokens=1500)
        
        if response['success']:
            try:
                insights = json.loads(response['text'])
                return {
                    'success': True,
                    'insights': insights
                }
            except json.JSONDecodeError:
                return {
                    'success': True,
                    'insights': {'raw_text': response['text']}
                }
        else:
            return response
