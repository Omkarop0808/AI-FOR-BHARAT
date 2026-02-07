# CodePartner - AI Engineering Guardian - System Design Document

## Executive Summary

CodePartner is a comprehensive AI engineering guardian designed to accelerate the growth of students and early-stage developers into strong engineers. This document outlines the technical architecture, system design, and implementation strategy for building a scalable, intelligent mentoring platform that observes coding patterns, predicts production failures, and delivers contextual learning experiences using AWS serverless services.

## System Architecture Overview

### High-Level Architecture

CodePartner follows a serverless-first architecture using AWS services to provide scalable, intelligent coding assistance:

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   VS Code       │    │   AWS Cloud      │    │   AI Services   │
│   Extension     │◄──►│   Serverless     │◄──►│   & Analytics   │
│                 │    │                  │    │                 │
│ • Code Monitor  │    │ • API Gateway    │    │ • Bedrock Claude│
│ • Signal UI     │    │ • Lambda Funcs   │    │ • Amazon Polly  │
│ • Audio Player  │    │ • DynamoDB       │    │ • Pattern AI    │
│ • Dashboard     │    │ • S3 Storage     │    │ • Risk Predictor│
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Core System Flow

```
1. Code Monitoring → 2. AI Analysis → 3. Progressive Signals → 4. Learning Insights

Developer writes code in VS Code
        ↓
Extension monitors patterns and context
        ↓
AWS Lambda processes with Bedrock AI
        ↓
Intelligent signals and guidance delivered
        ↓
Session retrospective builds better habits
```

### Key Architectural Principles

1. **Serverless-First**: All compute via AWS Lambda for automatic scaling
2. **AI-Driven**: Bedrock Claude powers intelligent analysis and explanations
3. **Real-Time**: Progressive signals surface immediately when needed
4. **Context-Aware**: Full codebase understanding for relevant guidance
5. **Adaptive**: System learns and adjusts to developer's skill level
6. **Multilingual**: Voice explanations in Hindi/English/Tamil/Telugu

### AWS Services Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    AWS SERVERLESS STACK                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  API Gateway → Lambda Functions → Bedrock AI → DynamoDB        │
│       ↓              ↓              ↓           ↓              │
│  Authentication   Signal Detect   Text Gen   User Data        │
│  Rate Limiting    Risk Predict    Voice TTS   Sessions        │
│  CORS/Routing     Context Anal    Learning    Analytics       │
│                                                                 │
│  S3 Storage ← EventBridge ← SNS ← CloudWatch                   │
│      ↓             ↓         ↓        ↓                       │
│  Audio Files   Automation  Alerts  Monitoring                 │
│  Context Cache  Triggers   Mobile   Performance               │
└─────────────────────────────────────────────────────────────────┘
```

### Core Lambda Functions

1. **Signal Detector**: Analyzes coding patterns and detects time-wasting behaviors
2. **Production Predictor**: Scans code for security, performance, and reliability risks  
3. **Context Analyzer**: Understands full codebase architecture and conventions
4. **Voice Explainer**: Generates multilingual audio explanations using Polly
5. **Session Tracker**: Monitors productivity and generates learning insights
6. **Adaptive Mentor**: Adjusts guidance complexity based on skill level growth

### Component Architecture

#### 1. Client Layer - VS Code Extension

#### Example 1: Progressive Signal Detection Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    PROGRESSIVE SIGNAL DETECTION WORKFLOW                        │
└─────────────────────────────────────────────────────────────────────────────────┘

Step 1: Code Monitoring
┌─────────────┐  file change   ┌─────────────┐  debounce    ┌─────────────┐
│ Developer   │──────────────►│ VS Code     │─────────────►│ Extension   │
│ Types Code  │               │ File System │  (30 sec)    │ Monitor     │
└─────────────┘               └─────────────┘              └─────────────┘
                                                                   │
Step 2: Context Analysis                                           │
┌─────────────┐  code context  ┌─────────────┐  time data   ┌─────▼─────┐
│ Project     │◄───────────────│ Codebase    │◄─────────────│ Time      │
│ Scanner     │                │ Analysis    │              │ Tracker   │
└─────────────┘                └─────────────┘              └───────────┘
       │                              │                            │
Step 3: AI Analysis                   │                            │
┌──────▼──────┐  HTTPS POST    ┌──────▼──────┐  session data ┌────▼────┐
│ API Gateway │◄───────────────│ Extension   │◄──────────────│ Session │
│ /analyze    │                │ API Client  │               │ Data    │
└─────────────┘                └─────────────┘               └─────────┘
       │
┌──────▼──────┐  invoke        ┌─────────────┐  AI request  ┌─────────────┐
│ Lambda      │───────────────►│ Signal      │─────────────►│ Bedrock     │
│ Function    │                │ Detector    │              │ Claude      │
└─────────────┘                └─────────────┘              └─────────────┘
                                      │                            │
Step 4: Signal Generation             │                            │
┌─────────────┐  pattern data  ┌──────▼──────┐  AI response ┌─────▼─────┐
│ DynamoDB    │◄───────────────│ Pattern     │◄─────────────│ Analysis  │
│ Storage     │                │ Analysis    │              │ Result    │
└─────────────┘                └─────────────┘              └───────────┘
                                      │
Step 5: User Notification             │
┌─────────────┐  signal data   ┌──────▼──────┐  JSON resp   ┌─────────────┐
│ VS Code     │◄───────────────│ Progressive │◄─────────────│ Lambda      │
│ Notification│                │ Signal      │              │ Response    │
└─────────────┘                └─────────────┘              └─────────────┘
       │
┌──────▼──────┐
│ Developer   │  "🔄 Time Alert: You've been debugging this for 15 minutes"
│ Sees Alert  │  [Click for Help] [Dismiss] [Remind Later]
└─────────────┘
```

#### Example 2: Production Risk Prediction Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    PRODUCTION RISK PREDICTION WORKFLOW                          │
└─────────────────────────────────────────────────────────────────────────────────┘

Step 1: Code Submission
┌─────────────┐  code save     ┌─────────────┐  risk check  ┌─────────────┐
│ Developer   │───────────────►│ VS Code     │─────────────►│ Extension   │
│ Saves File  │                │ Save Event  │              │ Risk Check  │
└─────────────┘                └─────────────┘              └─────────────┘
                                                                   │
Step 2: Security Analysis                                          │
┌─────────────┐  HTTPS POST    ┌─────────────┐  code + ctx  ┌─────▼─────┐
│ API Gateway │◄───────────────│ Extension   │◄─────────────│ Code      │
│ /predict    │                │ API Client  │              │ Context   │
└─────────────┘                └─────────────┘              └───────────┘
       │
┌──────▼──────┐  invoke        ┌─────────────┐  security    ┌─────────────┐
│ Lambda      │───────────────►│ Production  │─────────────►│ Bedrock     │
│ Function    │                │ Predictor   │  analysis    │ Claude      │
└─────────────┘                └─────────────┘              └─────────────┘
                                      │                            │
Step 3: Risk Assessment               │                            │
┌─────────────┐  risk patterns ┌──────▼──────┐  AI analysis ┌─────▼─────┐
│ Security    │◄───────────────│ Multi-Dim   │◄─────────────│ Security  │
│ Patterns DB │                │ Risk Calc   │              │ Analysis  │
└─────────────┘                └─────────────┘              └───────────┘
                                      │
Step 4: Alert Generation              │
┌─────────────┐  risk data     ┌──────▼──────┐  severity    ┌─────────────┐
│ DynamoDB    │◄───────────────│ Risk        │─────────────►│ Alert       │
│ Risk Store  │                │ Scoring     │  classification│ Generator   │
└─────────────┘                └─────────────┘              └─────────────┘
                                                                   │
Step 5: Production Alert                                           │
┌─────────────┐  alert UI      ┌─────────────┐  JSON resp   ┌─────▼─────┐
│ VS Code     │◄───────────────│ Production  │◄─────────────│ Lambda    │
│ Alert Panel │                │ Alert UI    │              │ Response  │
└─────────────┘                └─────────────┘              └───────────┘
       │
┌──────▼──────┐
│ Developer   │  "🚨 CRITICAL: SQL Injection vulnerability detected"
│ Sees Alert  │  "Line 23: User input not sanitized"
│             │  [View Fix] [Learn More] [Ignore Risk]
└─────────────┘
```

#### Example 3: Voice Explanation Flow

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        VOICE EXPLANATION WORKFLOW                               │
└─────────────────────────────────────────────────────────────────────────────────┘

Step 1: User Interaction
┌─────────────┐  click event   ┌─────────────┐  explanation ┌─────────────┐
│ Developer   │───────────────►│ Warning     │─────────────►│ Extension   │
│ Clicks Warn │                │ UI Element  │  request     │ Handler     │
└─────────────┘                └─────────────┘              └─────────────┘
                                                                   │
Step 2: Context Gathering                                          │
┌─────────────┐  user prefs    ┌─────────────┐  issue data  ┌─────▼─────┐
│ User        │◄───────────────│ Settings    │◄─────────────│ Context   │
│ Preferences │                │ Manager     │              │ Builder   │
└─────────────┘                └─────────────┘              └───────────┘
       │                              │                            │
Step 3: AI Text Generation            │                            │
┌──────▼──────┐  HTTPS POST    ┌──────▼──────┐  context     ┌────▼────┐
│ API Gateway │◄───────────────│ Extension   │◄─────────────│ Request │
│ /explain    │                │ API Client  │              │ Builder │
└─────────────┘                └─────────────┘              └─────────┘
       │
┌──────▼──────┐  invoke        ┌─────────────┐  explanation ┌─────────────┐
│ Lambda      │───────────────►│ Voice       │─────────────►│ Bedrock     │
│ Function    │                │ Explainer   │  generation  │ Claude      │
└─────────────┘                └─────────────┘              └─────────────┘
                                      │                            │
Step 4: Text-to-Speech                │                            │
┌─────────────┐  voice config  ┌──────▼──────┐  explanation ┌─────▼─────┐
│ Language    │◄───────────────│ Cultural    │◄─────────────│ Generated │
│ Voice Map   │                │ Adapter     │              │ Text      │
└─────────────┘                └─────────────┘              └───────────┘
       │                              │
┌──────▼──────┐  TTS request   ┌──────▼──────┐
│ Amazon      │◄───────────────│ Polly       │
│ Polly       │                │ Client      │
└─────────────┘                └─────────────┘
       │                              │
Step 5: Audio Storage & Delivery      │
┌──────▼──────┐  audio file    ┌──────▼──────┐  audio URL   ┌─────────────┐
│ S3 Storage  │◄───────────────│ Audio       │─────────────►│ URL         │
│ Bucket      │                │ Processor   │              │ Generator   │
└─────────────┘                └─────────────┘              └─────────────┘
                                                                   │
Step 6: Audio Playback                                             │
┌─────────────┐  audio URL     ┌─────────────┐  JSON resp   ┌─────▼─────┐
│ VS Code     │◄───────────────│ Audio       │◄─────────────│ Lambda    │
│ Audio Player│                │ Player UI   │              │ Response  │
└─────────────┘                └─────────────┘              └───────────┘
       │
┌──────▼──────┐
│ Developer   │  🔊 "Yeh promise reject ho sakta hai, isliye .catch() lagao"
│ Hears Audio │  [⏸️ Pause] [🔄 Replay] [🌐 Change Language]
└─────────────┘
```

#### 1. Client Layer - VS Code Extension

**Technology Stack:**
- TypeScript/JavaScript for extension development
- VS Code Extension API for IDE integration
- WebView API for dashboard rendering
- Node.js runtime for local processing

**Core Components:**

```typescript
// Extension Structure
src/
├── extension.ts              // Main extension entry point
├── components/
│   ├── SignalDetector.ts    // Progressive signal monitoring
│   ├── ProductionPredictor.ts // Production failure prediction
│   ├── ContextAnalyzer.ts   // Codebase understanding
│   ├── VoiceExplainer.ts    // Audio explanation player
│   ├── SessionTracker.ts    // Session monitoring and analytics
│   ├── AdaptiveMentor.ts    // Skill-level adaptive guidance
│   └── RetrospectiveUI.ts   // Session retrospective dashboard
├── services/
│   ├── GuardianAPI.ts       // AWS API communication
│   ├── CodebaseScanner.ts   // Full project analysis
│   ├── SkillAssessment.ts   // Skill level tracking
│   ├── CacheManager.ts      // Offline capability
│   └── TelemetryService.ts  // Usage analytics
└── utils/
    ├── PatternMatcher.ts    // Code pattern recognition
    ├── TimeTracker.ts       // Productivity monitoring
    └── ErrorHandler.ts      // Error management
```

**Key Features:**
- **Progressive Signal Detection**: Identifies time-wasting patterns and inefficient approaches
- **Production Failure Prediction**: Catches potential production issues before deployment
- **Contextual Codebase Understanding**: Analyzes full project context for relevant guidance
- **Adaptive Skill Assessment**: Adjusts guidance complexity based on developer growth
- **Comprehensive Session Tracking**: Monitors all aspects of coding behavior and productivity

#### 2. API Gateway Layer

**Configuration:**
```yaml
# API Gateway Configuration
Resources:
  CodeGuruAPI:
    Type: AWS::ApiGateway::RestApi
    Properties:
      Name: CodeGuru-AI-API
      EndpointConfiguration:
        Types: [REGIONAL]
      
  # Authentication
  Authorizer:
    Type: AWS::ApiGateway::Authorizer
    Properties:
      Type: COGNITO_USER_POOLS
      IdentitySource: method.request.header.Authorization
      
  # Rate Limiting
  UsagePlan:
    Type: AWS::ApiGateway::UsagePlan
    Properties:
      Throttle:
        RateLimit: 100    # requests per second
        BurstLimit: 200   # burst capacity
```

**Endpoints:**
- `POST /analyze` - Code analysis and signal detection
- `POST /predict` - Production failure prediction
- `POST /explain` - Contextual explanation generation
- `GET /context/{projectId}` - Codebase context analysis
- `GET /session/{sessionId}` - Session data and retrospective
- `POST /feedback` - User feedback and learning confirmation
- `GET /progress/{userId}` - Skill progression and adaptive settings

#### 3. Lambda Functions Layer

**Function Architecture:**

```python
# Lambda Function Structure
functions/
├── signal_detector/
│   ├── handler.py           # Progressive signal detection logic
│   ├── pattern_analyzer.py  # Time-waste pattern recognition
│   ├── efficiency_tracker.py # Productivity monitoring
│   └── intervention_engine.py # Smart intervention timing
├── production_predictor/
│   ├── handler.py           # Production failure prediction
│   ├── security_analyzer.py # Security vulnerability detection
│   ├── performance_checker.py # Performance issue prediction
│   └── reliability_assessor.py # Reliability risk analysis
├── context_analyzer/
│   ├── handler.py           # Codebase context analysis
│   ├── project_scanner.py   # Full project understanding
│   ├── pattern_extractor.py # Code pattern recognition
│   └── architecture_analyzer.py # Architectural guidance
├── adaptive_mentor/
│   ├── handler.py           # Skill-adaptive guidance
│   ├── skill_assessor.py    # Skill level evaluation
│   ├── learning_path.py     # Personalized learning recommendations
│   └── challenge_adjuster.py # Difficulty adaptation
├── session_analyzer/
│   ├── handler.py           # Session retrospective generation
│   ├── habit_tracker.py     # Coding habit analysis
│   ├── growth_calculator.py # Progress measurement
│   └── insight_generator.py # AI-powered insights
├── voice_explainer/
│   ├── handler.py           # Contextual explanation generation
│   ├── concept_teacher.py   # Deep concept explanations
│   ├── cultural_adapter.py  # Cultural context adaptation
│   └── audio_processor.py   # Audio optimization
└── shared/
    ├── bedrock_client.py    # AI service integration
    ├── database_client.py   # DynamoDB operations
    ├── s3_client.py         # File storage operations
    └── utils.py             # Common utilities
```

##### Lambda Function: Progressive Signal Detector

**Purpose**: Detects time-wasting patterns and surfaces progressive signals for intervention

```python
# Progressive Signal Detection Implementation
import json
import boto3
from typing import Dict, List, Any
from datetime import datetime, timedelta

class ProgressiveSignalDetector:
    def __init__(self):
        self.bedrock = boto3.client('bedrock-runtime')
        self.dynamodb = boto3.resource('dynamodb')
        
    def detect_time_waste_patterns(self, session_data: Dict, user_context: Dict) -> Dict:
        """
        Analyzes coding session for time-wasting patterns and inefficiencies
        """
        # Analyze coding patterns and time allocation
        patterns = self._analyze_coding_patterns(session_data)
        
        # Detect inefficient approaches
        inefficiencies = self._detect_inefficiencies(patterns, user_context)
        
        # Generate progressive signals
        signals = self._generate_progressive_signals(inefficiencies, user_context)
        
        return {
            'signals': signals,
            'patterns_detected': patterns,
            'intervention_recommended': len(signals) > 0,
            'confidence_score': self._calculate_confidence(patterns)
        }
    
    def _analyze_coding_patterns(self, session_data: Dict) -> Dict:
        """
        Analyzes patterns in coding behavior to identify inefficiencies
        """
        return {
            'repetitive_attempts': self._count_repetitive_attempts(session_data),
            'debugging_time': self._calculate_debugging_time(session_data),
            'context_switches': self._count_context_switches(session_data),
            'stuck_indicators': self._identify_stuck_patterns(session_data)
        }
    
    def _generate_progressive_signals(self, inefficiencies: List[Dict], context: Dict) -> List[Dict]:
        """
        Generates contextual progressive signals based on detected inefficiencies
        """
        signals = []
        
        for inefficiency in inefficiencies:
            if inefficiency['severity'] >= 0.7:  # High confidence threshold
                signal = {
                    'type': 'time_waste_alert',
                    'message': self._generate_signal_message(inefficiency, context),
                    'suggested_action': inefficiency['suggested_intervention'],
                    'confidence': inefficiency['confidence'],
                    'context': inefficiency['context']
                }
                signals.append(signal)
        
        return signals
    
    def _generate_signal_message(self, inefficiency: Dict, context: Dict) -> str:
        """
        Uses AI to generate contextual signal messages
        """
        prompt = f"""
        Generate a helpful, non-intrusive message for a developer who is experiencing this inefficiency:
        
        Issue: {inefficiency['type']}
        Context: {inefficiency['context']}
        Time Impact: {inefficiency['time_wasted']} minutes
        Developer Level: {context.get('skill_level', 'intermediate')}
        
        Create a message that:
        - Is encouraging and supportive
        - Explains what's happening
        - Suggests a specific next step
        - Keeps it under 50 words
        """
        
        response = self.bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 200,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )
        
        return self._extract_message_text(response)
```

##### Lambda Function: Production Failure Predictor

**Purpose**: Predicts potential production failures and provides prevention guidance

```python
# Production Failure Prediction Implementation
class ProductionFailurePredictor:
    def __init__(self):
        self.bedrock = boto3.client('bedrock-runtime')
        self.security_patterns = self._load_security_patterns()
        self.performance_patterns = self._load_performance_patterns()
        
    def predict_production_risks(self, code: str, context: Dict) -> Dict:
        """
        Analyzes code for potential production failure risks
        """
        # Multi-dimensional risk analysis
        security_risks = self._analyze_security_risks(code, context)
        performance_risks = self._analyze_performance_risks(code, context)
        reliability_risks = self._analyze_reliability_risks(code, context)
        
        # Combine and prioritize risks
        all_risks = security_risks + performance_risks + reliability_risks
        prioritized_risks = self._prioritize_risks(all_risks, context)
        
        return {
            'risks_detected': prioritized_risks,
            'overall_risk_score': self._calculate_overall_risk(prioritized_risks),
            'critical_issues': [r for r in prioritized_risks if r['severity'] == 'critical'],
            'prevention_guidance': self._generate_prevention_guidance(prioritized_risks)
        }
    
    def _analyze_security_risks(self, code: str, context: Dict) -> List[Dict]:
        """
        Analyzes code for security vulnerabilities using AI and pattern matching
        """
        prompt = f"""
        Analyze this code for security vulnerabilities that could cause production failures:
        
        Code:
        ```{context.get('language', 'javascript')}
        {code}
        ```
        
        Context: {context.get('description', 'Web application code')}
        
        Look for:
        - SQL injection vulnerabilities
        - XSS vulnerabilities
        - Authentication/authorization issues
        - Data exposure risks
        - Input validation problems
        
        Return JSON array of risks with severity, description, and fix suggestions.
        """
        
        response = self.bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 1500,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )
        
        return self._parse_security_risks(response)
    
    def _generate_prevention_guidance(self, risks: List[Dict]) -> Dict:
        """
        Generates specific guidance for preventing identified risks
        """
        guidance = {
            'immediate_actions': [],
            'best_practices': [],
            'learning_resources': [],
            'code_examples': []
        }
        
        for risk in risks:
            if risk['severity'] in ['critical', 'high']:
                guidance['immediate_actions'].append({
                    'action': risk['fix_suggestion'],
                    'reason': risk['why_dangerous'],
                    'code_example': risk.get('fix_example', '')
                })
        
        return guidance
```

#### 4. Data Layer - DynamoDB Schema Design

**Table Structure:**

```python
# DynamoDB Table Schemas

# Users Table
Users = {
    'TableName': 'CodePartner-Users',
    'KeySchema': [
        {'AttributeName': 'user_id', 'KeyType': 'HASH'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'user_id', 'AttributeType': 'S'},
        {'AttributeName': 'email', 'AttributeType': 'S'},
        {'AttributeName': 'created_at', 'AttributeType': 'S'}
    ],
    'GlobalSecondaryIndexes': [
        {
            'IndexName': 'email-index',
            'KeySchema': [{'AttributeName': 'email', 'KeyType': 'HASH'}]
        }
    ]
}

# Sessions Table
Sessions = {
    'TableName': 'CodePartner-Sessions',
    'KeySchema': [
        {'AttributeName': 'user_id', 'KeyType': 'HASH'},
        {'AttributeName': 'session_id', 'KeyType': 'RANGE'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'user_id', 'AttributeType': 'S'},
        {'AttributeName': 'session_id', 'AttributeType': 'S'},
        {'AttributeName': 'start_time', 'AttributeType': 'S'}
    ],
    'GlobalSecondaryIndexes': [
        {
            'IndexName': 'start-time-index',
            'KeySchema': [
                {'AttributeName': 'user_id', 'KeyType': 'HASH'},
                {'AttributeName': 'start_time', 'KeyType': 'RANGE'}
            ]
        }
    ]
}

# Progressive Signals Table
ProgressiveSignals = {
    'TableName': 'CodePartner-Signals',
    'KeySchema': [
        {'AttributeName': 'session_id', 'KeyType': 'HASH'},
        {'AttributeName': 'signal_id', 'KeyType': 'RANGE'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'session_id', 'AttributeType': 'S'},
        {'AttributeName': 'signal_id', 'AttributeType': 'S'},
        {'AttributeName': 'timestamp', 'AttributeType': 'S'}
    ]
}

# Production Risk Analysis Table
ProductionRisks = {
    'TableName': 'CodePartner-ProductionRisks',
    'KeySchema': [
        {'AttributeName': 'user_id', 'KeyType': 'HASH'},
        {'AttributeName': 'risk_id', 'KeyType': 'RANGE'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'user_id', 'AttributeType': 'S'},
        {'AttributeName': 'risk_id', 'AttributeType': 'S'},
        {'AttributeName': 'severity', 'AttributeType': 'S'}
    ]
}

# Skill Assessment Table
SkillAssessments = {
    'TableName': 'CodePartner-Skills',
    'KeySchema': [
        {'AttributeName': 'user_id', 'KeyType': 'HASH'},
        {'AttributeName': 'skill_area', 'KeyType': 'RANGE'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'user_id', 'AttributeType': 'S'},
        {'AttributeName': 'skill_area', 'AttributeType': 'S'}
    ]
}

# Codebase Context Table
CodebaseContext = {
    'TableName': 'CodePartner-Context',
    'KeySchema': [
        {'AttributeName': 'project_id', 'KeyType': 'HASH'},
        {'AttributeName': 'context_type', 'KeyType': 'RANGE'}
    ],
    'AttributeDefinitions': [
        {'AttributeName': 'project_id', 'AttributeType': 'S'},
        {'AttributeName': 'context_type', 'AttributeType': 'S'}
    ]
}
```

**Data Access Patterns:**

```python
# Common Data Operations
class DatabaseOperations:
    def __init__(self):
        self.dynamodb = boto3.resource('dynamodb')
        
    def create_session(self, user_id: str, session_data: Dict) -> str:
        """Creates new coding session with enhanced tracking"""
        table = self.dynamodb.Table('CodePartner-Sessions')
        session_id = str(uuid.uuid4())
        
        table.put_item(
            Item={
                'user_id': user_id,
                'session_id': session_id,
                'start_time': datetime.utcnow().isoformat(),
                'language_preference': session_data.get('language', 'english'),
                'skill_level': session_data.get('skill_level', 'beginner'),
                'project_context': session_data.get('project_context', {}),
                'session_goals': session_data.get('goals', []),
                'session_data': session_data
            }
        )
        return session_id
    
    def store_progressive_signal(self, session_id: str, signal: Dict):
        """Stores progressive signal data for analysis"""
        table = self.dynamodb.Table('CodePartner-Signals')
        
        table.put_item(
            Item={
                'session_id': session_id,
                'signal_id': str(uuid.uuid4()),
                'timestamp': datetime.utcnow().isoformat(),
                'signal_type': signal['type'],
                'message': signal['message'],
                'confidence': signal['confidence'],
                'user_response': signal.get('user_response', 'pending'),
                'effectiveness': signal.get('effectiveness', None)
            }
        )
    
    def store_production_risk(self, user_id: str, risk_analysis: Dict):
        """Stores production risk analysis results"""
        table = self.dynamodb.Table('CodePartner-ProductionRisks')
        
        for risk in risk_analysis['risks_detected']:
            table.put_item(
                Item={
                    'user_id': user_id,
                    'risk_id': str(uuid.uuid4()),
                    'timestamp': datetime.utcnow().isoformat(),
                    'risk_type': risk['type'],
                    'severity': risk['severity'],
                    'description': risk['description'],
                    'fix_suggestion': risk['fix_suggestion'],
                    'code_context': risk['code_context'],
                    'resolved': False
                }
            )
    
    def update_skill_assessment(self, user_id: str, skill_updates: Dict):
        """Updates user skill assessments with adaptive tracking"""
        table = self.dynamodb.Table('CodePartner-Skills')
        
        for skill_area, assessment_data in skill_updates.items():
            table.update_item(
                Key={
                    'user_id': user_id,
                    'skill_area': skill_area
                },
                UpdateExpression='SET skill_level = :level, confidence = :conf, last_updated = :timestamp, assessment_data = :data, growth_trend = :trend',
                ExpressionAttributeValues={
                    ':level': assessment_data['level'],
                    ':conf': assessment_data['confidence'],
                    ':timestamp': datetime.utcnow().isoformat(),
                    ':data': assessment_data,
                    ':trend': assessment_data.get('growth_trend', 'stable')
                }
            )
    
    def store_codebase_context(self, project_id: str, context_analysis: Dict):
        """Stores comprehensive codebase context analysis"""
        table = self.dynamodb.Table('CodePartner-Context')
        
        context_types = ['architecture', 'patterns', 'conventions', 'dependencies']
        
        for context_type in context_types:
            if context_type in context_analysis:
                table.put_item(
                    Item={
                        'project_id': project_id,
                        'context_type': context_type,
                        'last_updated': datetime.utcnow().isoformat(),
                        'context_data': context_analysis[context_type],
                        'confidence_score': context_analysis.get('confidence', 0.8)
                    }
                )
```

#### 5. AI & Analytics Layer

**Bedrock Claude Integration:**

```python
# AI Service Integration
class AIAnalysisEngine:
    def __init__(self):
        self.bedrock = boto3.client('bedrock-runtime')
        
    def analyze_code_quality(self, code: str, context: Dict) -> Dict:
        """
        Comprehensive code analysis using Claude
        """
        system_prompt = """
        You are an expert coding mentor for Indian students. Analyze code for:
        1. Bugs and logical errors
        2. Security vulnerabilities
        3. Performance issues
        4. Best practice violations
        5. Learning opportunities
        
        Provide constructive, educational feedback that helps students learn.
        """
        
        user_prompt = f"""
        Analyze this code written by a {context['skill_level']} student:
        
        Language: {context['language']}
        Code:
        ```
        {code}
        ```
        
        Context: {context.get('description', 'No additional context')}
        """
        
        response = self.bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 2000,
                'system': system_prompt,
                'messages': [{'role': 'user', 'content': user_prompt}]
            })
        )
        
        return self._parse_analysis_response(response)
    
    def generate_learning_insights(self, session_data: List[Dict]) -> Dict:
        """
        Generates personalized learning insights from session data
        """
        prompt = f"""
        Analyze this coding session data and provide learning insights:
        
        Session Data: {json.dumps(session_data, indent=2)}
        
        Generate insights about:
        1. Key concepts learned
        2. Areas needing improvement
        3. Progress made
        4. Recommended next steps
        5. Time efficiency analysis
        
        Format as JSON with actionable recommendations.
        """
        
        response = self.bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps({
                'anthropic_version': 'bedrock-2023-05-31',
                'max_tokens': 1500,
                'messages': [{'role': 'user', 'content': prompt}]
            })
        )
        
        return self._parse_insights_response(response)
```

**Pattern Detection Engine:**

```python
# Pattern Detection and Machine Learning
class PatternDetectionEngine:
    def __init__(self):
        self.dynamodb = boto3.resource('dynamodb')
        
    def detect_recurring_patterns(self, user_id: str, time_window_days: int = 7) -> List[Dict]:
        """
        Detects recurring mistake patterns using ML analysis
        """
        # Fetch recent analysis data
        recent_analyses = self._fetch_recent_analyses(user_id, time_window_days)
        
        # Group by issue type and analyze frequency
        pattern_analysis = self._analyze_issue_patterns(recent_analyses)
        
        # Identify significant patterns (3+ occurrences)
        significant_patterns = [
            pattern for pattern in pattern_analysis 
            if pattern['frequency'] >= 3 and pattern['impact_score'] > 0.6
        ]
        
        return significant_patterns
    
    def _analyze_issue_patterns(self, analyses: List[Dict]) -> List[Dict]:
        """
        Analyzes patterns in coding issues using statistical methods
        """
        issue_groups = {}
        
        for analysis in analyses:
            for issue in analysis.get('issues', []):
                issue_type = f"{issue['type']}_{issue['concept']}"
                
                if issue_type not in issue_groups:
                    issue_groups[issue_type] = {
                        'type': issue['type'],
                        'concept': issue['concept'],
                        'occurrences': [],
                        'total_time_impact': 0
                    }
                
                issue_groups[issue_type]['occurrences'].append({
                    'timestamp': analysis['timestamp'],
                    'severity': issue['severity'],
                    'time_to_fix': analysis.get('time_to_fix', 0)
                })
                
                issue_groups[issue_type]['total_time_impact'] += analysis.get('time_to_fix', 0)
        
        # Calculate pattern significance
        patterns = []
        for issue_type, data in issue_groups.items():
            frequency = len(data['occurrences'])
            avg_time_impact = data['total_time_impact'] / frequency if frequency > 0 else 0
            
            # Calculate impact score (frequency * time impact * recency)
            impact_score = self._calculate_impact_score(data['occurrences'], avg_time_impact)
            
            patterns.append({
                'issue_type': issue_type,
                'concept': data['concept'],
                'frequency': frequency,
                'avg_time_impact': avg_time_impact,
                'impact_score': impact_score,
                'recent_occurrences': data['occurrences'][-3:],  # Last 3 occurrences
                'trend': self._calculate_trend(data['occurrences'])
            })
        
        return sorted(patterns, key=lambda x: x['impact_score'], reverse=True)
```

#### 6. Event-Driven Architecture

**EventBridge Configuration:**

```yaml
# EventBridge Rules for Pattern Detection
Resources:
  PatternDetectionRule:
    Type: AWS::Events::Rule
    Properties:
      Description: "Triggers pattern analysis every hour"
      ScheduleExpression: "rate(1 hour)"
      State: ENABLED
      Targets:
        - Arn: !GetAtt PatternDetectorFunction.Arn
          Id: "PatternDetectorTarget"
          
  SessionEndRule:
    Type: AWS::Events::Rule
    Properties:
      Description: "Triggers when coding session ends"
      EventPattern:
        source: ["codeguru.sessions"]
        detail-type: ["Session Ended"]
      State: ENABLED
      Targets:
        - Arn: !GetAtt SessionAnalyticsFunction.Arn
          Id: "SessionAnalyticsTarget"
```

**Event Processing:**

```python
# Event-driven processing
class EventProcessor:
    def __init__(self):
        self.eventbridge = boto3.client('events')
        self.sns = boto3.client('sns')
        
    def publish_session_end_event(self, session_data: Dict):
        """
        Publishes session end event for analytics processing
        """
        self.eventbridge.put_events(
            Entries=[
                {
                    'Source': 'codeguru.sessions',
                    'DetailType': 'Session Ended',
                    'Detail': json.dumps(session_data),
                    'Time': datetime.utcnow()
                }
            ]
        )
    
    def send_pattern_alert(self, user_id: str, pattern_data: Dict):
        """
        Sends pattern detection alert via SNS
        """
        message = {
            'user_id': user_id,
            'pattern_type': pattern_data['concept'],
            'frequency': pattern_data['frequency'],
            'impact': pattern_data['avg_time_impact'],
            'suggestions': pattern_data.get('learning_resources', [])
        }
        
        self.sns.publish(
            TopicArn=f"arn:aws:sns:region:account:codeguru-pattern-alerts",
            Message=json.dumps(message),
            Subject=f"CodeGuru: Recurring Pattern Detected - {pattern_data['concept']}"
        )
```

## Security Architecture

### Authentication & Authorization

```python
# AWS Cognito Integration
class AuthenticationManager:
    def __init__(self):
        self.cognito = boto3.client('cognito-idp')
        
    def authenticate_user(self, token: str) -> Dict:
        """
        Validates JWT token and extracts user information
        """
        try:
            # Verify JWT token with Cognito
            response = self.cognito.get_user(AccessToken=token)
            
            user_info = {
                'user_id': response['Username'],
                'email': next(attr['Value'] for attr in response['UserAttributes'] if attr['Name'] == 'email'),
                'preferences': self._get_user_preferences(response['Username'])
            }
            
            return user_info
            
        except Exception as e:
            raise AuthenticationError(f"Invalid token: {str(e)}")
    
    def authorize_request(self, user_id: str, resource: str, action: str) -> bool:
        """
        Implements role-based access control
        """
        user_permissions = self._get_user_permissions(user_id)
        required_permission = f"{resource}:{action}"
        
        return required_permission in user_permissions
```

### Data Encryption

```python
# Encryption utilities
class EncryptionManager:
    def __init__(self):
        self.kms = boto3.client('kms')
        self.key_id = os.environ['KMS_KEY_ID']
        
    def encrypt_sensitive_data(self, data: str) -> str:
        """
        Encrypts sensitive data using AWS KMS
        """
        response = self.kms.encrypt(
            KeyId=self.key_id,
            Plaintext=data.encode('utf-8')
        )
        
        return base64.b64encode(response['CiphertextBlob']).decode('utf-8')
    
    def decrypt_sensitive_data(self, encrypted_data: str) -> str:
        """
        Decrypts sensitive data using AWS KMS
        """
        ciphertext_blob = base64.b64decode(encrypted_data.encode('utf-8'))
        
        response = self.kms.decrypt(CiphertextBlob=ciphertext_blob)
        
        return response['Plaintext'].decode('utf-8')
```

## Performance Optimization

### Caching Strategy

```python
# Multi-layer caching implementation
class CacheManager:
    def __init__(self):
        self.redis_client = redis.Redis(host=os.environ['REDIS_ENDPOINT'])
        self.local_cache = {}
        
    def get_analysis_result(self, code_hash: str) -> Optional[Dict]:
        """
        Retrieves cached analysis result with fallback layers
        """
        # Layer 1: Local memory cache
        if code_hash in self.local_cache:
            return self.local_cache[code_hash]
        
        # Layer 2: Redis cache
        cached_result = self.redis_client.get(f"analysis:{code_hash}")
        if cached_result:
            result = json.loads(cached_result)
            self.local_cache[code_hash] = result  # Populate local cache
            return result
        
        return None
    
    def cache_analysis_result(self, code_hash: str, result: Dict, ttl: int = 3600):
        """
        Stores analysis result in multiple cache layers
        """
        # Store in local cache
        self.local_cache[code_hash] = result
        
        # Store in Redis with TTL
        self.redis_client.setex(
            f"analysis:{code_hash}",
            ttl,
            json.dumps(result)
        )
```

### Database Optimization

```python
# DynamoDB optimization strategies
class DatabaseOptimizer:
    def __init__(self):
        self.dynamodb = boto3.resource('dynamodb')
        
    def batch_write_analysis_results(self, results: List[Dict]):
        """
        Optimized batch writing for high-throughput scenarios
        """
        table = self.dynamodb.Table('CodeGuru-Analysis')
        
        with table.batch_writer() as batch:
            for result in results:
                batch.put_item(Item=result)
    
    def query_user_progress_efficiently(self, user_id: str) -> Dict:
        """
        Optimized query using GSI and projection
        """
        table = self.dynamodb.Table('CodeGuru-Progress')
        
        response = table.query(
            KeyConditionExpression=Key('user_id').eq(user_id),
            ProjectionExpression='skill_area, skill_level, last_updated, progress_data'
        )
        
        return {item['skill_area']: item for item in response['Items']}
```

## Monitoring & Observability

### CloudWatch Integration

```python
# Comprehensive monitoring setup
class MonitoringManager:
    def __init__(self):
        self.cloudwatch = boto3.client('cloudwatch')
        
    def log_performance_metrics(self, function_name: str, duration: float, memory_used: int):
        """
        Logs custom performance metrics to CloudWatch
        """
        self.cloudwatch.put_metric_data(
            Namespace='CodeGuru/Performance',
            MetricData=[
                {
                    'MetricName': 'FunctionDuration',
                    'Dimensions': [
                        {'Name': 'FunctionName', 'Value': function_name}
                    ],
                    'Value': duration,
                    'Unit': 'Milliseconds'
                },
                {
                    'MetricName': 'MemoryUtilization',
                    'Dimensions': [
                        {'Name': 'FunctionName', 'Value': function_name}
                    ],
                    'Value': memory_used,
                    'Unit': 'Megabytes'
                }
            ]
        )
    
    def log_user_engagement_metrics(self, user_id: str, session_duration: int, features_used: List[str]):
        """
        Tracks user engagement and feature usage
        """
        self.cloudwatch.put_metric_data(
            Namespace='CodeGuru/Engagement',
            MetricData=[
                {
                    'MetricName': 'SessionDuration',
                    'Value': session_duration,
                    'Unit': 'Seconds'
                },
                {
                    'MetricName': 'FeaturesUsed',
                    'Value': len(features_used),
                    'Unit': 'Count'
                }
            ]
        )
```

## Deployment Architecture

### Infrastructure as Code (CloudFormation)

```yaml
# CloudFormation template for complete infrastructure
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: 'CodeGuru AI - Complete Infrastructure'

Parameters:
  Environment:
    Type: String
    Default: dev
    AllowedValues: [dev, staging, prod]
  
Resources:
  # API Gateway
  CodeGuruAPI:
    Type: AWS::Serverless::Api
    Properties:
      StageName: !Ref Environment
      Auth:
        DefaultAuthorizer: CognitoAuthorizer
        Authorizers:
          CognitoAuthorizer:
            UserPoolArn: !GetAtt UserPool.Arn
      Cors:
        AllowMethods: "'GET,POST,PUT,DELETE,OPTIONS'"
        AllowHeaders: "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'"
        AllowOrigin: "'*'"
        
  # Lambda Functions
  CodeAnalyzerFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/code_analyzer/
      Handler: handler.lambda_handler
      Runtime: python3.9
      Timeout: 30
      MemorySize: 1024
      Environment:
        Variables:
          BEDROCK_MODEL_ID: anthropic.claude-3-sonnet-20240229-v1:0
          DYNAMODB_TABLE: !Ref AnalysisTable
      Events:
        AnalyzeCode:
          Type: Api
          Properties:
            RestApiId: !Ref CodeGuruAPI
            Path: /analyze
            Method: post
            
  VoiceGeneratorFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: functions/voice_generator/
      Handler: handler.lambda_handler
      Runtime: python3.9
      Timeout: 60
      MemorySize: 512
      Environment:
        Variables:
          S3_BUCKET: !Ref AudioBucket
          POLLY_REGION: !Ref AWS::Region
      Events:
        GenerateVoice:
          Type: Api
          Properties:
            RestApiId: !Ref CodeGuruAPI
            Path: /explain
            Method: post
            
  # DynamoDB Tables
  UsersTable:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: !Sub 'CodeGuru-Users-${Environment}'
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: user_id
          AttributeType: S
        - AttributeName: email
          AttributeType: S
      KeySchema:
        - AttributeName: user_id
          KeyType: HASH
      GlobalSecondaryIndexes:
        - IndexName: email-index
          KeySchema:
            - AttributeName: email
              KeyType: HASH
          Projection:
            ProjectionType: ALL
            
  # S3 Bucket for Audio Files
  AudioBucket:
    Type: AWS::S3::Bucket
    Properties:
      BucketName: !Sub 'codeguru-audio-${Environment}-${AWS::AccountId}'
      PublicAccessBlockConfiguration:
        BlockPublicAcls: true
        BlockPublicPolicy: true
        IgnorePublicAcls: true
        RestrictPublicBuckets: true
      VersioningConfiguration:
        Status: Enabled
        
  # Cognito User Pool
  UserPool:
    Type: AWS::Cognito::UserPool
    Properties:
      UserPoolName: !Sub 'CodeGuru-Users-${Environment}'
      AutoVerifiedAttributes:
        - email
      Policies:
        PasswordPolicy:
          MinimumLength: 8
          RequireUppercase: true
          RequireLowercase: true
          RequireNumbers: true
          RequireSymbols: false
```

## Testing Strategy

### Unit Testing Framework

```python
# Comprehensive testing approach
import pytest
import boto3
from moto import mock_dynamodb, mock_s3, mock_bedrock
from functions.code_analyzer.handler import CodeAnalyzer

class TestCodeAnalyzer:
    @mock_dynamodb
    @mock_bedrock
    def test_analyze_javascript_code(self):
        """
        Test JavaScript code analysis functionality
        """
        # Setup
        analyzer = CodeAnalyzer()
        
        test_code = """
        function calculateTotal(items) {
            let total = 0;
            for (let i = 0; i < items.length; i++) {
                total += items[i].price;
            }
            return total;
        }
        """
        
        context = {
            'language': 'javascript',
            'skill_level': 'beginner',
            'user_id': 'test-user-123'
        }
        
        # Execute
        result = analyzer.analyze_code(test_code, 'javascript', context)
        
        # Assert
        assert 'issues' in result
        assert 'overall_quality' in result
        assert 'learning_opportunities' in result
        assert isinstance(result['issues'], list)
        
    @mock_dynamodb
    def test_store_analysis_result(self):
        """
        Test analysis result storage in DynamoDB
        """
        # Setup mock DynamoDB table
        dynamodb = boto3.resource('dynamodb', region_name='us-east-1')
        table = dynamodb.create_table(
            TableName='CodeGuru-Analysis-test',
            KeySchema=[
                {'AttributeName': 'session_id', 'KeyType': 'HASH'},
                {'AttributeName': 'analysis_id', 'KeyType': 'RANGE'}
            ],
            AttributeDefinitions=[
                {'AttributeName': 'session_id', 'AttributeType': 'S'},
                {'AttributeName': 'analysis_id', 'AttributeType': 'S'}
            ],
            BillingMode='PAY_PER_REQUEST'
        )
        
        analyzer = CodeAnalyzer()
        
        # Test data
        analysis_result = {
            'session_id': 'test-session-123',
            'code': 'console.log("Hello World");',
            'issues': [],
            'language': 'javascript',
            'processing_time': 1.5
        }
        
        # Execute
        analyzer._store_analysis_result(analysis_result, {'user_id': 'test-user'})
        
        # Verify storage
        response = table.scan()
        assert len(response['Items']) == 1
        assert response['Items'][0]['session_id'] == 'test-session-123'
```

### Integration Testing

```python
# Integration tests for end-to-end workflows
class TestIntegrationWorkflows:
    def test_complete_analysis_workflow(self):
        """
        Test complete workflow from code submission to result delivery
        """
        # This would test the entire pipeline:
        # 1. VS Code extension sends code
        # 2. API Gateway receives request
        # 3. Lambda processes with Bedrock
        # 4. Results stored in DynamoDB
        # 5. Response returned to extension
        pass
        
    def test_voice_explanation_workflow(self):
        """
        Test voice explanation generation and delivery
        """
        # This would test:
        # 1. User clicks on warning
        # 2. Explanation text generated
        # 3. Polly converts to audio
        # 4. Audio stored in S3
        # 5. URL returned for playback
        pass
```

## Scalability Considerations

### Auto-scaling Configuration

```python
# Lambda concurrency and scaling settings
class ScalingManager:
    def __init__(self):
        self.lambda_client = boto3.client('lambda')
        
    def configure_function_scaling(self, function_name: str, reserved_concurrency: int):
        """
        Configures Lambda function scaling parameters
        """
        self.lambda_client.put_reserved_concurrency_configuration(
            FunctionName=function_name,
            ReservedConcurrencyLimit=reserved_concurrency
        )
        
        # Configure provisioned concurrency for consistent performance
        self.lambda_client.put_provisioned_concurrency_config(
            FunctionName=function_name,
            Qualifier='$LATEST',
            ProvisionedConcurrencyConfig={
                'ProvisionedConcurrencyLimit': reserved_concurrency // 2
            }
        )
```

### Cost Optimization

```python
# Cost optimization strategies
class CostOptimizer:
    def __init__(self):
        self.cloudwatch = boto3.client('cloudwatch')
        
    def optimize_lambda_memory(self, function_name: str):
        """
        Analyzes Lambda function performance to optimize memory allocation
        """
        # Get CloudWatch metrics for memory utilization
        metrics = self.cloudwatch.get_metric_statistics(
            Namespace='AWS/Lambda',
            MetricName='MemoryUtilization',
            Dimensions=[
                {'Name': 'FunctionName', 'Value': function_name}
            ],
            StartTime=datetime.utcnow() - timedelta(days=7),
            EndTime=datetime.utcnow(),
            Period=3600,
            Statistics=['Average', 'Maximum']
        )
        
        # Analyze and recommend optimal memory configuration
        avg_utilization = sum(point['Average'] for point in metrics['Datapoints']) / len(metrics['Datapoints'])
        
        if avg_utilization < 50:
            return {'recommendation': 'decrease_memory', 'current_avg': avg_utilization}
        elif avg_utilization > 80:
            return {'recommendation': 'increase_memory', 'current_avg': avg_utilization}
        else:
            return {'recommendation': 'optimal', 'current_avg': avg_utilization}
```

## Conclusion

This comprehensive design document outlines a robust, scalable, and intelligent AI engineering guardian specifically designed to accelerate the growth of students and early-stage developers into strong engineers. The architecture leverages AWS serverless services to ensure cost-effectiveness, automatic scaling, and minimal operational overhead while providing advanced AI-powered features for progressive signal detection, production failure prediction, contextual learning, and adaptive mentorship.

Key architectural strengths:
- **Progressive Signal Detection** for identifying time-wasting patterns and inefficiencies
- **Production Failure Prediction** to catch issues before deployment
- **Contextual Codebase Understanding** for relevant, project-aware guidance
- **Adaptive Skill Assessment** that grows with the developer
- **Comprehensive Session Analytics** for habit building and retrospective insights
- **Multilingual Voice Explanations** with cultural context awareness
- **Event-driven Architecture** for efficient real-time processing
- **Security-first Design** with encryption and proper access controls

The system is designed to understand the unique challenges faced by students and early-stage developers while providing the scaffolding needed to build production-ready engineering skills and better coding habits over time.