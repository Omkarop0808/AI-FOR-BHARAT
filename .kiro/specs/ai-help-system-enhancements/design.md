# Design Document: AI Help System Enhancements

## Overview

This design transforms CodePartner's AI help system from basic pattern matching into a sophisticated, production-grade AI-powered assistant comparable to CodeRabbit. The system will provide intelligent risk analysis, learning-based signal detection, interactive explanations with RAG integration, and seamless mode switching for different expertise levels.

### Design Goals

1. **CodeRabbit-Level Analysis**: AI-powered production risk detection with architectural insights and context-aware scoring
2. **Intelligent Learning**: Detect real stuck patterns (repetitive edits, context switching, debugging loops) within 5 minutes instead of time-based thresholds
3. **Interactive Explanations**: Structured voice/text explanations with follow-up questions, refinement, and RAG-enhanced context
4. **Seamless Experience**: Instant mode switching (teacher/expert/simple) with visual styling and audio consistency
5. **Performance**: Sub-2-second response times with caching, parallel analysis, and incremental detection

### Key Innovations

- **Default AI Analysis**: All risks analyzed by Claude AI (not optional flag)
- **Multi-File Risk Analysis**: Detect issues spanning multiple files with impact analysis
- **Real-Time Streaming**: Display critical risks immediately while analysis continues
- **RAG Integration**: Leverage codebase patterns for project-specific examples
- **Adaptive Intervention**: Learn optimal timing per developer based on acceptance rates
- **Structured Explanations**: Clear sections (Problem, Why It Matters, Solution, Code Examples, Best Practices)

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "VS Code Extension"
        UI[UI Layer]
        FM[File Monitor]
        SD[Signal Detector]
        AP[Audio Player]
        EM[Explanation Manager]
    end
    
    subgraph "API Gateway"
        AG[API Gateway]
    end
    
    subgraph "Lambda Functions"
        PP[Production Predictor<br/>Enhanced]
        CA[Context Analyzer<br/>RAG Engine]
        VE[Voice Explainer<br/>Enhanced]
        SigD[Signal Detector<br/>Learning AI]
        SA[Session Analyzer]
    end
    
    subgraph "AI Services"
        Bedrock[AWS Bedrock<br/>Claude 3 Sonnet]
        Polly[Amazon Polly<br/>Voice Synthesis]
    end
    
    subgraph "Storage"
        DDB[(DynamoDB)]
        S3[(S3 Cache)]
    end
    
    UI --> FM
    FM --> SD
    SD --> AG
    UI --> EM
    EM --> AG
    
    AG --> PP
    AG --> CA
    AG --> VE
    AG --> SigD
    AG --> SA
    
    PP --> Bedrock
    VE --> Bedrock
    VE --> Polly
    SigD --> Bedrock
    SA --> Bedrock
    
    PP --> CA
    VE --> CA
    
    PP --> DDB
    CA --> DDB
    VE --> DDB
    SigD --> DDB
    SA --> DDB
    
    CA --> S3
    VE --> S3
    
    style PP fill:#ff9999
    style CA fill:#99ccff
    style VE fill:#99ff99
    style SigD fill:#ffcc99
    style Bedrock fill:#9999ff
```

### Component Interaction Flow

```mermaid
sequenceDiagram
    participant User
    participant Extension
    participant API
    participant ProductionPredictor
    participant ContextAnalyzer
    participant VoiceExplainer
    participant SignalDetector
    participant Bedrock
    
    User->>Extension: Edits code
    Extension->>API: Analyze code
    
    par Parallel Analysis
        API->>ProductionPredictor: Detect risks
        ProductionPredictor->>ContextAnalyzer: Get codebase patterns
        ContextAnalyzer-->>ProductionPredictor: Return patterns
        ProductionPredictor->>Bedrock: AI analysis
        Bedrock-->>ProductionPredictor: Enhanced suggestions
        ProductionPredictor-->>API: Stream risks
        
        API->>SignalDetector: Track edit patterns
        SignalDetector->>Bedrock: Analyze patterns
        Bedrock-->>SignalDetector: Stuck detection
        SignalDetector-->>API: Signal if stuck
    end
    
    API-->>Extension: Display risks + signals
    
    User->>Extension: Request explanation
    Extension->>API: Get explanation
    API->>VoiceExplainer: Generate explanation
    VoiceExplainer->>ContextAnalyzer: Get project context
    ContextAnalyzer-->>VoiceExplainer: Return context
    VoiceExplainer->>Bedrock: Generate structured explanation
    Bedrock-->>VoiceExplainer: Formatted response
    VoiceExplainer-->>API: Return explanation
    API-->>Extension: Display + play audio
    
    User->>Extension: Ask follow-up
    Extension->>API: Refine explanation
    API->>VoiceExplainer: Regenerate with context
    VoiceExplainer->>Bedrock: Refine
    Bedrock-->>VoiceExplainer: Updated response
    VoiceExplainer-->>API: Return refined
    API-->>Extension: Update display
```

## Components and Interfaces

### 1. Enhanced Production Predictor Lambda

**Purpose**: AI-powered production risk analysis with architectural insights

**Key Enhancements**:
- Remove `use_ai` flag - AI analysis is default
- Multi-file risk analysis
- Real-time risk streaming
- Context-aware severity scoring
- Architectural pattern detection

**API Interface**:

```typescript
// Request
interface ProductionAnalysisRequest {
  user_id: string;
  session_id: string;
  code: string;
  language: string;
  file_path: string;
  context: {
    project_type?: 'web_app' | 'api' | 'library' | 'cli';
    framework?: string;
    related_files?: Array<{
      path: string;
      content: string;
    }>;
  };
  streaming?: boolean; // Enable real-time streaming
}

// Response (streaming)
interface ProductionAnalysisResponse {
  success: boolean;
  risks: Risk[];
  production_readiness_score: number;
  score_breakdown: {
    security: number;
    performance: number;
    reliability: number;
  };
  architectural_insights?: ArchitecturalInsight[];
  multi_file_risks?: MultiFileRisk[];
  timestamp: string;
}

interface Risk {
  risk_id: string;
  type: 'security_vulnerability' | 'performance_issue' | 'reliability_risk';
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  line?: number;
  file_path: string;
  language: string;
  why_dangerous: string;
  fixSuggestion: string;
  codeExample: string;
  bestPractice: string;
  learnMore: string;
  detected_at: string;
  ai_enhanced: boolean; // Always true now
  confidence_score?: number; // 0-100
}

interface ArchitecturalInsight {
  type: 'tight_coupling' | 'missing_abstraction' | 'circular_dependency' | 'design_pattern';
  severity: 'high' | 'medium' | 'low';
  description: string;
  affected_files: string[];
  suggestion: string;
  refactoring_steps: string[];
}

interface MultiFileRisk {
  risk_id: string;
  title: string;
  description: string;
  affected_files: Array<{
    path: string;
    line?: number;
    role: 'source' | 'caller' | 'dependency';
  }>;
  impact_analysis: string;
  fix_suggestion: string;
}
```

**Implementation Details**:

```python
# Enhanced risk analysis flow
def analyze_production_risks(code: str, language: str, file_path: str, context: Dict) -> List[Dict]:
    """
    Enhanced production risk analysis with AI-first approach
    """
    # 1. Pattern-based detection (fast initial scan)
    pattern_risks = detect_pattern_risks(code, language)
    
    # 2. AI-enhanced analysis for ALL risks (not optional)
    enhanced_risks = []
    for risk in pattern_risks:
        ai_enhancement = enhance_risk_with_ai(code, risk, language, context)
        enhanced_risk = {**risk, **ai_enhancement}
        enhanced_risks.append(enhanced_risk)
    
    # 3. Architectural analysis (if related files provided)
    if context.get('related_files'):
        arch_insights = analyze_architecture(code, context['related_files'], language)
        enhanced_risks.extend(convert_insights_to_risks(arch_insights))
    
    # 4. Multi-file risk detection
    if context.get('related_files'):
        multi_file_risks = detect_multi_file_risks(code, context['related_files'], language)
        enhanced_risks.extend(multi_file_risks)
    
    # 5. Context-aware severity adjustment
    enhanced_risks = adjust_severity_by_context(enhanced_risks, context)
    
    return enhanced_risks

def enhance_risk_with_ai(code: str, risk: Dict, language: str, context: Dict) -> Dict:
    """
    Use Claude AI to enhance risk with detailed suggestions
    """
    prompt = f"""Analyze this {language} code risk and provide enhanced suggestions.

Risk: {risk['title']}
Category: {risk['category']}
Severity: {risk['severity']}

Code Context:
```{language}
{code[:1000]}
```

Project Context:
- Type: {context.get('project_type', 'unknown')}
- Framework: {context.get('framework', 'unknown')}

Provide:
1. Why this is dangerous (2-3 sentences with real-world impact)
2. Detailed fix suggestion (step-by-step)
3. Code example showing the fix
4. Best practices (3-4 bullet points)
5. Confidence score (0-100)

Format as JSON."""

    response = invoke_bedrock(prompt)
    return parse_ai_response(response)

def analyze_architecture(main_code: str, related_files: List[Dict], language: str) -> List[ArchitecturalInsight]:
    """
    Detect architectural issues across multiple files
    """
    insights = []
    
    # Detect tight coupling
    coupling_issues = detect_tight_coupling(main_code, related_files)
    insights.extend(coupling_issues)
    
    # Detect missing abstractions
    abstraction_issues = detect_missing_abstractions(main_code, related_files)
    insights.extend(abstraction_issues)
    
    # Detect circular dependencies
    circular_deps = detect_circular_dependencies(main_code, related_files)
    insights.extend(circular_deps)
    
    # Suggest design patterns
    pattern_suggestions = suggest_design_patterns(main_code, related_files, language)
    insights.extend(pattern_suggestions)
    
    return insights

def adjust_severity_by_context(risks: List[Dict], context: Dict) -> List[Dict]:
    """
    Adjust risk severity based on project context
    """
    project_type = context.get('project_type')
    framework = context.get('framework')
    
    for risk in risks:
        # Example: SQL injection more critical in web apps
        if risk['category'] == 'sql_injection' and project_type == 'web_app':
            if risk['severity'] == 'high':
                risk['severity'] = 'critical'
        
        # Example: Performance issues less critical in CLI tools
        if risk['type'] == 'performance_issue' and project_type == 'cli':
            if risk['severity'] == 'high':
                risk['severity'] = 'medium'
        
        # Framework-specific adjustments
        if framework == 'react' and risk['category'] == 'xss':
            risk['fixSuggestion'] += "\n\nNote: React escapes by default, but be careful with dangerouslySetInnerHTML"
    
    return risks
```

### 2. Intelligent Signal Detector Lambda

**Purpose**: Learning AI helper that detects stuck patterns, not just time

**Key Features**:
- Repetitive edit detection (3+ similar edits in 5 minutes)
- Context switching detection (5+ files without progress)
- Debugging loop detection (same breakpoint 5+ times)
- Minimal progress detection (< 10 lines in 15 minutes)
- Adaptive intervention timing per developer

**API Interface**:

```typescript
interface SignalDetectionRequest {
  user_id: string;
  session_id: string;
  edit_event: EditEvent;
  session_history: SessionHistory;
}

interface EditEvent {
  file_path: string;
  line_number: number;
  edit_type: 'insert' | 'delete' | 'modify';
  content: string;
  timestamp: string;
}

interface SessionHistory {
  recent_edits: EditEvent[]; // Last 50 edits
  file_switches: FileSwitchEvent[];
  debug_sessions: DebugSession[];
  lines_changed: number;
  duration_ms: number;
}

interface SignalDetectionResponse {
  success: boolean;
  signal_triggered: boolean;
  signal?: Signal;
  pattern_detected?: PatternType;
  confidence: number; // 0-100
}

interface Signal {
  signal_id: string;
  type: 'repetitive_edit' | 'context_switching' | 'debugging_loop' | 'minimal_progress';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  suggestion: string;
  detected_pattern: string;
  intervention_timing: number; // ms since pattern started
}

type PatternType = 
  | 'repetitive_edit'
  | 'context_switching'
  | 'debugging_loop'
  | 'minimal_progress'
  | 'none';
```

**Implementation Details**:

```python
def detect_signals(user_id: str, session_id: str, edit_event: Dict, session_history: Dict) -> Dict:
    """
    Intelligent signal detection based on actual patterns, not time
    """
    signals = []
    
    # 1. Repetitive edit detection
    repetitive_signal = detect_repetitive_edits(edit_event, session_history)
    if repetitive_signal:
        signals.append(repetitive_signal)
    
    # 2. Context switching detection
    switching_signal = detect_context_switching(edit_event, session_history)
    if switching_signal:
        signals.append(switching_signal)
    
    # 3. Debugging loop detection
    debug_signal = detect_debugging_loop(session_history)
    if debug_signal:
        signals.append(debug_signal)
    
    # 4. Minimal progress detection
    progress_signal = detect_minimal_progress(session_history)
    if progress_signal:
        signals.append(progress_signal)
    
    # 5. Adaptive intervention timing
    if signals:
        optimal_signal = select_optimal_signal(signals, user_id)
        should_trigger = should_trigger_intervention(optimal_signal, user_id)
        
        if should_trigger:
            store_signal(session_id, user_id, optimal_signal)
            return {
                'success': True,
                'signal_triggered': True,
                'signal': optimal_signal,
                'pattern_detected': optimal_signal['type'],
                'confidence': optimal_signal['confidence']
            }
    
    return {
        'success': True,
        'signal_triggered': False,
        'pattern_detected': 'none',
        'confidence': 0
    }

def detect_repetitive_edits(edit_event: Dict, session_history: Dict) -> Optional[Dict]:
    """
    Detect when developer makes similar edits repeatedly
    Trigger after 3 repetitive cycles in 5-minute window
    """
    recent_edits = session_history.get('recent_edits', [])
    
    # Group edits by file and line range
    edit_groups = defaultdict(list)
    five_min_ago = datetime.utcnow() - timedelta(minutes=5)
    
    for edit in recent_edits:
        edit_time = datetime.fromisoformat(edit['timestamp'])
        if edit_time < five_min_ago:
            continue
        
        key = f"{edit['file_path']}:{edit['line_number'] // 10}"  # Group by 10-line blocks
        edit_groups[key].append(edit)
    
    # Check for repetitive patterns
    for location, edits in edit_groups.items():
        if len(edits) >= 3:
            # Check if edits are similar (undo/redo pattern)
            similarity_scores = []
            for i in range(len(edits) - 1):
                similarity = calculate_edit_similarity(edits[i], edits[i+1])
                similarity_scores.append(similarity)
            
            avg_similarity = sum(similarity_scores) / len(similarity_scores)
            
            if avg_similarity > 0.7:  # 70% similar edits
                return {
                    'signal_id': generate_signal_id(),
                    'type': 'repetitive_edit',
                    'severity': 'high',
                    'title': 'Repetitive Editing Detected',
                    'description': f'You\'ve made {len(edits)} similar edits to the same code section in the last 5 minutes',
                    'suggestion': 'Consider stepping back and rethinking your approach. Would you like help understanding the problem?',
                    'detected_pattern': f'Repetitive edits at {location}',
                    'confidence': int(avg_similarity * 100),
                    'intervention_timing': 300000  # 5 minutes
                }
    
    return None

def detect_context_switching(edit_event: Dict, session_history: Dict) -> Optional[Dict]:
    """
    Detect when developer switches between files frequently without progress
    Trigger when 5+ files opened in 10 minutes without significant edits
    """
    file_switches = session_history.get('file_switches', [])
    ten_min_ago = datetime.utcnow() - timedelta(minutes=10)
    
    recent_switches = [
        fs for fs in file_switches
        if datetime.fromisoformat(fs['timestamp']) > ten_min_ago
    ]
    
    if len(recent_switches) >= 5:
        # Check if any file has significant edits
        files_with_edits = set()
        for edit in session_history.get('recent_edits', []):
            if datetime.fromisoformat(edit['timestamp']) > ten_min_ago:
                files_with_edits.add(edit['file_path'])
        
        # If switching between many files but few have actual edits
        if len(recent_switches) > len(files_with_edits) * 2:
            return {
                'signal_id': generate_signal_id(),
                'type': 'context_switching',
                'severity': 'medium',
                'title': 'Frequent Context Switching',
                'description': f'You\'ve switched between {len(recent_switches)} files in 10 minutes with minimal progress',
                'suggestion': 'Try focusing on one task at a time. Would you like help prioritizing?',
                'detected_pattern': f'{len(recent_switches)} file switches',
                'confidence': 85,
                'intervention_timing': 600000  # 10 minutes
            }
    
    return None

def detect_debugging_loop(session_history: Dict) -> Optional[Dict]:
    """
    Detect when developer is stuck in debugging loop
    Trigger when same breakpoint hit 5+ times or console.log added repeatedly
    """
    debug_sessions = session_history.get('debug_sessions', [])
    recent_edits = session_history.get('recent_edits', [])
    
    # Check for repeated breakpoint hits
    breakpoint_hits = defaultdict(int)
    for session in debug_sessions:
        for bp in session.get('breakpoints', []):
            key = f"{bp['file']}:{bp['line']}"
            breakpoint_hits[key] += 1
    
    for location, hits in breakpoint_hits.items():
        if hits >= 5:
            return {
                'signal_id': generate_signal_id(),
                'type': 'debugging_loop',
                'severity': 'high',
                'title': 'Debugging Loop Detected',
                'description': f'Same breakpoint at {location} hit {hits} times',
                'suggestion': 'Consider changing your debugging strategy. Would you like suggestions for alternative approaches?',
                'detected_pattern': f'Breakpoint loop at {location}',
                'confidence': 90,
                'intervention_timing': 300000  # 5 minutes
            }
    
    # Check for repeated console.log additions
    console_log_count = 0
    for edit in recent_edits[-20:]:  # Last 20 edits
        if 'console.log' in edit.get('content', '').lower():
            console_log_count += 1
    
    if console_log_count >= 5:
        return {
            'signal_id': generate_signal_id(),
            'type': 'debugging_loop',
            'severity': 'medium',
            'title': 'Excessive Debug Logging',
            'description': f'Added {console_log_count} console.log statements recently',
            'suggestion': 'Consider using a debugger instead of console.log. Would you like help setting up debugging?',
            'detected_pattern': f'{console_log_count} console.log additions',
            'confidence': 80,
            'intervention_timing': 300000
        }
    
    return None

def detect_minimal_progress(session_history: Dict) -> Optional[Dict]:
    """
    Detect when code changes are minimal despite time spent
    Trigger when < 10 lines changed in 15 minutes
    """
    duration_ms = session_history.get('duration_ms', 0)
    lines_changed = session_history.get('lines_changed', 0)
    
    # Only check if session is at least 15 minutes
    if duration_ms < 900000:  # 15 minutes
        return None
    
    # Calculate lines per minute
    duration_min = duration_ms / 60000
    lines_per_min = lines_changed / duration_min if duration_min > 0 else 0
    
    # Trigger if less than 0.67 lines per minute (< 10 lines in 15 min)
    if lines_per_min < 0.67:
        return {
            'signal_id': generate_signal_id(),
            'type': 'minimal_progress',
            'severity': 'medium',
            'title': 'Minimal Progress Detected',
            'description': f'Only {lines_changed} lines changed in {int(duration_min)} minutes',
            'suggestion': 'The problem might be too complex. Would you like help breaking it down into smaller tasks?',
            'detected_pattern': f'{lines_per_min:.2f} lines/min',
            'confidence': 75,
            'intervention_timing': 900000  # 15 minutes
        }
    
    return None

def should_trigger_intervention(signal: Dict, user_id: str) -> bool:
    """
    Adaptive intervention timing based on user's historical acceptance rate
    """
    # Get user's signal acceptance history
    acceptance_rate = get_user_acceptance_rate(user_id)
    
    # Adjust intervention threshold based on acceptance rate
    if acceptance_rate > 0.7:  # User accepts 70%+ of signals
        # Trigger more frequently
        return True
    elif acceptance_rate < 0.3:  # User accepts < 30% of signals
        # Trigger less frequently - only for high severity
        return signal['severity'] == 'high' and signal['confidence'] > 85
    else:
        # Normal triggering
        return signal['confidence'] > 70

def get_user_acceptance_rate(user_id: str) -> float:
    """
    Calculate user's historical signal acceptance rate
    """
    # Query last 20 signals for this user
    signals = query_user_signals(user_id, limit=20)
    
    if not signals:
        return 0.5  # Default 50% for new users
    
    accepted = sum(1 for s in signals if s.get('accepted', False))
    return accepted / len(signals)
```

### 3. Enhanced Voice Explainer Lambda

**Purpose**: Generate structured, RAG-enhanced explanations with follow-up support

**Key Features**:
- Structured sections (Problem, Why It Matters, Solution, Code Examples, Best Practices)
- RAG integration with Context Analyzer
- Follow-up question support with conversation context
- Refine prompt integration
- Response validation
- Mode-specific formatting (teacher/expert/simple)

**API Interface**:

```typescript
interface ExplanationRequest {
  user_id: string;
  session_id: string;
  code: string;
  language: string;
  issue_type: string;
  mode: 'teacher' | 'expert' | 'simple';
  output_language: 'en' | 'hi' | 'ta' | 'te';
  conversation_context?: ConversationMessage[];
  refine_prompt?: string;
  project_id?: string; // For RAG context
}

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface ExplanationResponse {
  success: boolean;
  explanation: StructuredExplanation;
  audio_url?: string;
  suggested_questions: string[];
  rag_context_used: boolean;
  validation_passed: boolean;
}

interface StructuredExplanation {
  problem: string;
  why_it_matters: string;
  solution: string;
  code_examples: CodeExample[];
  best_practices: string[];
  learn_more: string[];
}

interface CodeExample {
  title: string;
  before?: string;
  after: string;
  language: string;
  explanation: string;
}
```


**Implementation Details**:

```python
def generate_explanation(request: Dict) -> Dict:
    """
    Generate structured, RAG-enhanced explanation
    """
    # 1. Get RAG context from Context Analyzer
    rag_context = None
    if request.get('project_id'):
        rag_context = get_rag_context(
            request['project_id'],
            request['code'],
            request['language']
        )
    
    # 2. Build prompt with structure requirements
    prompt = build_structured_prompt(
        code=request['code'],
        language=request['language'],
        issue_type=request['issue_type'],
        mode=request['mode'],
        rag_context=rag_context,
        conversation_context=request.get('conversation_context'),
        refine_prompt=request.get('refine_prompt')
    )
    
    # 3. Generate explanation with Claude
    response = invoke_bedrock(prompt)
    
    # 4. Parse and validate response
    explanation = parse_structured_response(response)
    validation_result = validate_explanation(explanation, request['mode'])
    
    if not validation_result['valid']:
        # Retry with corrected prompt
        explanation = retry_with_corrections(prompt, validation_result['errors'])
    
    # 5. Generate suggested follow-up questions
    suggested_questions = generate_follow_up_questions(explanation, request['issue_type'])
    
    # 6. Generate audio if needed
    audio_url = None
    if request.get('generate_audio', True):
        audio_url = generate_audio(explanation, request['mode'], request['output_language'])
    
    return {
        'success': True,
        'explanation': explanation,
        'audio_url': audio_url,
        'suggested_questions': suggested_questions,
        'rag_context_used': rag_context is not None,
        'validation_passed': True
    }

def get_rag_context(project_id: str, code: str, language: str) -> Dict:
    """
    Query Context Analyzer for relevant codebase patterns
    """
    # Call Context Analyzer Lambda
    response = lambda_client.invoke(
        FunctionName='context-analyzer',
        InvocationType='RequestResponse',
        Payload=json.dumps({
            'project_id': project_id,
            'query_type': 'similar_code',
            'code_snippet': code,
            'language': language
        })
    )
    
    context_data = json.loads(response['Payload'].read())
    
    return {
        'naming_conventions': context_data.get('naming_conventions', {}),
        'similar_code': context_data.get('similar_code', []),
        'framework': context_data.get('framework'),
        'patterns': context_data.get('patterns', [])
    }

def build_structured_prompt(code: str, language: str, issue_type: str, 
                           mode: str, rag_context: Optional[Dict],
                           conversation_context: Optional[List[Dict]],
                           refine_prompt: Optional[str]) -> str:
    """
    Build prompt that enforces structured output
    """
    # Mode-specific instructions
    mode_instructions = {
        'teacher': 'Explain like teaching a student. Use analogies, be encouraging, break down concepts.',
        'expert': 'Be concise and technical. Assume advanced knowledge. Focus on best practices.',
        'simple': 'Use very simple language. Avoid jargon. Use everyday examples.'
    }
    
    prompt = f"""You are a coding mentor explaining a {issue_type} in {language} code.

Mode: {mode}
Style: {mode_instructions[mode]}

Code:
```{language}
{code}
```
"""
    
    # Add RAG context if available
    if rag_context:
        prompt += f"""
Project Context:
- Naming Convention: {rag_context['naming_conventions']}
- Framework: {rag_context.get('framework', 'unknown')}
- Similar patterns found in codebase: {len(rag_context.get('similar_code', []))}
"""
        
        if rag_context.get('similar_code'):
            prompt += "\nSimilar code from this project:\n"
            for similar in rag_context['similar_code'][:2]:
                prompt += f"- {similar['file_path']}: {similar['function_name']}\n"
    
    # Add conversation context for follow-ups
    if conversation_context:
        prompt += "\n\nPrevious conversation:\n"
        for msg in conversation_context[-3:]:  # Last 3 messages
            prompt += f"{msg['role']}: {msg['content']}\n"
    
    # Add refine prompt if provided
    if refine_prompt:
        prompt += f"\n\nUser refinement request: {refine_prompt}\n"
    
    prompt += """
Generate a structured explanation with these EXACT sections:

## Problem
[2-3 sentences explaining what the issue is]

## Why It Matters
[2-3 sentences explaining the impact and consequences]

## Solution
[Step-by-step solution, 3-5 steps]

## Code Examples
[Provide 2-3 code examples with before/after]

### Example 1: [Title]
```{language}
// Before (if applicable)
[code]

// After
[code]
```
[Explanation of what changed and why]

## Best Practices
- [Practice 1]
- [Practice 2]
- [Practice 3]

## Learn More
- [Resource URL 1]
- [Resource URL 2]

IMPORTANT: 
- Use the project's naming conventions in examples
- Reference similar code from the codebase when relevant
- Keep {mode} mode style throughout
- Ensure all code examples are syntactically correct
"""
    
    return prompt

def validate_explanation(explanation: Dict, mode: str) -> Dict:
    """
    Validate explanation structure and content
    """
    errors = []
    
    # Check required sections
    required_sections = ['problem', 'why_it_matters', 'solution', 'code_examples', 'best_practices']
    for section in required_sections:
        if section not in explanation or not explanation[section]:
            errors.append(f"Missing or empty section: {section}")
    
    # Validate code examples
    if 'code_examples' in explanation:
        for i, example in enumerate(explanation['code_examples']):
            if 'after' not in example or not example['after']:
                errors.append(f"Code example {i+1} missing 'after' code")
            
            # Check syntax (basic validation)
            if not is_valid_syntax(example.get('after', ''), example.get('language', '')):
                errors.append(f"Code example {i+1} has syntax errors")
    
    # Validate best practices (should have at least 3)
    if len(explanation.get('best_practices', [])) < 3:
        errors.append("Need at least 3 best practices")
    
    # Mode-specific validation
    if mode == 'simple':
        # Check for jargon
        jargon_words = ['polymorphism', 'encapsulation', 'abstraction', 'paradigm']
        content = str(explanation)
        if any(word in content.lower() for word in jargon_words):
            errors.append("Simple mode should avoid technical jargon")
    
    return {
        'valid': len(errors) == 0,
        'errors': errors
    }

def generate_follow_up_questions(explanation: Dict, issue_type: str) -> List[str]:
    """
    Generate contextually relevant follow-up questions
    """
    questions = []
    
    # Generic questions based on issue type
    question_templates = {
        'security': [
            "How can I test if my code is vulnerable to this attack?",
            "What tools can help me detect this issue automatically?",
            "Are there framework-specific protections I should know about?"
        ],
        'performance': [
            "How can I measure the performance impact?",
            "What are the trade-offs of this optimization?",
            "When should I prioritize this fix?"
        ],
        'reliability': [
            "How can I write tests for this error case?",
            "What monitoring should I add?",
            "How do I handle this in production?"
        ]
    }
    
    # Get relevant questions
    if issue_type in question_templates:
        questions = question_templates[issue_type]
    else:
        questions = [
            "Can you show me more examples?",
            "How does this apply to my specific framework?",
            "What are common mistakes to avoid?"
        ]
    
    return questions[:3]  # Return top 3
```

### 4. Enhanced UI Components

**Purpose**: Seamless user experience with mode switching, risk visualization, and interactive explanations

#### 4.1 Mode Selector Component

```typescript
// ModeSelector.ts
export class ModeSelector {
  private currentMode: ExplanationMode = 'teacher';
  private panel: vscode.WebviewPanel;
  
  constructor(context: vscode.ExtensionContext) {
    this.panel = vscode.window.createWebviewPanel(
      'modeSelectorView',
      'Explanation Mode',
      vscode.ViewColumn.Two,
      { enableScripts: true }
    );
    
    this.renderModeSelector();
  }
  
  private renderModeSelector(): void {
    this.panel.webview.html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          .mode-selector {
            display: flex;
            gap: 16px;
            padding: 20px;
            background: var(--vscode-editor-background);
          }
          
          .mode-option {
            flex: 1;
            padding: 20px;
            border: 2px solid var(--vscode-panel-border);
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s ease;
          }
          
          .mode-option:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0,0,0,0.2);
          }
          
          .mode-option.active {
            border-color: var(--vscode-focusBorder);
            background: var(--vscode-list-activeSelectionBackground);
          }
          
          .mode-option.teacher {
            border-color: #ff9999;
          }
          
          .mode-option.expert {
            border-color: #99ccff;
          }
          
          .mode-option.simple {
            border-color: #99ff99;
          }
          
          .mode-icon {
            font-size: 48px;
            text-align: center;
            margin-bottom: 12px;
          }
          
          .mode-title {
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 8px;
          }
          
          .mode-description {
            font-size: 14px;
            text-align: center;
            opacity: 0.8;
          }
          
          .mode-preview {
            margin-top: 12px;
            padding: 12px;
            background: var(--vscode-textCodeBlock-background);
            border-radius: 4px;
            font-size: 12px;
            display: none;
          }
          
          .mode-option:hover .mode-preview {
            display: block;
          }
        </style>
      </head>
      <body>
        <div class="mode-selector">
          <div class="mode-option teacher ${this.currentMode === 'teacher' ? 'active' : ''}" 
               onclick="selectMode('teacher')">
            <div class="mode-icon">👨‍🏫</div>
            <div class="mode-title">Teacher Mode</div>
            <div class="mode-description">
              Patient explanations with analogies and encouragement
            </div>
            <div class="mode-preview">
              "Let's break this down step by step. Think of error handling like a safety net..."
            </div>
          </div>
          
          <div class="mode-option expert ${this.currentMode === 'expert' ? 'active' : ''}"
               onclick="selectMode('expert')">
            <div class="mode-icon">🎯</div>
            <div class="mode-title">Expert Mode</div>
            <div class="mode-description">
              Concise, technical explanations with best practices
            </div>
            <div class="mode-preview">
              "Implement try-catch with specific error types. Use Promise.catch() for async..."
            </div>
          </div>
          
          <div class="mode-option simple ${this.currentMode === 'simple' ? 'active' : ''}"
               onclick="selectMode('simple')">
            <div class="mode-icon">🌟</div>
            <div class="mode-title">Simple Mode</div>
            <div class="mode-description">
              Very simple language with everyday examples
            </div>
            <div class="mode-preview">
              "When something goes wrong, we need to catch it. Like catching a ball before it breaks something..."
            </div>
          </div>
        </div>
        
        <script>
          const vscode = acquireVsCodeApi();
          
          function selectMode(mode) {
            vscode.postMessage({
              command: 'modeChanged',
              mode: mode
            });
          }
        </script>
      </body>
      </html>
    `;
  }
  
  public async onModeChanged(mode: ExplanationMode): Promise<void> {
    this.currentMode = mode;
    this.renderModeSelector();
    
    // Regenerate current explanation in new mode
    await this.regenerateExplanation(mode);
  }
  
  private async regenerateExplanation(mode: ExplanationMode): Promise<void> {
    // Show loading indicator
    vscode.window.withProgress({
      location: vscode.ProgressLocation.Notification,
      title: `Switching to ${mode} mode...`,
      cancellable: false
    }, async (progress) => {
      // Call API to regenerate
      const response = await this.api.getExplanation({
        ...this.currentRequest,
        mode: mode
      });
      
      // Update explanation display
      this.explanationPanel.update(response.explanation);
      
      // Update audio if playing
      if (this.audioPlayer.isPlaying()) {
        await this.audioPlayer.loadAndPlay(response.audio_url);
      }
    });
  }
}
```

#### 4.2 Enhanced Production Alert UI

```typescript
// ProductionAlertUI.ts (Enhanced)
export class EnhancedProductionAlertUI {
  private panel: vscode.WebviewPanel;
  private risks: Risk[] = [];
  private groupedRisks: Map<string, Risk[]> = new Map();
  
  public displayRisks(risks: Risk[], streaming: boolean = false): void {
    this.risks = risks;
    this.groupRisksByCategory();
    
    if (streaming) {
      this.updateRisksIncremental(risks);
    } else {
      this.renderFullRiskPanel();
    }
  }
  
  private groupRisksByCategory(): void {
    this.groupedRisks.clear();
    
    for (const risk of this.risks) {
      const category = risk.type;
      if (!this.groupedRisks.has(category)) {
        this.groupedRisks.set(category, []);
      }
      this.groupedRisks.get(category)!.push(risk);
    }
  }
  
  private renderFullRiskPanel(): void {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          .risk-panel {
            padding: 20px;
          }
          
          .risk-tabs {
            display: flex;
            gap: 8px;
            margin-bottom: 20px;
            border-bottom: 2px solid var(--vscode-panel-border);
          }
          
          .risk-tab {
            padding: 12px 24px;
            cursor: pointer;
            border: none;
            background: transparent;
            color: var(--vscode-foreground);
            font-size: 14px;
            position: relative;
          }
          
          .risk-tab.active {
            font-weight: bold;
          }
          
          .risk-tab.active::after {
            content: '';
            position: absolute;
            bottom: -2px;
            left: 0;
            right: 0;
            height: 2px;
            background: var(--vscode-focusBorder);
          }
          
          .risk-tab-badge {
            display: inline-block;
            margin-left: 8px;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: bold;
          }
          
          .risk-tab-badge.critical {
            background: #ff4444;
            color: white;
          }
          
          .risk-tab-badge.high {
            background: #ff9944;
            color: white;
          }
          
          .risk-card {
            margin-bottom: 16px;
            border: 2px solid var(--vscode-panel-border);
            border-radius: 8px;
            overflow: hidden;
            transition: all 0.3s ease;
          }
          
          .risk-card.critical {
            border-color: #ff4444;
            animation: pulse 2s infinite;
          }
          
          @keyframes pulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(255, 68, 68, 0.4); }
            50% { box-shadow: 0 0 0 8px rgba(255, 68, 68, 0); }
          }
          
          .risk-card.high {
            border-color: #ff9944;
          }
          
          .risk-card.medium {
            border-color: #ffcc44;
          }
          
          .risk-card.low {
            border-color: #4499ff;
          }
          
          .risk-header {
            padding: 16px;
            background: var(--vscode-editor-background);
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 12px;
          }
          
          .risk-icon {
            font-size: 24px;
          }
          
          .risk-title {
            flex: 1;
            font-size: 16px;
            font-weight: bold;
          }
          
          .risk-severity {
            padding: 4px 12px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          
          .risk-severity.critical {
            background: #ff4444;
            color: white;
          }
          
          .risk-severity.high {
            background: #ff9944;
            color: white;
          }
          
          .risk-severity.medium {
            background: #ffcc44;
            color: black;
          }
          
          .risk-severity.low {
            background: #4499ff;
            color: white;
          }
          
          .risk-expand-icon {
            font-size: 20px;
            transition: transform 0.3s ease;
          }
          
          .risk-card.expanded .risk-expand-icon {
            transform: rotate(180deg);
          }
          
          .risk-body {
            display: none;
            padding: 16px;
            background: var(--vscode-editor-background);
          }
          
          .risk-card.expanded .risk-body {
            display: block;
          }
          
          .risk-section {
            margin-bottom: 16px;
          }
          
          .risk-section-title {
            font-weight: bold;
            margin-bottom: 8px;
            color: var(--vscode-textLink-foreground);
          }
          
          .risk-actions {
            display: flex;
            gap: 12px;
            margin-top: 16px;
          }
          
          .risk-button {
            padding: 8px 16px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.2s ease;
          }
          
          .risk-button.primary {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
          }
          
          .risk-button.primary:hover {
            background: var(--vscode-button-hoverBackground);
          }
          
          .risk-button.secondary {
            background: transparent;
            color: var(--vscode-foreground);
            border: 1px solid var(--vscode-panel-border);
          }
          
          .risk-button.secondary:hover {
            background: var(--vscode-list-hoverBackground);
          }
          
          .code-example {
            background: var(--vscode-textCodeBlock-background);
            padding: 12px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
            font-size: 13px;
            overflow-x: auto;
          }
        </style>
      </head>
      <body>
        <div class="risk-panel">
          <div class="risk-tabs">
            ${this.renderTabs()}
          </div>
          
          <div class="risk-content">
            ${this.renderRisks()}
          </div>
        </div>
        
        <script>
          ${this.getClientScript()}
        </script>
      </body>
      </html>
    `;
    
    this.panel.webview.html = html;
  }
  
  private renderTabs(): string {
    const categories = [
      { id: 'all', label: 'All Risks', count: this.risks.length },
      { id: 'security_vulnerability', label: 'Security', count: this.groupedRisks.get('security_vulnerability')?.length || 0 },
      { id: 'performance_issue', label: 'Performance', count: this.groupedRisks.get('performance_issue')?.length || 0 },
      { id: 'reliability_risk', label: 'Reliability', count: this.groupedRisks.get('reliability_risk')?.length || 0 }
    ];
    
    return categories.map(cat => {
      const criticalCount = this.risks.filter(r => 
        (cat.id === 'all' || r.type === cat.id) && r.severity === 'critical'
      ).length;
      
      const highCount = this.risks.filter(r => 
        (cat.id === 'all' || r.type === cat.id) && r.severity === 'high'
      ).length;
      
      let badge = '';
      if (criticalCount > 0) {
        badge = `<span class="risk-tab-badge critical">${criticalCount}</span>`;
      } else if (highCount > 0) {
        badge = `<span class="risk-tab-badge high">${highCount}</span>`;
      }
      
      return `
        <button class="risk-tab ${cat.id === 'all' ? 'active' : ''}" 
                onclick="switchTab('${cat.id}')">
          ${cat.label} (${cat.count})${badge}
        </button>
      `;
    }).join('');
  }
  
  private renderRisks(): string {
    return this.risks.map(risk => `
      <div class="risk-card ${risk.severity}" data-risk-id="${risk.risk_id}">
        <div class="risk-header" onclick="toggleRisk('${risk.risk_id}')">
          <span class="risk-icon">${this.getRiskIcon(risk)}</span>
          <span class="risk-title">${risk.title}</span>
          <span class="risk-severity ${risk.severity}">${risk.severity}</span>
          <span class="risk-expand-icon">▼</span>
        </div>
        
        <div class="risk-body">
          <div class="risk-section">
            <div class="risk-section-title">📋 Description</div>
            <div>${risk.description}</div>
          </div>
          
          <div class="risk-section">
            <div class="risk-section-title">⚠️ Why This Matters</div>
            <div>${risk.why_dangerous}</div>
          </div>
          
          <div class="risk-section">
            <div class="risk-section-title">✅ How to Fix</div>
            <div>${risk.fixSuggestion}</div>
          </div>
          
          <div class="risk-section">
            <div class="risk-section-title">💻 Code Example</div>
            <div class="code-example">${this.escapeHtml(risk.codeExample)}</div>
          </div>
          
          <div class="risk-section">
            <div class="risk-section-title">💡 Best Practices</div>
            <div>${risk.bestPractice}</div>
          </div>
          
          <div class="risk-actions">
            <button class="risk-button primary" onclick="applyFix('${risk.risk_id}')">
              Apply Fix
            </button>
            <button class="risk-button secondary" onclick="explainMore('${risk.risk_id}')">
              Explain More
            </button>
            <button class="risk-button secondary" onclick="dismissRisk('${risk.risk_id}')">
              Dismiss
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }
  
  private getRiskIcon(risk: Risk): string {
    const icons = {
      'critical': '🚨',
      'high': '⚠️',
      'medium': 'ℹ️',
      'low': '💡'
    };
    return icons[risk.severity] || 'ℹ️';
  }
  
  private getClientScript(): string {
    return `
      const vscode = acquireVsCodeApi();
      
      function toggleRisk(riskId) {
        const card = document.querySelector(\`[data-risk-id="\${riskId}"]\`);
        card.classList.toggle('expanded');
      }
      
      function switchTab(tabId) {
        // Update active tab
        document.querySelectorAll('.risk-tab').forEach(tab => {
          tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Filter risks
        const cards = document.querySelectorAll('.risk-card');
        cards.forEach(card => {
          if (tabId === 'all') {
            card.style.display = 'block';
          } else {
            const risk = ${JSON.stringify(this.risks)}.find(r => r.risk_id === card.dataset.riskId);
            card.style.display = risk && risk.type === tabId ? 'block' : 'none';
          }
        });
      }
      
      function applyFix(riskId) {
        vscode.postMessage({
          command: 'applyFix',
          riskId: riskId
        });
      }
      
      function explainMore(riskId) {
        vscode.postMessage({
          command: 'explainMore',
          riskId: riskId
        });
      }
      
      function dismissRisk(riskId) {
        vscode.postMessage({
          command: 'dismissRisk',
          riskId: riskId
        });
      }
    `;
  }
  
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
```



## Data Models

### DynamoDB Tables

#### 1. ProductionRisks Table (Enhanced)

```typescript
interface ProductionRiskItem {
  // Primary Key
  session_id: string;  // Partition key
  risk_id: string;     // Sort key
  
  // Risk Details
  user_id: string;
  type: 'security_vulnerability' | 'performance_issue' | 'reliability_risk';
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  
  // Location
  line?: number;
  file_path: string;
  language: string;
  
  // AI-Enhanced Content
  why_dangerous: string;
  fixSuggestion: string;
  codeExample: string;
  bestPractice: string;
  learnMore: string;
  ai_enhanced: boolean;
  confidence_score?: number;
  
  // Multi-File Risk Data
  is_multi_file: boolean;
  affected_files?: Array<{
    path: string;
    line?: number;
    role: 'source' | 'caller' | 'dependency';
  }>;
  impact_analysis?: string;
  
  // Architectural Insights
  architectural_issue?: {
    type: string;
    affected_files: string[];
    refactoring_steps: string[];
  };
  
  // Status Tracking
  status: 'pending' | 'acknowledged' | 'fixed' | 'dismissed';
  dismissal_reason?: 'false_positive' | 'will_fix_later' | 'not_applicable';
  timestamp: string;
  updated_at?: string;
  
  // GSI for querying by user
  user_id_index: string; // GSI partition key
}
```

#### 2. Signals Table (Enhanced)

```typescript
interface SignalItem {
  // Primary Key
  session_id: string;  // Partition key
  signal_id: string;   // Sort key
  
  // Signal Details
  user_id: string;
  type: 'repetitive_edit' | 'context_switching' | 'debugging_loop' | 'minimal_progress';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  suggestion: string;
  
  // Pattern Detection
  detected_pattern: string;
  confidence: number;
  intervention_timing: number; // ms since pattern started
  
  // User Response
  status: 'pending' | 'accepted' | 'dismissed';
  accepted: boolean;
  dismissed_reason?: string;
  response_time_ms?: number;
  
  // Adaptive Learning
  user_acceptance_rate: number; // Historical rate at time of signal
  should_have_triggered: boolean; // Post-analysis
  
  // Timestamps
  detected_at: string;
  responded_at?: string;
  
  // GSI for user queries
  user_id_index: string;
}
```

#### 3. Explanations Table (New)

```typescript
interface ExplanationItem {
  // Primary Key
  user_id: string;     // Partition key
  explanation_id: string; // Sort key
  
  // Request Context
  session_id: string;
  code_hash: string;   // For caching
  language: string;
  issue_type: string;
  mode: 'teacher' | 'expert' | 'simple';
  output_language: 'en' | 'hi' | 'ta' | 'te';
  
  // Explanation Content
  explanation: {
    problem: string;
    why_it_matters: string;
    solution: string;
    code_examples: Array<{
      title: string;
      before?: string;
      after: string;
      language: string;
      explanation: string;
    }>;
    best_practices: string[];
    learn_more: string[];
  };
  
  // Audio
  audio_url?: string;
  audio_duration_ms?: number;
  
  // RAG Context
  rag_context_used: boolean;
  project_id?: string;
  similar_code_referenced?: string[];
  
  // Conversation
  conversation_history: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }>;
  follow_up_count: number;
  
  // Quality Metrics
  validation_passed: boolean;
  generation_time_ms: number;
  user_rating?: number; // 1-5 stars
  was_helpful?: boolean;
  
  // Bookmarking
  bookmarked: boolean;
  bookmark_tags?: string[];
  
  // Timestamps
  created_at: string;
  last_accessed: string;
  
  // TTL for cache expiration
  ttl: number; // Unix timestamp (24 hours from creation)
}
```

#### 4. Context Table (Enhanced)

```typescript
interface ContextItem {
  // Primary Key
  project_id: string;  // Partition key
  context_type: string; // Sort key: 'naming_conventions' | 'state_management' | 'styling' | etc.
  
  // Context Data
  data: any; // Type depends on context_type
  
  // Metadata
  files_scanned: number;
  scan_duration_ms: number;
  last_updated: string;
  
  // TTL for cache expiration
  ttl: number; // Unix timestamp (30 days from last update)
}

// Specific context data types
interface NamingConventionsData {
  variables: 'snake_case' | 'camelCase' | 'PascalCase' | 'unknown';
  functions: 'snake_case' | 'camelCase' | 'PascalCase' | 'unknown';
  classes: 'snake_case' | 'PascalCase' | 'unknown';
  files: 'kebab-case' | 'snake_case' | 'camelCase' | 'PascalCase' | 'unknown';
}

interface SimilarCodeData {
  file_path: string;
  function_name: string;
  similarity_score: number;
  description: string;
}
```

### S3 Bucket Structure

```
codepartner-context-{env}/
├── audio/
│   ├── {user_id}/
│   │   ├── {explanation_id}.mp3
│   │   └── {explanation_id}_metadata.json
│   └── cache/
│       └── {content_hash}.mp3
├── explanations/
│   └── cache/
│       └── {code_hash}_{mode}_{language}.json
└── context/
    └── {project_id}/
        ├── patterns.json
        ├── similar_code.json
        └── architecture.json
```

### Cache Keys

#### Explanation Cache

```typescript
interface ExplanationCacheKey {
  code_hash: string;      // SHA-256 of code
  mode: string;           // teacher/expert/simple
  language: string;       // en/hi/ta/te
  issue_type: string;
  rag_context_hash?: string; // SHA-256 of RAG context
}

// Cache key format: {code_hash}_{mode}_{language}_{issue_type}_{rag_hash}
// Example: "a3f5b2c1_teacher_en_security_d4e6f7a8"
```

#### Audio Cache

```typescript
interface AudioCacheKey {
  content_hash: string;   // SHA-256 of text content
  mode: string;
  language: string;
  voice_id: string;
}

// Cache key format: {content_hash}_{mode}_{language}_{voice_id}
// Example: "b4c6d8e2_teacher_en_Joanna"
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, I identified the following redundancies and consolidations:

**Redundancy Analysis**:
1. Properties 1.2 and 1.3 (AI enhancement for all risks + fallback) can be combined into one comprehensive property about AI enhancement with graceful degradation
2. Properties 3.1, 3.2, 3.3 (structured sections, headings, code examples) can be combined into one property about complete structured format
3. Properties 3.16, 3.17, 3.18, 3.20, 3.22 (various validation checks) can be combined into one comprehensive validation property
4. Properties 2.17, 2.18, 2.19, 2.20 (acceptance rate tracking and adjustment) can be combined into one adaptive learning property
5. Properties 8.1, 8.2, 8.3 (cache key, retrieval time, expiration) can be combined into one caching property
6. Properties 8.9, 8.10, 8.11, 8.12 (incremental analysis aspects) can be combined into one incremental analysis property

**Final Property Set**: After consolidation, we have 45 unique, non-redundant properties.

### Property 1: AI Enhancement with Graceful Degradation

*For any* detected risk, the system should attempt AI enhancement and include AI-generated suggestions, but if AI enhancement fails, the system should fall back to pattern-based suggestions without failing the entire analysis.

**Validates: Requirements 1.2, 1.3**

### Property 2: Circular Dependency Detection

*For any* set of files with circular import/dependency relationships, the system should detect and flag the circular dependency as an architectural risk.

**Validates: Requirements 1.6**

### Property 3: Context-Aware Severity Adjustment

*For any* risk detected in code, when the same risk is analyzed with different project contexts (web_app vs CLI), the severity level may differ based on the context relevance.

**Validates: Requirements 1.9, 1.10**

### Property 4: Multi-File Risk Detection

*For any* risk that affects multiple files (e.g., missing error handling in caller), the system should detect the multi-file nature and include all affected files in the risk report.

**Validates: Requirements 1.13, 1.16**

### Property 5: Critical Risk Streaming Performance

*For any* code analysis request with streaming enabled, critical severity risks should be delivered to the client within 1 second of detection, before the full analysis completes.

**Validates: Requirements 1.17**

### Property 6: Incremental Risk Streaming

*For any* code analysis with multiple risks, when streaming is enabled, risks should be delivered incrementally as they are detected, not all at once at the end.

**Validates: Requirements 1.18**

### Property 7: Edit Pattern Tracking

*For any* sequence of edit events within a 5-minute window, the system should track and store all edit patterns including file path, line number, and edit type.

**Validates: Requirements 2.1**

### Property 8: Repetitive Edit Detection

*For any* sequence of edits where the same line range is modified 3 or more times with high similarity (>70%), the system should detect this as a repetitive edit pattern.

**Validates: Requirements 2.2**

### Property 9: Undo Pattern Detection

*For any* sequence of edits where content is added and then removed (or vice versa) repeatedly, the system should identify this as an undo/redo pattern.

**Validates: Requirements 2.3**

### Property 10: File Switch Tracking

*For any* sequence of file open events within a 10-minute window, the system should track all file switches with timestamps.

**Validates: Requirements 2.5**

### Property 11: Context Switching Detection

*For any* session where 5 or more files are opened within 10 minutes but fewer than half have significant edits (>5 lines), the system should detect this as context switching.

**Validates: Requirements 2.6**

### Property 12: Repeated File Access Detection

*For any* file that is opened, closed, and reopened 3+ times within a session, the system should identify this as repeated file access pattern.

**Validates: Requirements 2.7**

### Property 13: Debug Event Tracking

*For any* debug session, the system should track all debug events including session start/stop and breakpoint hits with locations.

**Validates: Requirements 2.9**

### Property 14: Breakpoint Loop Detection

*For any* breakpoint location that is hit 5 or more times within a single debug session, the system should detect this as a debugging loop.

**Validates: Requirements 2.10**

### Property 15: Console Log Pattern Detection

*For any* sequence of edits where console.log (or equivalent logging) statements are added 5+ times in recent edits, the system should detect this as excessive debug logging.

**Validates: Requirements 2.11**

### Property 16: Line Change Tracking

*For any* 5-minute window in a session, the system should accurately track the total number of lines added and removed.

**Validates: Requirements 2.13**

### Property 17: Minimal Progress Detection

*For any* 15-minute period where fewer than 10 lines are changed (excluding whitespace-only changes), the system should detect this as minimal progress.

**Validates: Requirements 2.14, 2.15**

### Property 18: Adaptive Intervention Timing

*For any* user with a tracked acceptance rate, the system should adjust signal intervention frequency: increase frequency if acceptance rate > 70%, decrease if < 30%, and only trigger high-severity signals for low acceptance rates.

**Validates: Requirements 2.17, 2.18, 2.19, 2.20**

### Property 19: Structured Explanation Format

*For any* generated explanation, the response should contain all required sections (Problem, Why It Matters, Solution, Code Examples, Best Practices) with proper formatting, and code examples should include language identifiers.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 20: Cross-Mode Format Consistency

*For any* explanation request, regardless of mode (teacher/expert/simple), the response should have the same structural sections, even if content style differs.

**Validates: Requirements 3.5**

### Property 21: RAG Context Integration

*For any* explanation request with a project_id, the system should query the Context Analyzer before generating the explanation and include a rag_context_used indicator in the response.

**Validates: Requirements 3.6, 3.10**

### Property 22: Explanation Refinement Performance

*For any* refinement request on an existing explanation, the regenerated section should be returned within 2 seconds.

**Validates: Requirements 3.13**

### Property 23: Section Preservation During Refinement

*For any* explanation refinement targeting a specific section, all other sections should remain unchanged (identical content).

**Validates: Requirements 3.14, 3.24**

### Property 24: Multiple Refinement Support

*For any* explanation, the system should support at least 10 consecutive refinement operations without errors.

**Validates: Requirements 3.15**

### Property 25: Explanation Validation

*For any* generated explanation, the validation process should verify: all required sections present, code examples have valid syntax, response language matches request, and validation failures are logged.

**Validates: Requirements 3.16, 3.17, 3.18, 3.20, 3.22**

### Property 26: RAG Context Correctness

*For any* explanation with RAG context, the context data should include relevant patterns from the Context Analyzer and be correctly integrated into the prompt.

**Validates: Requirements 3.23**

### Property 27: Mode-Specific Content Changes

*For any* explanation, when mode is switched from one to another, the content should change to reflect the new mode's style while maintaining the same structural sections.

**Validates: Requirements 3.25**

### Property 28: Conversation Context Preservation

*For any* follow-up question, the system should maintain the complete conversation history including all previous Q&A pairs with timestamps.

**Validates: Requirements 4.2, 4.11**

### Property 29: Follow-Up Response Performance

*For any* follow-up question, the system should generate and return an answer within 2 seconds.

**Validates: Requirements 4.3**

### Property 30: Follow-Up Question Limit

*For any* explanation, the system should support up to 10 follow-up questions, and attempting an 11th should either succeed or return a clear limit message.

**Validates: Requirements 4.4**

### Property 31: Suggested Questions Count

*For any* generated explanation, the system should provide between 3 and 5 suggested follow-up questions.

**Validates: Requirements 4.5**

### Property 32: Dynamic Suggestion Updates

*For any* follow-up question answered, the suggested questions should update to reflect the new conversation context.

**Validates: Requirements 4.8**

### Property 33: Refinement Button Regeneration

*For any* refinement button click (More detail, Simpler, Show example), the explanation should be regenerated with content reflecting the requested adjustment.

**Validates: Requirements 4.10**

### Property 34: Unlimited Refinements

*For any* explanation, the system should support at least 20 consecutive refinement operations without artificial limits or errors.

**Validates: Requirements 4.12**

### Property 35: Markdown Export Format

*For any* conversation export, the output should be valid Markdown with proper formatting, including all Q&A pairs with timestamps and code blocks with syntax highlighting.

**Validates: Requirements 4.13, 4.14, 4.15**

### Property 36: Bookmark Persistence

*For any* bookmarked explanation, the bookmark data should be stored in workspace storage and retrievable in future sessions.

**Validates: Requirements 4.18**

### Property 37: Bookmark Search

*For any* search query on bookmarked conversations, the system should return all bookmarks whose content matches the query.

**Validates: Requirements 4.20**

### Property 38: Mode Persistence

*For any* mode selection, the chosen mode should be persisted to storage and restored when the extension is reloaded.

**Validates: Requirements 5.4**

### Property 39: Mode Switch Performance

*For any* mode switch operation, the regenerated explanation should be returned within 2 seconds.

**Validates: Requirements 5.5**

### Property 40: Mode Switch Context Preservation

*For any* mode switch, the conversation history and context should be preserved and included in the regeneration request.

**Validates: Requirements 5.7**

### Property 41: Mode Explanation Caching

*For any* mode switch, if the user switches back to a previously used mode for the same explanation, the cached version should be returned if available.

**Validates: Requirements 5.8**

### Property 42: Voice Characteristics Consistency

*For any* audio generation request, the voice parameters (speed, tone) should be consistent with the selected mode across all audio generations in that mode.

**Validates: Requirements 5.15**

### Property 43: Framework Detection

*For any* project with a package.json file or import statements, the system should detect the primary framework being used.

**Validates: Requirements 6.13**

### Property 44: Similar Code Detection

*For any* code snippet, when querying for similar code in the codebase, the system should return matches with similarity scores above the threshold (default 0.7).

**Validates: Requirements 6.9**

### Property 45: Risk Category Counts

*For any* set of risks, the displayed count per category (security, performance, reliability) should accurately reflect the number of risks in each category.

**Validates: Requirements 7.3**

### Property 46: Risk Data Completeness

*For any* expanded risk, the display should include all required fields: code examples, best practices, and learn more links.

**Validates: Requirements 7.12**

### Property 47: Fix Application

*For any* risk with an "Apply Fix" action, clicking the button should modify the target file with the suggested fix.

**Validates: Requirements 7.8**

### Property 48: Fix Undo Support

*For any* applied fix, the system should support undoing the fix to restore the original code.

**Validates: Requirements 7.9**

### Property 49: Dismissal Persistence

*For any* dismissed risk with a reason, the dismissal should be stored and the risk should not appear in future scans of the same code.

**Validates: Requirements 7.16, 7.17**

### Property 50: Explanation Caching

*For any* explanation request, the cache key should be computed from code hash, mode, language, and issue type, and cached explanations should be returned in under 100ms with a 24-hour TTL.

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 51: Parallel Risk Analysis

*For any* code analysis, security, performance, and reliability analyses should execute concurrently, and results should stream as each completes.

**Validates: Requirements 8.5, 8.6**

### Property 52: Analysis Performance

*For any* 500-line file, the complete risk analysis should finish within 5 seconds.

**Validates: Requirements 8.8**

### Property 53: Incremental Analysis

*For any* code edit, when incremental analysis is enabled, only the changed lines and their dependencies should be re-analyzed, maintaining state from the previous analysis, and analysis time should be significantly reduced (target 70%) compared to full analysis.

**Validates: Requirements 8.9, 8.10, 8.11, 8.12**

### Property 54: Periodic Context Updates

*For any* open workspace, the Context Analyzer should run on workspace open and then update patterns every 30 minutes.

**Validates: Requirements 8.14**

### Property 55: Lazy Loading Order

*For any* explanation display, text content should load immediately, audio player should load only when play is clicked, and code examples should load only when their section is expanded.

**Validates: Requirements 8.17, 8.18, 8.19**

### Property 56: Load Time Optimization

*For any* explanation with lazy loading enabled, the initial load time should be at least 30% faster than loading all content upfront.

**Validates: Requirements 8.20**



## Error Handling

### 1. AI Service Failures

**Scenario**: AWS Bedrock API unavailable or rate limited

**Handling Strategy**:
```python
def enhance_risk_with_ai(code: str, risk: Dict, language: str, context: Dict) -> Dict:
    """
    Enhanced with retry logic and fallback
    """
    max_retries = 3
    retry_delay = 1  # seconds
    
    for attempt in range(max_retries):
        try:
            response = invoke_bedrock(prompt, timeout=5)
            return parse_ai_response(response)
            
        except BedRockThrottlingException as e:
            if attempt < max_retries - 1:
                time.sleep(retry_delay * (2 ** attempt))  # Exponential backoff
                continue
            else:
                logger.warning(f"Bedrock throttled after {max_retries} attempts: {e}")
                return get_fallback_suggestions(risk)
                
        except BedRockTimeoutException as e:
            logger.error(f"Bedrock timeout on attempt {attempt + 1}: {e}")
            if attempt < max_retries - 1:
                continue
            else:
                return get_fallback_suggestions(risk)
                
        except Exception as e:
            logger.error(f"Unexpected error calling Bedrock: {e}")
            return get_fallback_suggestions(risk)
    
    return get_fallback_suggestions(risk)

def get_fallback_suggestions(risk: Dict) -> Dict:
    """
    Return pattern-based suggestions when AI fails
    """
    return {
        'fixSuggestion': risk.get('fixSuggestion', 'Review and address this issue'),
        'codeExample': risk.get('codeExample', '# See documentation for examples'),
        'bestPractice': risk.get('bestPractice', 'Follow industry best practices'),
        'learnMore': risk.get('learnMore', 'https://owasp.org'),
        'ai_enhanced': False,
        'fallback_used': True
    }
```

### 2. Context Analyzer Failures

**Scenario**: Context Analyzer Lambda fails or returns incomplete data

**Handling Strategy**:
```python
def get_rag_context(project_id: str, code: str, language: str) -> Optional[Dict]:
    """
    Get RAG context with graceful degradation
    """
    try:
        response = lambda_client.invoke(
            FunctionName='context-analyzer',
            InvocationType='RequestResponse',
            Payload=json.dumps({
                'project_id': project_id,
                'query_type': 'similar_code',
                'code_snippet': code,
                'language': language
            }),
            Timeout=3  # 3 second timeout
        )
        
        context_data = json.loads(response['Payload'].read())
        
        # Validate response
        if not context_data.get('success'):
            logger.warning(f"Context Analyzer returned error: {context_data.get('error')}")
            return None
        
        return context_data
        
    except lambda_client.exceptions.TooManyRequestsException:
        logger.warning("Context Analyzer throttled, proceeding without RAG context")
        return None
        
    except Exception as e:
        logger.error(f"Error calling Context Analyzer: {e}")
        return None

# In explanation generation
rag_context = get_rag_context(project_id, code, language)
if rag_context is None:
    logger.info("Generating explanation without RAG context")
    # Continue with explanation generation using only code context
```

### 3. Invalid Explanation Responses

**Scenario**: Claude returns malformed or incomplete explanation

**Handling Strategy**:
```python
def validate_explanation(explanation: Dict, mode: str) -> Dict:
    """
    Comprehensive validation with specific error messages
    """
    errors = []
    
    # Required sections
    required_sections = ['problem', 'why_it_matters', 'solution', 'code_examples', 'best_practices']
    for section in required_sections:
        if section not in explanation or not explanation[section]:
            errors.append(f"Missing or empty section: {section}")
    
    # Code examples validation
    if 'code_examples' in explanation:
        for i, example in enumerate(explanation['code_examples']):
            if not example.get('after'):
                errors.append(f"Code example {i+1} missing 'after' code")
            
            # Syntax validation
            if example.get('after') and example.get('language'):
                if not validate_syntax(example['after'], example['language']):
                    errors.append(f"Code example {i+1} has syntax errors")
    
    # Best practices count
    if len(explanation.get('best_practices', [])) < 3:
        errors.append("Need at least 3 best practices")
    
    return {
        'valid': len(errors) == 0,
        'errors': errors
    }

def retry_with_corrections(original_prompt: str, validation_errors: List[str]) -> Dict:
    """
    Retry generation with validation errors as guidance
    """
    correction_prompt = original_prompt + f"""

IMPORTANT: The previous response had these issues:
{chr(10).join(f"- {error}" for error in validation_errors)}

Please regenerate ensuring all sections are complete and properly formatted.
"""
    
    try:
        response = invoke_bedrock(correction_prompt)
        explanation = parse_structured_response(response)
        
        # Validate again
        validation = validate_explanation(explanation, mode)
        if validation['valid']:
            return explanation
        else:
            # If still invalid, return error response
            logger.error(f"Explanation still invalid after retry: {validation['errors']}")
            return get_error_explanation()
            
    except Exception as e:
        logger.error(f"Error in retry: {e}")
        return get_error_explanation()

def get_error_explanation() -> Dict:
    """
    Return a minimal valid explanation when generation fails
    """
    return {
        'problem': 'Unable to generate detailed explanation',
        'why_it_matters': 'This issue should be reviewed manually',
        'solution': 'Please consult documentation or seek expert help',
        'code_examples': [{
            'title': 'Example unavailable',
            'after': '// See documentation',
            'language': 'text',
            'explanation': 'Code example could not be generated'
        }],
        'best_practices': [
            'Review relevant documentation',
            'Consult with team members',
            'Test thoroughly before deploying'
        ],
        'learn_more': ['https://developer.mozilla.org'],
        'error': True
    }
```

### 4. Audio Generation Failures

**Scenario**: Amazon Polly fails or returns invalid audio

**Handling Strategy**:
```python
def generate_audio(explanation: Dict, mode: str, language: str) -> Optional[str]:
    """
    Generate audio with fallback to text-only
    """
    try:
        # Convert explanation to speech text
        speech_text = format_for_speech(explanation, mode)
        
        # Get voice ID for mode and language
        voice_id = get_voice_id(mode, language)
        
        # Call Polly
        response = polly_client.synthesize_speech(
            Text=speech_text,
            OutputFormat='mp3',
            VoiceId=voice_id,
            Engine='neural',
            LanguageCode=get_language_code(language)
        )
        
        # Upload to S3
        audio_key = f"audio/{user_id}/{explanation_id}.mp3"
        s3_client.put_object(
            Bucket=AUDIO_BUCKET,
            Key=audio_key,
            Body=response['AudioStream'].read(),
            ContentType='audio/mpeg'
        )
        
        # Generate presigned URL
        audio_url = s3_client.generate_presigned_url(
            'get_object',
            Params={'Bucket': AUDIO_BUCKET, 'Key': audio_key},
            ExpiresIn=3600  # 1 hour
        )
        
        return audio_url
        
    except polly_client.exceptions.TextLengthExceededException:
        logger.warning("Text too long for Polly, splitting into chunks")
        return generate_audio_chunks(explanation, mode, language)
        
    except Exception as e:
        logger.error(f"Error generating audio: {e}")
        # Return None - UI will show text-only mode
        return None

def generate_audio_chunks(explanation: Dict, mode: str, language: str) -> Optional[str]:
    """
    Split long text into chunks and concatenate audio
    """
    try:
        speech_text = format_for_speech(explanation, mode)
        chunks = split_text_for_polly(speech_text, max_length=3000)
        
        audio_parts = []
        for chunk in chunks:
            response = polly_client.synthesize_speech(
                Text=chunk,
                OutputFormat='mp3',
                VoiceId=get_voice_id(mode, language),
                Engine='neural'
            )
            audio_parts.append(response['AudioStream'].read())
        
        # Concatenate audio parts
        combined_audio = concatenate_audio(audio_parts)
        
        # Upload combined audio
        audio_key = f"audio/{user_id}/{explanation_id}.mp3"
        s3_client.put_object(
            Bucket=AUDIO_BUCKET,
            Key=audio_key,
            Body=combined_audio,
            ContentType='audio/mpeg'
        )
        
        return generate_presigned_url(audio_key)
        
    except Exception as e:
        logger.error(f"Error generating chunked audio: {e}")
        return None
```

### 5. Cache Corruption

**Scenario**: Cached data is corrupted or invalid

**Handling Strategy**:
```python
def get_cached_explanation(cache_key: str) -> Optional[Dict]:
    """
    Retrieve cached explanation with validation
    """
    try:
        # Try DynamoDB first
        table = dynamodb.Table(EXPLANATIONS_TABLE)
        response = table.get_item(Key={'cache_key': cache_key})
        
        if 'Item' not in response:
            return None
        
        item = response['Item']
        
        # Check TTL
        if item.get('ttl', 0) < time.time():
            logger.info(f"Cache expired for key: {cache_key}")
            return None
        
        # Validate cached data structure
        if not validate_cached_explanation(item):
            logger.warning(f"Invalid cached data for key: {cache_key}, clearing cache")
            clear_cache_entry(cache_key)
            return None
        
        return item['explanation']
        
    except Exception as e:
        logger.error(f"Error retrieving cache: {e}")
        return None

def validate_cached_explanation(item: Dict) -> bool:
    """
    Validate cached explanation structure
    """
    required_fields = ['explanation', 'created_at', 'ttl']
    if not all(field in item for field in required_fields):
        return False
    
    explanation = item['explanation']
    required_sections = ['problem', 'why_it_matters', 'solution', 'code_examples', 'best_practices']
    if not all(section in explanation for section in required_sections):
        return False
    
    return True

def clear_cache_entry(cache_key: str):
    """
    Remove corrupted cache entry
    """
    try:
        table = dynamodb.Table(EXPLANATIONS_TABLE)
        table.delete_item(Key={'cache_key': cache_key})
        logger.info(f"Cleared corrupted cache entry: {cache_key}")
    except Exception as e:
        logger.error(f"Error clearing cache: {e}")
```

### 6. Signal Detection Edge Cases

**Scenario**: Incomplete or malformed session history data

**Handling Strategy**:
```python
def detect_signals(user_id: str, session_id: str, edit_event: Dict, session_history: Dict) -> Dict:
    """
    Robust signal detection with data validation
    """
    try:
        # Validate input data
        if not validate_session_history(session_history):
            logger.warning("Invalid session history, skipping signal detection")
            return {
                'success': True,
                'signal_triggered': False,
                'pattern_detected': 'none',
                'confidence': 0,
                'error': 'Invalid session history'
            }
        
        # Detect patterns with error handling
        signals = []
        
        try:
            repetitive_signal = detect_repetitive_edits(edit_event, session_history)
            if repetitive_signal:
                signals.append(repetitive_signal)
        except Exception as e:
            logger.error(f"Error in repetitive edit detection: {e}")
        
        try:
            switching_signal = detect_context_switching(edit_event, session_history)
            if switching_signal:
                signals.append(switching_signal)
        except Exception as e:
            logger.error(f"Error in context switching detection: {e}")
        
        # Continue with other detections...
        
        if signals:
            optimal_signal = select_optimal_signal(signals, user_id)
            should_trigger = should_trigger_intervention(optimal_signal, user_id)
            
            if should_trigger:
                store_signal(session_id, user_id, optimal_signal)
                return {
                    'success': True,
                    'signal_triggered': True,
                    'signal': optimal_signal,
                    'pattern_detected': optimal_signal['type'],
                    'confidence': optimal_signal['confidence']
                }
        
        return {
            'success': True,
            'signal_triggered': False,
            'pattern_detected': 'none',
            'confidence': 0
        }
        
    except Exception as e:
        logger.error(f"Unexpected error in signal detection: {e}")
        return {
            'success': False,
            'signal_triggered': False,
            'pattern_detected': 'error',
            'confidence': 0,
            'error': str(e)
        }

def validate_session_history(session_history: Dict) -> bool:
    """
    Validate session history structure
    """
    required_fields = ['recent_edits', 'file_switches', 'duration_ms']
    if not all(field in session_history for field in required_fields):
        return False
    
    # Validate recent_edits is a list
    if not isinstance(session_history.get('recent_edits'), list):
        return False
    
    # Validate duration_ms is a number
    if not isinstance(session_history.get('duration_ms'), (int, float)):
        return False
    
    return True
```

### Error Response Format

All Lambda functions return consistent error responses:

```typescript
interface ErrorResponse {
  success: false;
  error: string;
  error_code: string;
  details?: any;
  timestamp: string;
  request_id: string;
}

// Error codes
const ERROR_CODES = {
  AI_SERVICE_UNAVAILABLE: 'AI_SERVICE_UNAVAILABLE',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  CACHE_ERROR: 'CACHE_ERROR',
  CONTEXT_ANALYZER_FAILED: 'CONTEXT_ANALYZER_FAILED',
  AUDIO_GENERATION_FAILED: 'AUDIO_GENERATION_FAILED',
  INVALID_INPUT: 'INVALID_INPUT',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  TIMEOUT: 'TIMEOUT',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
};
```



## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests for comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, error conditions, and integration points
- **Property tests**: Verify universal properties across all inputs through randomization

Together, these approaches ensure both concrete bug detection and general correctness validation.

### Property-Based Testing Configuration

**Framework**: fast-check (JavaScript/TypeScript)

**Configuration**:
- Minimum 100 iterations per property test (due to randomization)
- Each property test must reference its design document property
- Tag format: `Feature: ai-help-system-enhancements, Property {number}: {property_text}`

**Example Property Test**:

```typescript
import fc from 'fast-check';

describe('Feature: ai-help-system-enhancements', () => {
  
  // Property 2: Circular Dependency Detection
  it('Property 2: For any set of files with circular dependencies, system detects them', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({
          path: fc.string(),
          imports: fc.array(fc.string())
        }), { minLength: 2, maxLength: 10 }),
        (files) => {
          // Create circular dependency
          if (files.length >= 2) {
            files[0].imports = [files[1].path];
            files[1].imports = [files[0].path];
          }
          
          const result = analyzeArchitecture(files);
          const circularDeps = result.architectural_insights.filter(
            insight => insight.type === 'circular_dependency'
          );
          
          // Should detect at least one circular dependency
          expect(circularDeps.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Property 8: Repetitive Edit Detection
  it('Property 8: For any sequence with 3+ similar edits to same line, detects repetitive pattern', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 10, maxLength: 100 }), // file path
        fc.integer({ min: 1, max: 1000 }), // line number
        fc.string({ minLength: 5, maxLength: 50 }), // edit content
        fc.integer({ min: 3, max: 10 }), // repetition count
        (filePath, lineNumber, content, repetitions) => {
          // Generate repetitive edits
          const edits = [];
          for (let i = 0; i < repetitions; i++) {
            edits.push({
              file_path: filePath,
              line_number: lineNumber,
              edit_type: 'modify',
              content: content + (i % 2 === 0 ? ' ' : ''), // Slight variation
              timestamp: new Date(Date.now() + i * 1000).toISOString()
            });
          }
          
          const sessionHistory = {
            recent_edits: edits,
            file_switches: [],
            duration_ms: repetitions * 1000
          };
          
          const result = detectRepetitiveEdits(edits[edits.length - 1], sessionHistory);
          
          // Should detect repetitive pattern
          expect(result).not.toBeNull();
          expect(result.type).toBe('repetitive_edit');
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Property 19: Structured Explanation Format
  it('Property 19: For any explanation, contains all required sections with proper format', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 20, maxLength: 500 }), // code
        fc.constantFrom('javascript', 'python', 'typescript', 'java'), // language
        fc.constantFrom('security', 'performance', 'reliability'), // issue_type
        fc.constantFrom('teacher', 'expert', 'simple'), // mode
        async (code, language, issueType, mode) => {
          const explanation = await generateExplanation({
            code,
            language,
            issue_type: issueType,
            mode,
            output_language: 'en'
          });
          
          // Verify all required sections exist
          expect(explanation).toHaveProperty('problem');
          expect(explanation).toHaveProperty('why_it_matters');
          expect(explanation).toHaveProperty('solution');
          expect(explanation).toHaveProperty('code_examples');
          expect(explanation).toHaveProperty('best_practices');
          
          // Verify code examples have language identifiers
          expect(explanation.code_examples).toBeInstanceOf(Array);
          explanation.code_examples.forEach(example => {
            expect(example).toHaveProperty('language');
            expect(example).toHaveProperty('after');
          });
          
          // Verify best practices is an array with at least 3 items
          expect(explanation.best_practices).toBeInstanceOf(Array);
          expect(explanation.best_practices.length).toBeGreaterThanOrEqual(3);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  // Property 50: Explanation Caching
  it('Property 50: For any explanation, cache key is correct and retrieval is fast', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 20, maxLength: 200 }), // code
        fc.constantFrom('teacher', 'expert', 'simple'), // mode
        fc.constantFrom('en', 'hi', 'ta', 'te'), // language
        fc.string({ minLength: 5, maxLength: 20 }), // issue_type
        async (code, mode, language, issueType) => {
          // Generate explanation (will be cached)
          const explanation1 = await generateExplanation({
            code,
            language,
            issue_type: issueType,
            mode,
            output_language: language
          });
          
          // Retrieve from cache
          const startTime = Date.now();
          const explanation2 = await generateExplanation({
            code,
            language,
            issue_type: issueType,
            mode,
            output_language: language
          });
          const retrievalTime = Date.now() - startTime;
          
          // Should be same explanation
          expect(explanation2).toEqual(explanation1);
          
          // Should be fast (< 100ms)
          expect(retrievalTime).toBeLessThan(100);
        }
      ),
      { numRuns: 100 }
    );
  });
  
});
```

### Unit Testing Strategy

**Framework**: Jest (JavaScript/TypeScript), pytest (Python)

**Test Categories**:

#### 1. Integration Tests

Test integration points between components:

```typescript
describe('Integration: Production Predictor + Context Analyzer', () => {
  it('should query Context Analyzer before generating explanation', async () => {
    const mockContextAnalyzer = jest.fn().mockResolvedValue({
      naming_conventions: { variables: 'camelCase' },
      framework: 'react'
    });
    
    const result = await analyzeProductionRisks(
      sampleCode,
      'javascript',
      'test.js',
      { project_id: 'test-project' }
    );
    
    expect(mockContextAnalyzer).toHaveBeenCalledWith({
      project_id: 'test-project',
      query_type: 'similar_code',
      code_snippet: sampleCode,
      language: 'javascript'
    });
  });
});
```

#### 2. Edge Case Tests

Test boundary conditions and edge cases:

```typescript
describe('Edge Cases: Signal Detection', () => {
  it('should handle empty session history gracefully', () => {
    const result = detectSignals('user1', 'session1', editEvent, {
      recent_edits: [],
      file_switches: [],
      duration_ms: 0
    });
    
    expect(result.success).toBe(true);
    expect(result.signal_triggered).toBe(false);
  });
  
  it('should handle malformed edit events', () => {
    const result = detectSignals('user1', 'session1', {
      // Missing required fields
      file_path: 'test.js'
    }, sessionHistory);
    
    expect(result.success).toBe(true);
    expect(result.error).toBeDefined();
  });
  
  it('should handle very long code (>10000 lines)', async () => {
    const longCode = 'const x = 1;\n'.repeat(10000);
    
    const result = await analyzeProductionRisks(
      longCode,
      'javascript',
      'large.js',
      {}
    );
    
    expect(result.success).toBe(true);
    expect(result.risks).toBeDefined();
  });
});
```

#### 3. Error Handling Tests

Test error scenarios and fallback behavior:

```typescript
describe('Error Handling: AI Service Failures', () => {
  it('should fallback to pattern-based suggestions when Bedrock fails', async () => {
    // Mock Bedrock failure
    mockBedrock.invokeModel.mockRejectedValue(new Error('Service unavailable'));
    
    const result = await enhanceRiskWithAI(code, risk, 'javascript', {});
    
    expect(result.fallback_used).toBe(true);
    expect(result.fixSuggestion).toBeDefined();
    expect(result.ai_enhanced).toBe(false);
  });
  
  it('should retry with exponential backoff on throttling', async () => {
    let callCount = 0;
    mockBedrock.invokeModel.mockImplementation(() => {
      callCount++;
      if (callCount < 3) {
        throw new ThrottlingException('Rate limit exceeded');
      }
      return Promise.resolve(mockResponse);
    });
    
    const result = await enhanceRiskWithAI(code, risk, 'javascript', {});
    
    expect(callCount).toBe(3);
    expect(result.ai_enhanced).toBe(true);
  });
});
```

#### 4. Performance Tests

Test performance requirements:

```typescript
describe('Performance: Response Times', () => {
  it('should return critical risks within 1 second', async () => {
    const startTime = Date.now();
    
    const result = await analyzeProductionRisks(
      sampleCode,
      'javascript',
      'test.js',
      { streaming: true }
    );
    
    const criticalRisks = result.risks.filter(r => r.severity === 'critical');
    const firstCriticalTime = Date.now() - startTime;
    
    expect(firstCriticalTime).toBeLessThan(1000);
  });
  
  it('should complete 500-line analysis in < 5 seconds', async () => {
    const code500Lines = generateCodeWithLines(500);
    
    const startTime = Date.now();
    const result = await analyzeProductionRisks(code500Lines, 'javascript', 'test.js', {});
    const duration = Date.now() - startTime;
    
    expect(duration).toBeLessThan(5000);
  });
  
  it('should regenerate explanation in < 2 seconds on mode switch', async () => {
    const explanation1 = await generateExplanation({
      code: sampleCode,
      mode: 'teacher',
      language: 'en'
    });
    
    const startTime = Date.now();
    const explanation2 = await generateExplanation({
      code: sampleCode,
      mode: 'expert',
      language: 'en'
    });
    const duration = Date.now() - startTime;
    
    expect(duration).toBeLessThan(2000);
  });
});
```

#### 5. Data Validation Tests

Test data structure and validation:

```typescript
describe('Validation: Explanation Structure', () => {
  it('should validate complete explanation structure', () => {
    const explanation = {
      problem: 'Test problem',
      why_it_matters: 'Test importance',
      solution: 'Test solution',
      code_examples: [{
        title: 'Example 1',
        after: 'const x = 1;',
        language: 'javascript',
        explanation: 'Test explanation'
      }],
      best_practices: ['Practice 1', 'Practice 2', 'Practice 3']
    };
    
    const validation = validateExplanation(explanation, 'teacher');
    
    expect(validation.valid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });
  
  it('should detect missing sections', () => {
    const incompleteExplanation = {
      problem: 'Test problem',
      // Missing other sections
    };
    
    const validation = validateExplanation(incompleteExplanation, 'teacher');
    
    expect(validation.valid).toBe(false);
    expect(validation.errors).toContain('Missing or empty section: why_it_matters');
  });
});
```

### Test Coverage Goals

- **Unit Test Coverage**: > 80% line coverage
- **Property Test Coverage**: All 56 correctness properties tested
- **Integration Test Coverage**: All Lambda-to-Lambda interactions tested
- **Error Scenario Coverage**: All error handling paths tested

### Continuous Testing

**Pre-commit**: Run unit tests and linting
**CI/CD Pipeline**: 
1. Run all unit tests
2. Run property-based tests (100 iterations)
3. Run integration tests
4. Run performance tests
5. Generate coverage report

**Performance Benchmarks**:
- Critical risk detection: < 1 second (P95)
- Full 500-line analysis: < 5 seconds (P95)
- Explanation generation: < 2 seconds (P95)
- Cache retrieval: < 100ms (P95)
- Mode switching: < 2 seconds (P95)

### Manual Testing Checklist

**UI/UX Testing**:
- [ ] Mode selector displays correctly with all three modes
- [ ] Risk cards expand/collapse smoothly
- [ ] Risk severity colors are distinct and accessible
- [ ] Audio player loads only when play is clicked
- [ ] Follow-up questions populate input field on click
- [ ] Bookmark icon appears and functions correctly
- [ ] Export to Markdown produces valid format
- [ ] Tooltips appear within 500ms on hover
- [ ] Loading indicators show during async operations
- [ ] Error messages are user-friendly and actionable

**Accessibility Testing**:
- [ ] All interactive elements are keyboard accessible
- [ ] Screen reader announces risk severity correctly
- [ ] Color contrast meets WCAG AA standards
- [ ] Focus indicators are visible
- [ ] Audio has text alternative

**Cross-Browser Testing**:
- [ ] VS Code extension works in VS Code 1.80+
- [ ] Web dashboard works in Chrome, Firefox, Safari, Edge

### Test Data Generation

**Generators for Property Tests**:

```typescript
// Risk generator
const riskGenerator = fc.record({
  risk_id: fc.uuid(),
  type: fc.constantFrom('security_vulnerability', 'performance_issue', 'reliability_risk'),
  category: fc.string({ minLength: 5, maxLength: 20 }),
  severity: fc.constantFrom('critical', 'high', 'medium', 'low'),
  title: fc.string({ minLength: 10, maxLength: 100 }),
  description: fc.string({ minLength: 20, maxLength: 200 }),
  file_path: fc.string({ minLength: 5, maxLength: 50 }),
  language: fc.constantFrom('javascript', 'python', 'typescript', 'java')
});

// Edit event generator
const editEventGenerator = fc.record({
  file_path: fc.string({ minLength: 5, maxLength: 50 }),
  line_number: fc.integer({ min: 1, max: 1000 }),
  edit_type: fc.constantFrom('insert', 'delete', 'modify'),
  content: fc.string({ minLength: 1, maxLength: 100 }),
  timestamp: fc.date().map(d => d.toISOString())
});

// Session history generator
const sessionHistoryGenerator = fc.record({
  recent_edits: fc.array(editEventGenerator, { minLength: 0, maxLength: 50 }),
  file_switches: fc.array(fc.record({
    file_path: fc.string(),
    timestamp: fc.date().map(d => d.toISOString())
  }), { minLength: 0, maxLength: 20 }),
  duration_ms: fc.integer({ min: 0, max: 3600000 }),
  lines_changed: fc.integer({ min: 0, max: 1000 })
});

// Code generator
const codeGenerator = fc.string({ minLength: 20, maxLength: 1000 });
```

### Mocking Strategy

**AWS Services**:
- Mock Bedrock responses with realistic AI-generated content
- Mock Polly responses with dummy audio URLs
- Mock DynamoDB with in-memory store
- Mock S3 with local file system

**External Dependencies**:
- Mock Context Analyzer Lambda with predefined patterns
- Mock VS Code API for extension testing
- Mock file system for file operations

### Test Environment Setup

```bash
# Install dependencies
npm install --save-dev jest @types/jest fast-check
npm install --save-dev aws-sdk-mock

# Run tests
npm test                    # All tests
npm run test:unit          # Unit tests only
npm run test:property      # Property tests only
npm run test:integration   # Integration tests only
npm run test:coverage      # With coverage report

# Python tests
pip install pytest pytest-cov hypothesis
pytest tests/              # All Python tests
pytest --cov=functions/    # With coverage
```

