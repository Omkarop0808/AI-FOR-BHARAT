# Design Document: Complete Extension Features

## Overview

CodePartner is an AI-powered VS Code extension that provides intelligent coding assistance through progressive signals, production failure prediction, multilingual voice explanations, and adaptive mentoring. This design document covers the complete implementation of all remaining features to make the extension production-ready for VS Code Marketplace.

### System Goals

- Provide real-time, non-intrusive coding assistance similar to CodeRabbit's approach
- Detect time-waste patterns and offer contextual guidance using AI
- Predict production failures before deployment with comprehensive security and performance analysis
- Deliver multilingual voice explanations tailored to Indian developers (Hindi, Tamil, Telugu, English)
- Adapt guidance based on developer skill level and learning progression
- Maintain high performance with sub-5-second response times for 95% of requests

### Key Features

1. **Signal Detection**: AI-powered time-waste pattern detection with adaptive intervention timing
2. **Production Risk Prediction**: Comprehensive security, performance, and reliability analysis
3. **Voice Explanations**: Multilingual audio explanations with cultural relevance
4. **Context Analysis**: Codebase pattern detection for consistency suggestions
5. **Session Analytics**: AI-powered retrospectives with actionable insights
6. **Adaptive Mentoring**: Skill-based guidance that evolves with developer growth
7. **Real-time Monitoring**: File watching with debouncing and activity tracking
8. **Production Readiness Score**: 0-100 score based on detected risks

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        VS Code Extension                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ File Monitor │  │ Time Tracker │  │  Signal UI   │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                  │                  │                   │
│         └──────────────────┴──────────────────┘                  │
│                            │                                      │
│                    ┌───────▼────────┐                            │
│                    │  Guardian API  │                            │
│                    │    Client      │                            │
│                    └───────┬────────┘                            │
└────────────────────────────┼─────────────────────────────────────┘
                             │
                             │ HTTPS/REST
                             │
┌────────────────────────────▼─────────────────────────────────────┐
│                      AWS API Gateway                              │
│                    (Cognito Auth + CORS)                          │
└────────────────────────────┬─────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│ Signal Detector│  │Production       │  │ Voice Explainer │
│    Lambda      │  │Predictor Lambda │  │     Lambda      │
└───────┬────────┘  └────────┬────────┘  └────────┬────────┘
        │                    │                     │
        │                    │                     │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│Context Analyzer│  │Session Analyzer │  │Adaptive Mentor  │
│    Lambda      │  │     Lambda      │  │     Lambda      │
└───────┬────────┘  └────────┬────────┘  └────────┬────────┘
        │                    │                     │
        └────────────────────┼─────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│  AWS Bedrock   │  │   Amazon Polly  │  │   DynamoDB      │
│ (Claude AI)    │  │  (Text-to-Speech│  │   (6 Tables)    │
└────────────────┘  └────────┬────────┘  └─────────────────┘
                             │
                    ┌────────▼────────┐
                    │   Amazon S3     │
                    │  (Audio Files)  │
                    └─────────────────┘
```

### Component Responsibilities

#### VS Code Extension Layer
- **File Monitor**: Watches file changes with 30-second debouncing, extracts code context
- **Time Tracker**: Tracks productive coding, debugging, idle, and stuck time
- **Signal UI**: Displays progressive signals with action buttons (Help, Dismiss, Remind Later)
- **Production Alert UI**: Shows risk alerts with severity-based styling
- **Audio Player**: Plays multilingual explanations with playback controls
- **Skill Progress View**: Visualizes skill progression with charts and milestones
- **Session Dashboard**: Real-time productivity metrics in sidebar
- **Guardian API Client**: Handles all backend communication with retry logic

#### AWS Lambda Functions
- **Signal Detector**: Analyzes coding patterns, detects time-waste, generates contextual messages
- **Production Predictor**: Detects security vulnerabilities, performance issues, reliability risks
- **Voice Explainer**: Generates AI explanations and converts to multilingual audio
- **Context Analyzer**: Scans codebase for patterns, naming conventions, architecture
- **Session Analyzer**: Generates retrospectives with AI insights and recommendations
- **Adaptive Mentor**: Tracks skill progression, adjusts guidance complexity

#### AWS Services
- **API Gateway**: REST API with Cognito authorization, CORS, rate limiting (100 req/sec, 200 burst)
- **Bedrock**: Claude AI for intelligent code analysis, explanations, insights
- **Polly**: Text-to-speech in Hindi (Aditi), English (Joanna), Tamil, Telugu
- **DynamoDB**: 6 tables for users, sessions, signals, risks, skills, context
- **S3**: Audio file storage with presigned URLs (7-day lifecycle)
- **Cognito**: User authentication with JWT tokens
- **CloudWatch**: Logging, metrics, alarms for error rates and latency
- **EventBridge**: Scheduled pattern analysis (hourly)

### Data Flow Patterns

#### 1. Signal Detection Flow
```
File Change → Debounce (30s) → Extract Context → Signal Detector Lambda
→ Bedrock Analysis → Store Signal (DynamoDB) → Display in Extension
```

#### 2. Production Risk Analysis Flow
```
Code Analysis Request → Production Predictor Lambda → Pattern Detection
→ Bedrock AI Analysis → Calculate Readiness Score → Store Risks (DynamoDB)
→ Display Alerts with Severity Styling
```

#### 3. Voice Explanation Flow
```
Explanation Request → Voice Explainer Lambda → Bedrock (Generate Text)
→ Polly (Text-to-Speech) → Store Audio (S3) → Generate Presigned URL
→ Stream to Extension Audio Player
```

#### 4. Session Retrospective Flow
```
Session End → Collect Session Data → Session Analyzer Lambda
→ Bedrock (Generate Insights) → Store Retrospective (DynamoDB)
→ Display in Webview Panel
```

## Components and Interfaces

### Lambda Function Interfaces

#### Signal Detector Lambda
**Endpoint**: `POST /analyze`

**Request**:
```json
{
  "user_id": "string",
  "session_id": "string",
  "code": "string",
  "language": "string",
  "time_spent": "number (seconds)",
  "context": {
    "skill_level": "beginner|intermediate|advanced",
    "description": "string",
    "file_path": "string",
    "function_name": "string"
  }
}
```

**Response**:
```json
{
  "success": true,
  "signals": [
    {
      "signal_id": "string",
      "type": "time_waste_alert|code_issue",
      "severity": "low|medium|high|critical",
      "message": "string",
      "suggestion": "string",
      "timestamp": "ISO8601",
      "intervention_timing": "number (seconds)"
    }
  ],
  "signals_count": "number",
  "timestamp": "ISO8601"
}
```

**Bedrock Integration**:
- Model: `anthropic.claude-3-sonnet-20240229-v1:0`
- Prompt Template: Contextual message generation based on skill level and code analysis
- Max Tokens: 200 for signal messages
- Temperature: 0.7 for creative but focused responses

**Efficiency Tracking Algorithm**:
```python
def calculate_intervention_timing(skill_level, time_spent, historical_data):
    base_threshold = 900  # 15 minutes
    
    # Adjust based on skill level
    if skill_level == "beginner":
        multiplier = 0.7  # Intervene sooner (10.5 min)
    elif skill_level == "intermediate":
        multiplier = 1.0  # Standard (15 min)
    else:  # advanced
        multiplier = 1.5  # Intervene later (22.5 min)
    
    # Adjust based on historical success rate
    if historical_data.get("signal_acceptance_rate", 0) < 0.3:
        multiplier *= 1.2  # Wait longer if signals often dismissed
    
    return base_threshold * multiplier
```

#### Production Predictor Lambda
**Endpoint**: `POST /predict`

**Request**:
```json
{
  "user_id": "string",
  "session_id": "string",
  "code": "string",
  "language": "string",
  "file_path": "string",
  "context": {
    "project_type": "string",
    "framework": "string"
  }
}
```

**Response**:
```json
{
  "success": true,
  "risks": [
    {
      "risk_id": "string",
      "type": "security_vulnerability|performance_issue|reliability_risk",
      "category": "sql_injection|xss|auth|n_plus_one|blocking_io|missing_error_handling|null_pointer",
      "severity": "critical|high|medium|low",
      "title": "string",
      "description": "string",
      "line": "number",
      "why_dangerous": "string",
      "fixSuggestion": "string",
      "codeExample": "string",
      "bestPractice": "string",
      "learnMore": "string (URL)",
      "detected_at": "ISO8601"
    }
  ],
  "production_readiness_score": "number (0-100)",
  "score_breakdown": {
    "security": "number (0-100)",
    "performance": "number (0-100)",
    "reliability": "number (0-100)"
  },
  "risk_count": "number",
  "critical_count": "number",
  "high_count": "number",
  "timestamp": "ISO8601"
}
```

**Production Readiness Score Calculation**:
```python
def calculate_readiness_score(risks):
    # Start with perfect score
    score = 100
    
    # Deduct points based on severity
    severity_weights = {
        "critical": 25,  # Each critical issue: -25 points
        "high": 15,      # Each high issue: -15 points
        "medium": 8,     # Each medium issue: -8 points
        "low": 3         # Each low issue: -3 points
    }
    
    for risk in risks:
        score -= severity_weights.get(risk["severity"], 0)
    
    # Ensure score stays in 0-100 range
    score = max(0, min(100, score))
    
    # Calculate category breakdown
    security_risks = [r for r in risks if r["type"] == "security_vulnerability"]
    performance_risks = [r for r in risks if r["type"] == "performance_issue"]
    reliability_risks = [r for r in risks if r["type"] == "reliability_risk"]
    
    return {
        "overall": score,
        "security": calculate_category_score(security_risks),
        "performance": calculate_category_score(performance_risks),
        "reliability": calculate_category_score(reliability_risks)
    }
```

**Vulnerability Detection Patterns**:
- **SQL Injection**: Regex patterns for string concatenation in SQL queries
- **XSS**: innerHTML, document.write, eval usage with user input
- **Hardcoded Secrets**: password, api_key, secret, token patterns
- **Auth Issues**: Missing authentication checks, weak password validation
- **N+1 Queries**: Database queries inside loops
- **Blocking I/O**: Synchronous HTTP requests without async/await
- **Missing Error Handling**: Risky operations without try-catch
- **Null Pointer Risks**: Method calls without null checks

#### Voice Explainer Lambda
**Endpoint**: `POST /explain`

**Request**:
```json
{
  "user_id": "string",
  "session_id": "string",
  "text": "string",
  "language": "hindi|tamil|telugu|english",
  "context": {
    "skill_level": "string",
    "topic": "string"
  }
}
```

**Response**:
```json
{
  "success": true,
  "text_explanation": "string (friendly, humanized explanation with code examples)",
  "audio_url": "string (presigned S3 URL)",
  "language": "string",
  "duration": "number (seconds)",
  "timestamp": "ISO8601"
}
```

**Text Explanation Format**:
The text explanation should be:
- Friendly and humanized like a teacher explaining
- Looking at code with examples
- Simple and good, like a software engineer explaining nicely
- Available immediately (not dependent on audio generation)
- Formatted with proper code blocks and syntax highlighting
- Include practical examples relevant to the issue

**Example Text Explanation**:
```
Hey! I see you're working with promises here. Let me explain what's happening:

The issue is that your promise might reject, but you haven't added a .catch() handler. 
This means if something goes wrong, your app could crash unexpectedly.

Here's what you should do:

```javascript
// Your current code:
fetch('/api/data')
  .then(response => response.json())
  .then(data => console.log(data))

// Better approach:
fetch('/api/data')
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => {
    console.error('Something went wrong:', error);
    // Handle the error gracefully
  })
```

Think of promises like ordering food online. Sometimes the delivery fails - you need 
a backup plan! The .catch() is your backup plan for when things go wrong.

This is important because in production, network requests fail all the time. Your users 
will see a much better experience if you handle errors properly.
```

**Polly Voice Mapping**:
```python
VOICE_CONFIG = {
    "hindi": {"voice": "Aditi", "engine": "standard", "language_code": "hi-IN"},
    "tamil": {"voice": "Aditi", "engine": "standard", "language_code": "ta-IN"},
    "telugu": {"voice": "Aditi", "engine": "standard", "language_code": "te-IN"},
    "english": {"voice": "Joanna", "engine": "neural", "language_code": "en-US"}
}
```

**Audio File Naming Convention**:
```
explanation_{language}_{session_id}_{timestamp_ms}.mp3
```

**S3 Lifecycle Policy**:
- Audio files automatically deleted after 7 days
- Presigned URLs valid for 1 hour
- CORS enabled for browser access

#### Context Analyzer Lambda
**Endpoint**: `GET /context/{projectId}`

**Response**:
```json
{
  "success": true,
  "project_id": "string",
  "patterns": {
    "naming_conventions": {
      "variables": "camelCase|snake_case|PascalCase",
      "functions": "camelCase|snake_case",
      "classes": "PascalCase",
      "files": "kebab-case|camelCase"
    },
    "state_management": "redux|context_api|mobx|zustand|none",
    "styling": "css_modules|styled_components|tailwind|sass|css",
    "testing": "jest|vitest|mocha|pytest|none",
    "component_patterns": [
      {
        "pattern_type": "string",
        "examples": ["string"],
        "frequency": "number"
      }
    ],
    "architecture": {
      "type": "mvc|mvvm|clean|layered",
      "layers": ["string"]
    }
  },
  "similar_code": [
    {
      "file_path": "string",
      "function_name": "string",
      "similarity_score": "number (0-1)",
      "description": "string"
    }
  ],
  "scan_stats": {
    "files_scanned": "number",
    "scan_duration_ms": "number",
    "last_updated": "ISO8601"
  }
}
```

**Pattern Detection Algorithm**:
```python
def detect_patterns(project_files):
    patterns = {
        "naming_conventions": analyze_naming(project_files),
        "state_management": detect_state_library(project_files),
        "styling": detect_styling_approach(project_files),
        "testing": detect_testing_framework(project_files),
        "component_patterns": extract_component_patterns(project_files),
        "architecture": infer_architecture(project_files)
    }
    return patterns

def detect_similar_code(new_code, existing_codebase):
    # Use AST-based similarity detection
    # Calculate Levenshtein distance for function bodies
    # Return matches with similarity > 0.7
    pass
```

#### Session Analyzer Lambda
**Endpoint**: `POST /session/retrospective`

**Request**:
```json
{
  "user_id": "string",
  "session_id": "string",
  "session_data": {
    "start_time": "ISO8601",
    "end_time": "ISO8601",
    "duration_ms": "number",
    "productive_time_ms": "number",
    "debugging_time_ms": "number",
    "stuck_time_ms": "number",
    "idle_time_ms": "number",
    "file_changes": "number",
    "signals_received": "number",
    "signals_accepted": "number",
    "risks_detected": "number",
    "risks_fixed": "number"
  }
}
```

**Response**:
```json
{
  "success": true,
  "retrospective": {
    "summary": {
      "duration": "string (formatted)",
      "productivity_score": "number (0-100)",
      "focus_score": "number (0-100)",
      "efficiency_score": "number (0-100)"
    },
    "time_allocation": {
      "productive": "number (percentage)",
      "debugging": "number (percentage)",
      "stuck": "number (percentage)",
      "idle": "number (percentage)"
    },
    "achievements": [
      {
        "title": "string",
        "description": "string",
        "icon": "string (emoji)"
      }
    ],
    "improvement_areas": [
      {
        "area": "string",
        "description": "string",
        "priority": "high|medium|low"
      }
    ],
    "recommendations": [
      {
        "title": "string",
        "description": "string",
        "resources": ["string (URLs)"]
      }
    ],
    "habit_patterns": [
      {
        "pattern": "string",
        "frequency": "string",
        "impact": "positive|negative|neutral"
      }
    ],
    "growth_metrics": {
      "debugging_speed": {
        "current": "number",
        "previous": "number",
        "trend": "improving|declining|stable",
        "stars": "number (1-5)"
      },
      "code_quality": {
        "current": "number",
        "previous": "number",
        "trend": "string",
        "stars": "number (1-5)"
      }
    }
  }
}
```

#### Adaptive Mentor Lambda
**Endpoint**: `GET /progress/{userId}`

**Response**:
```json
{
  "success": true,
  "user_id": "string",
  "skill_levels": {
    "debugging": {
      "level": "beginner|intermediate|advanced",
      "score": "number (0-100)",
      "progress_to_next": "number (0-100)",
      "stars": "number (1-5)"
    },
    "architecture": {
      "level": "string",
      "score": "number",
      "progress_to_next": "number",
      "stars": "number"
    },
    "best_practices": {
      "level": "string",
      "score": "number",
      "progress_to_next": "number",
      "stars": "number"
    }
  },
  "milestones": [
    {
      "milestone_id": "string",
      "title": "string",
      "description": "string",
      "achieved": "boolean",
      "achieved_at": "ISO8601 (if achieved)"
    }
  ],
  "next_challenges": [
    {
      "challenge_id": "string",
      "title": "string",
      "description": "string",
      "difficulty": "easy|medium|hard",
      "estimated_time": "string"
    }
  ],
  "learning_path": {
    "current_focus": "string",
    "recommended_topics": ["string"],
    "resources": [
      {
        "title": "string",
        "url": "string",
        "type": "article|video|course"
      }
    ]
  },
  "guidance_level": "basic_syntax|intermediate_patterns|advanced_architecture"
}
```

**Skill Evaluation Algorithm**:
```python
def evaluate_skill_level(user_history):
    # Multi-dimensional evaluation
    dimensions = {
        "debugging": evaluate_debugging_skill(user_history),
        "architecture": evaluate_architecture_skill(user_history),
        "best_practices": evaluate_best_practices(user_history)
    }
    
    for dimension, data in dimensions.items():
        # Calculate score based on:
        # - Problem-solving speed (faster over time = improvement)
        # - Error reduction (fewer basic errors = mastery)
        # - Code quality metrics (better patterns = advanced)
        # - Concept application (correct usage = understanding)
        
        score = calculate_dimension_score(data)
        level = classify_skill_level(score)
        dimensions[dimension] = {
            "level": level,
            "score": score,
            "progress_to_next": calculate_progress(score, level)
        }
    
    return dimensions
```

#### Feedback Lambda
**Endpoint**: `POST /feedback`

**Request**:
```json
{
  "user_id": "string",
  "session_id": "string",
  "feedback_type": "signal|risk_alert|explanation|retrospective|session",
  "rating": "positive|negative|neutral",
  "quick_feedback": "thumbs_up|thumbs_down",
  "detailed_feedback": "string (optional)",
  "context": {
    "feature_id": "string",
    "feature_type": "string",
    "timestamp": "ISO8601"
  }
}
```

**Response**:
```json
{
  "success": true,
  "feedback_id": "string",
  "message": "Thank you for your feedback!",
  "timestamp": "ISO8601"
}
```

**Feedback Storage Schema**:
```
Table Name: CodePartner-Feedback-{Environment}
Partition Key: user_id (String)
Sort Key: feedback_id (String)

Attributes:
- user_id: String
- feedback_id: String (UUID)
- session_id: String
- feedback_type: String (signal|risk_alert|explanation|retrospective|session)
- rating: String (positive|negative|neutral)
- quick_feedback: String (thumbs_up|thumbs_down)
- detailed_feedback: String (optional)
- context: Map {
    feature_id: String,
    feature_type: String,
    timestamp: String (ISO8601)
  }
- is_valid: Boolean (flagged for system improvement)
- created_at: String (ISO8601)
- processed: Boolean
```

**Feedback Analysis**:
```python
def analyze_feedback(feedback_data):
    # Categorize feedback
    if feedback_data['rating'] == 'positive' and feedback_data.get('detailed_feedback'):
        # Valid positive feedback - identify what worked well
        is_valid = True
        insights = extract_positive_insights(feedback_data)
    elif feedback_data['rating'] == 'negative' and feedback_data.get('detailed_feedback'):
        # Valid negative feedback - identify improvement areas
        is_valid = True
        insights = extract_improvement_areas(feedback_data)
    else:
        # Quick feedback only - less actionable
        is_valid = False
        insights = None
    
    return {
        'is_valid': is_valid,
        'insights': insights,
        'requires_review': feedback_data['rating'] == 'negative'
    }
```

#### Session Management Design

**Session States**:
- **Inactive**: No session running, "Start Session" button visible
- **Active**: Session running, tracking enabled, "End Session" button visible
- **Paused**: Session paused, tracking disabled, "Resume Session" button visible
- **Ended**: Session completed, retrospective generated

**Session Controls UI**:
```typescript
class SessionManager {
  private sessionState: 'inactive' | 'active' | 'paused' | 'ended';
  private sessionId: string | null;
  private statusBarItem: vscode.StatusBarItem;
  
  constructor() {
    this.sessionState = 'inactive';
    this.createStatusBarItem();
  }
  
  private createStatusBarItem() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Left,
      100
    );
    this.updateStatusBar();
    this.statusBarItem.show();
  }
  
  private updateStatusBar() {
    switch (this.sessionState) {
      case 'inactive':
        this.statusBarItem.text = '$(play) Start Session';
        this.statusBarItem.command = 'codepartner.startSession';
        this.statusBarItem.tooltip = 'Click to start coding session';
        break;
      case 'active':
        this.statusBarItem.text = '$(stop) End Session';
        this.statusBarItem.command = 'codepartner.endSession';
        this.statusBarItem.tooltip = 'Click to end session and view retrospective';
        break;
      case 'paused':
        this.statusBarItem.text = '$(debug-continue) Resume Session';
        this.statusBarItem.command = 'codepartner.resumeSession';
        this.statusBarItem.tooltip = 'Click to resume session';
        break;
    }
  }
  
  async startSession() {
    if (this.sessionState !== 'inactive') {
      vscode.window.showWarningMessage('A session is already active');
      return;
    }
    
    this.sessionId = await this.createNewSession();
    this.sessionState = 'active';
    this.updateStatusBar();
    
    // Start tracking
    this.timeTracker.startSession();
    this.fileMonitor.start();
    
    vscode.window.showInformationMessage('Session started! CodePartner is now tracking your progress.');
  }
  
  async endSession() {
    if (this.sessionState !== 'active') {
      return;
    }
    
    // Confirm if significant work was done
    const sessionDuration = this.timeTracker.getSessionDuration();
    if (sessionDuration > 600000) { // 10 minutes
      const confirm = await vscode.window.showWarningMessage(
        'End this session? Your retrospective will be generated.',
        'End Session',
        'Cancel'
      );
      if (confirm !== 'End Session') {
        return;
      }
    }
    
    // Stop tracking
    this.timeTracker.stopSession();
    this.fileMonitor.stop();
    
    // Send session data to backend
    await this.sendSessionData();
    
    // Generate retrospective
    await this.showRetrospective();
    
    this.sessionState = 'ended';
    this.sessionId = null;
    this.sessionState = 'inactive';
    this.updateStatusBar();
  }
  
  async handleWindowClose() {
    if (this.sessionState === 'active') {
      // Auto-end session on window close
      await this.saveSessionData();
      await this.sendSessionData();
    }
  }
}
```

**Window Close Handler**:
```typescript
// Register window close handler
vscode.workspace.onWillSaveTextDocument(() => {
  if (sessionManager.isActive()) {
    sessionManager.saveSessionData();
  }
});

// Handle VS Code close
context.subscriptions.push(
  vscode.workspace.onDidChangeConfiguration(() => {
    // Save session data periodically
    sessionManager.saveSessionData();
  })
);

// Deactivation handler
export function deactivate() {
  // Auto-end session when extension deactivates
  if (sessionManager.isActive()) {
    sessionManager.handleWindowClose();
  }
}
```

### Extension Components

#### File Monitor Service
```typescript
class FileMonitor {
  private watcher: vscode.FileSystemWatcher;
  private debounceTimer: NodeJS.Timeout;
  private readonly DEBOUNCE_DELAY = 30000; // 30 seconds
  
  start() {
    // Watch all code files
    this.watcher = vscode.workspace.createFileSystemWatcher('**/*.{js,ts,py,java,go}');
    
    this.watcher.onDidChange((uri) => {
      this.handleFileChange(uri);
    });
  }
  
  private handleFileChange(uri: vscode.Uri) {
    // Clear existing timer
    clearTimeout(this.debounceTimer);
    
    // Set new timer
    this.debounceTimer = setTimeout(() => {
      this.processFileChange(uri);
    }, this.DEBOUNCE_DELAY);
  }
  
  private async processFileChange(uri: vscode.Uri) {
    const document = await vscode.workspace.openTextDocument(uri);
    const code = document.getText();
    const language = document.languageId;
    
    // Extract context
    const context = this.extractContext(document);
    
    // Send to backend for analysis
    await this.guardianAPI.analyzeCode(code, language, context);
  }
  
  private extractContext(document: vscode.TextDocument) {
    // Extract function names, class names, line numbers
    // Use VS Code's symbol provider
    return {
      file_path: document.fileName,
      function_name: this.getCurrentFunction(document),
      line_number: this.getCurrentLine(document)
    };
  }
}
```

#### Time Tracker Service
```typescript
class TimeTracker {
  private sessionStartTime: number;
  private productiveTime: number = 0;
  private debuggingTime: number = 0;
  private stuckTime: number = 0;
  private idleTime: number = 0;
  private lastActivityTime: number;
  private currentState: 'productive' | 'debugging' | 'stuck' | 'idle';
  
  startSession() {
    this.sessionStartTime = Date.now();
    this.lastActivityTime = Date.now();
    this.currentState = 'productive';
    
    // Monitor activity
    this.startActivityMonitoring();
  }
  
  private startActivityMonitoring() {
    // Track typing activity
    vscode.workspace.onDidChangeTextDocument(() => {
      this.recordActivity('productive');
    });
    
    // Track debugging
    vscode.debug.onDidStartDebugSession(() => {
      this.recordActivity('debugging');
    });
    
    // Detect stuck state (no activity for 5 minutes on same issue)
    setInterval(() => {
      this.checkStuckState();
    }, 60000); // Check every minute
  }
  
  private recordActivity(state: string) {
    const now = Date.now();
    const elapsed = now - this.lastActivityTime;
    
    // Update time for previous state
    this.updateStateTime(this.currentState, elapsed);
    
    // Switch to new state
    this.currentState = state as any;
    this.lastActivityTime = now;
  }
}
```

#### Audio Player Component
```typescript
class AudioPlayer {
  private audio: HTMLAudioElement;
  private currentLanguage: string;
  private audioCache: Map<string, string> = new Map();
  private textExplanation: string;
  
  async playExplanation(text: string, language: string) {
    // Display text explanation immediately
    this.textExplanation = text;
    this.displayTextExplanation();
    
    // Check cache first for audio
    const cacheKey = `${text}_${language}`;
    let audioUrl = this.audioCache.get(cacheKey);
    
    if (!audioUrl) {
      // Request audio from backend (async, non-blocking)
      this.requestAudio(text, language).then(response => {
        audioUrl = response.audio_url;
        this.audioCache.set(cacheKey, audioUrl);
        this.enableAudioControls();
      }).catch(error => {
        // Audio failed, but text is already visible
        this.showAudioError('Audio unavailable, but you can read the explanation above');
      });
    } else {
      // Play cached audio
      this.audio = new Audio(audioUrl);
      this.audio.play();
      this.updatePlaybackUI();
    }
  }
  
  private displayTextExplanation() {
    // Display text in a readable format with code highlighting
    const textContainer = document.getElementById('text-explanation');
    textContainer.innerHTML = this.formatTextExplanation(this.textExplanation);
    textContainer.style.display = 'block';
  }
  
  private formatTextExplanation(text: string): string {
    // Format text with code blocks, syntax highlighting, and proper styling
    // Convert markdown-style code blocks to HTML with syntax highlighting
    return marked.parse(text, {
      highlight: (code, lang) => {
        return hljs.highlight(code, { language: lang }).value;
      }
    });
  }
  
  switchLanguage(newLanguage: string) {
    // Switch language without re-requesting
    // Use cached audio if available
    const currentText = this.getCurrentText();
    const cacheKey = `${currentText}_${newLanguage}`;
    
    if (this.audioCache.has(cacheKey)) {
      this.playExplanation(currentText, newLanguage);
    } else {
      // Request new audio
      this.requestAudio(currentText, newLanguage);
    }
  }
  
  renderUI() {
    return `
      <div class="explanation-container">
        <!-- Text explanation displayed first -->
        <div id="text-explanation" class="text-explanation">
          <!-- Friendly, humanized explanation with code examples -->
        </div>
        
        <!-- Audio player below text -->
        <div class="audio-player">
          <div class="audio-header">
            <span class="audio-label">🔊 Listen to explanation:</span>
            <select id="language-selector">
              <option value="english">English</option>
              <option value="hindi">हिंदी (Hindi)</option>
              <option value="tamil">தமிழ் (Tamil)</option>
              <option value="telugu">తెలుగు (Telugu)</option>
            </select>
          </div>
          <div class="audio-controls">
            <button id="play-btn">▶️ Play</button>
            <button id="pause-btn">⏸️ Pause</button>
            <button id="replay-btn">🔄 Replay</button>
          </div>
          <div class="progress-bar">
            <div class="progress-fill"></div>
          </div>
          <span class="time-display">0:00 / 0:00</span>
          <div id="audio-error" class="audio-error" style="display: none;"></div>
        </div>
        
        <!-- Feedback section -->
        <div class="feedback-section">
          <span class="feedback-label">Was this explanation helpful?</span>
          <button class="feedback-btn thumbs-up" data-feedback="thumbs_up">👍</button>
          <button class="feedback-btn thumbs-down" data-feedback="thumbs_down">👎</button>
        </div>
      </div>
    `;
  }
}
```

## Data Models

### DynamoDB Table Schemas

#### Users Table
```
Table Name: CodePartner-Users-{Environment}
Partition Key: user_id (String)
GSI: email-index (email as partition key)

Attributes:
- user_id: String (UUID)
- email: String
- name: String
- preferred_language: String (hindi|tamil|telugu|english)
- skill_level: String (beginner|intermediate|advanced)
- created_at: String (ISO8601)
- last_active: String (ISO8601)
- settings: Map {
    signal_threshold: Number,
    auto_start_session: Boolean,
    notification_preferences: Map
  }
```

#### Sessions Table
```
Table Name: CodePartner-Sessions-{Environment}
Partition Key: user_id (String)
Sort Key: session_id (String)
GSI: start-time-index (user_id as partition, start_time as sort)

Attributes:
- user_id: String
- session_id: String (UUID)
- start_time: String (ISO8601)
- end_time: String (ISO8601)
- duration_ms: Number
- productive_time_ms: Number
- debugging_time_ms: Number
- stuck_time_ms: Number
- idle_time_ms: Number
- file_changes: Number
- signals_received: Number
- signals_accepted: Number
- risks_detected: Number
- risks_fixed: Number
- productivity_score: Number (0-100)
- patterns: List [
    {
      type: String,
      description: String,
      count: Number,
      duration_ms: Number
    }
  ]
- retrospective_generated: Boolean
```

#### Signals Table
```
Table Name: CodePartner-Signals-{Environment}
Partition Key: session_id (String)
Sort Key: signal_id (String)

Attributes:
- session_id: String
- signal_id: String (UUID)
- user_id: String
- type: String (time_waste_alert|code_issue|contextual_hint)
- severity: String (low|medium|high|critical)
- message: String
- suggestion: String
- timestamp: String (ISO8601)
- user_response: String (pending|accepted|dismissed|remind_later)
- response_time_ms: Number
- context: Map {
    file_path: String,
    function_name: String,
    line_number: Number,
    code_snippet: String
  }
- intervention_timing: Number (seconds)
```

#### Risks Table
```
Table Name: CodePartner-ProductionRisks-{Environment}
Partition Key: user_id (String)
Sort Key: risk_id (String)

Attributes:
- user_id: String
- risk_id: String (UUID)
- session_id: String
- type: String (security_vulnerability|performance_issue|reliability_risk)
- category: String (sql_injection|xss|auth|n_plus_one|blocking_io|missing_error_handling|null_pointer)
- severity: String (critical|high|medium|low)
- title: String
- description: String
- file_path: String
- line: Number
- language: String
- why_dangerous: String
- fixSuggestion: String
- codeExample: String
- bestPractice: String
- learnMore: String (URL)
- detected_at: String (ISO8601)
- status: String (pending|acknowledged|fixed|false_positive)
- fixed_at: String (ISO8601, optional)
```

#### Skills Table
```
Table Name: CodePartner-Skills-{Environment}
Partition Key: user_id (String)
Sort Key: skill_area (String)

Attributes:
- user_id: String
- skill_area: String (debugging|architecture|best_practices)
- level: String (beginner|intermediate|advanced)
- score: Number (0-100)
- progress_to_next: Number (0-100)
- stars: Number (1-5)
- history: List [
    {
      timestamp: String (ISO8601),
      score: Number,
      event: String (milestone_achieved|skill_improved|challenge_completed)
    }
  ]
- problem_solving_speed_ms: Number (average)
- error_reduction_rate: Number (percentage)
- code_quality_score: Number (0-100)
- concept_mastery: Map {
    async_programming: Number (0-100),
    error_handling: Number (0-100),
    security: Number (0-100),
    performance: Number (0-100)
  }
- last_updated: String (ISO8601)
```

#### Context Table
```
Table Name: CodePartner-Context-{Environment}
Partition Key: project_id (String)
Sort Key: context_type (String)

Attributes:
- project_id: String (hash of project path)
- context_type: String (naming|state_management|styling|testing|architecture|patterns)
- data: Map {
    # For naming conventions:
    variables: String (camelCase|snake_case|PascalCase),
    functions: String,
    classes: String,
    files: String,
    
    # For state management:
    library: String (redux|context_api|mobx|zustand),
    patterns: List,
    
    # For styling:
    approach: String (css_modules|styled_components|tailwind),
    
    # For testing:
    framework: String (jest|vitest|mocha|pytest),
    coverage: Number,
    
    # For architecture:
    type: String (mvc|mvvm|clean|layered),
    layers: List,
    
    # For patterns:
    component_patterns: List [
      {
        pattern_type: String,
        examples: List,
        frequency: Number
      }
    ]
  }
- similar_code: List [
    {
      file_path: String,
      function_name: String,
      similarity_score: Number (0-1),
      description: String
    }
  ]
- scan_stats: Map {
    files_scanned: Number,
    scan_duration_ms: Number,
    last_updated: String (ISO8601)
  }
```

## API Design

### REST API Endpoints

All endpoints are prefixed with the API Gateway base URL:
`https://{api-id}.execute-api.ap-south-1.amazonaws.com/dev`

#### Authentication
All requests require JWT token in Authorization header:
```
Authorization: Bearer {jwt_token}
```

#### Endpoints Summary

| Method | Endpoint | Lambda | Purpose |
|--------|----------|--------|---------|
| POST | /analyze | Signal Detector | Analyze code patterns and detect time-waste |
| POST | /predict | Production Predictor | Detect production risks and calculate readiness score |
| POST | /explain | Voice Explainer | Generate multilingual audio explanations |
| GET | /context/{projectId} | Context Analyzer | Get codebase patterns and context |
| POST | /session/retrospective | Session Analyzer | Generate session retrospective |
| GET | /progress/{userId} | Adaptive Mentor | Get skill progression and learning path |

### Error Response Format

All errors follow consistent format:
```json
{
  "error": "string (error type)",
  "message": "string (user-friendly message)",
  "details": "string (technical details, optional)",
  "timestamp": "ISO8601",
  "request_id": "string (for tracking)"
}
```

### Rate Limiting

API Gateway configuration:
- **Steady-state rate**: 100 requests per second
- **Burst capacity**: 200 requests
- **Per-user quota**: 10,000 requests per day

Rate limit headers in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1234567890
```

## UI/UX Design

### Signal Display Component

**Visual Design**:
```
┌─────────────────────────────────────────────────────────┐
│ 🔄 Time Alert                                    [×]    │
├─────────────────────────────────────────────────────────┤
│ You've been working on this debugging task for 15      │
│ minutes. I notice you're trying similar approaches.    │
│ Would you like some debugging tips?                    │
│                                                         │
│ [💡 Click for Help]  [Dismiss]  [⏰ Remind Later]     │
└─────────────────────────────────────────────────────────┘
```

**Styling**:
- Background: Semi-transparent overlay (rgba(0, 0, 0, 0.8))
- Border: 2px solid based on severity (blue=low, yellow=medium, orange=high, red=critical)
- Animation: Slide in from right, fade out on dismiss
- Position: Bottom-right corner, non-blocking
- Auto-dismiss: After 30 seconds if no interaction

### Production Risk Alert Component

**Visual Design**:
```
┌─────────────────────────────────────────────────────────┐
│ 🚨 CRITICAL: SQL Injection Vulnerability        [×]    │
├─────────────────────────────────────────────────────────┤
│ File: auth.js, Line 42                                 │
│                                                         │
│ Why Dangerous:                                         │
│ Attackers can inject malicious SQL commands to access │
│ ALL database records, delete data, or bypass auth.    │
│                                                         │
│ Fix Suggestion:                                        │
│ Use parameterized queries instead of string concat.   │
│                                                         │
│ ❌ BAD:                                                │
│ const query = "SELECT * FROM users WHERE id = " + id; │
│                                                         │
│ ✅ GOOD:                                               │
│ const query = "SELECT * FROM users WHERE id = ?";     │
│ db.query(query, [id]);                                │
│                                                         │
│ [📚 Learn More]  [✓ Mark Fixed]  [Dismiss]           │
└─────────────────────────────────────────────────────────┘
```

**Severity-Based Styling**:
- **Critical**: Red background (#ff4444), white text, pulsing animation
- **High**: Orange background (#ff8800), white text
- **Medium**: Yellow background (#ffcc00), dark text
- **Low**: Blue background (#4488ff), white text

### Production Readiness Score Display

**Visual Design**:
```
┌─────────────────────────────────────────────────────────┐
│ Production Readiness Score                             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│                    ⚠️  68                              │
│                                                         │
│ ████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│                                                         │
│ Breakdown:                                             │
│ 🔒 Security:      45/100  ████████░░░░░░░░░░░░░░░░░░  │
│ ⚡ Performance:   85/100  █████████████████░░░░░░░░░  │
│ 🛡️  Reliability:  75/100  ███████████████░░░░░░░░░░░  │
│                                                         │
│ Issues Found:                                          │
│ • 2 Critical (Security)                                │
│ • 1 High (Reliability)                                 │
│ • 3 Medium (Performance)                               │
│                                                         │
│ [View Details]  [Fix Issues]                          │
└─────────────────────────────────────────────────────────┘
```

**Score Indicators**:
- **90-100**: ✅ Green, "Ready for Production"
- **70-89**: ⚠️ Yellow, "Review Recommended"
- **Below 70**: 🚨 Red, "Not Ready - Fix Critical Issues"

### Skill Progress View

**Sidebar Panel Design**:
```
┌─────────────────────────────────────────────────────────┐
│ 📊 Your Skill Progress                                 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ 🐛 Debugging                                           │
│ ⭐⭐⭐⭐☆ Intermediate                                  │
│ ████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ 65% to Advanced                                        │
│                                                         │
│ 🏗️ Architecture                                        │
│ ⭐⭐☆☆☆ Beginner                                       │
│ ████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ 40% to Intermediate                                    │
│                                                         │
│ ✨ Best Practices                                      │
│ ⭐⭐⭐☆☆ Intermediate                                   │
│ ████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ 50% to Advanced                                        │
│                                                         │
│ 🎯 Next Milestone:                                     │
│ Master async/await patterns (3 challenges left)       │
│                                                         │
│ 🏆 Recent Achievements:                                │
│ • Reduced syntax errors by 40%                        │
│ • Completed 10 debugging challenges                   │
│ • Improved code quality score to 75                   │
│                                                         │
│ [View Learning Path]  [Take Challenge]                │
└─────────────────────────────────────────────────────────┘
```

### Session Dashboard (Real-time)

**Status Bar Item**:
```
CodePartner: 1h 23m | 85% Productive | 2 Signals
```

**Sidebar Panel**:
```
┌─────────────────────────────────────────────────────────┐
│ ⏱️ Current Session                                     │
├─────────────────────────────────────────────────────────┤
│ Duration: 1h 23m                                       │
│ Started: 2:30 PM                                       │
│                                                         │
│ Time Allocation:                                       │
│ 🟢 Productive:  70m (85%)  ████████████████████░░░░░  │
│ 🔵 Debugging:   10m (12%)  ███░░░░░░░░░░░░░░░░░░░░░░  │
│ 🟡 Stuck:        2m (2%)   ░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ ⚪ Idle:         1m (1%)   ░░░░░░░░░░░░░░░░░░░░░░░░░  │
│                                                         │
│ Activity:                                              │
│ • Files changed: 8                                     │
│ • Signals received: 2                                  │
│ • Risks detected: 3                                    │
│ • Risks fixed: 1                                       │
│                                                         │
│ [End Session]  [View Retrospective]                   │
└─────────────────────────────────────────────────────────┘
```

## Integration Patterns

### Extension-to-Backend Communication

**Guardian API Client**:
```typescript
class GuardianAPI {
  private baseUrl: string;
  private authToken: string;
  private retryConfig = {
    maxRetries: 3,
    backoffMultiplier: 2,
    initialDelay: 1000
  };
  
  async analyzeCode(code: string, language: string, context: any): Promise<any> {
    return this.requestWithRetry('POST', '/analyze', {
      user_id: this.getUserId(),
      session_id: this.getSessionId(),
      code,
      language,
      time_spent: this.getTimeSpent(),
      context
    });
  }
  
  private async requestWithRetry(method: string, endpoint: string, body: any, retries = 0): Promise<any> {
    try {
      const response = await axios({
        method,
        url: `${this.baseUrl}${endpoint}`,
        headers: {
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json'
        },
        data: body,
        timeout: 10000 // 10 second timeout
      });
      
      return response.data;
      
    } catch (error) {
      // Check if error is retryable (network error, 5xx, timeout)
      if (this.isRetryable(error) && retries < this.retryConfig.maxRetries) {
        const delay = this.retryConfig.initialDelay * Math.pow(this.retryConfig.backoffMultiplier, retries);
        await this.sleep(delay);
        return this.requestWithRetry(method, endpoint, body, retries + 1);
      }
      
      // Handle non-retryable errors
      this.handleError(error);
      throw error;
    }
  }
  
  private isRetryable(error: any): boolean {
    // Retry on network errors, timeouts, and 5xx errors
    return (
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT' ||
      !error.response ||
      (error.response.status >= 500 && error.response.status < 600)
    );
  }
  
  private handleError(error: any) {
    if (error.response?.status === 401) {
      // Token expired, trigger re-authentication
      this.triggerReauth();
    } else if (error.response?.status === 429) {
      // Rate limited
      vscode.window.showWarningMessage('Rate limit exceeded. Please wait a moment.');
    } else {
      // Generic error
      vscode.window.showErrorMessage(`CodePartner error: ${error.message}`);
    }
  }
}
```

### Lambda-to-Bedrock Integration

**Bedrock Client Wrapper**:
```python
import boto3
import json
from typing import Dict, Any

class BedrockClient:
    def __init__(self):
        self.client = boto3.client('bedrock-runtime', region_name='ap-south-1')
        self.model_id = 'arn:aws:bedrock:ap-south-1:825979908576:inference-profile/apac.anthropic.claude-3-sonnet-20240229-v1:0'
    
    def generate_signal_message(self, code: str, language: str, time_spent: int, skill_level: str) -> str:
        prompt = f"""You are a supportive AI coding mentor. A {skill_level} developer has been working on this {language} code for {time_spent // 60} minutes.

Code:
```{language}
{code[:500]}
```

Generate a helpful, encouraging message (under 50 words) that:
1. Acknowledges their effort
2. Suggests a specific next step
3. Offers to help

Keep it supportive and actionable."""

        response = self.invoke_model(prompt, max_tokens=200, temperature=0.7)
        return response['text']
    
    def analyze_code_risks(self, code: str, language: str) -> Dict[str, Any]:
        prompt = f"""Analyze this {language} code for production risks:

```{language}
{code}
```

Identify:
1. Security vulnerabilities (SQL injection, XSS, hardcoded secrets)
2. Performance issues (N+1 queries, blocking I/O)
3. Reliability risks (missing error handling, null checks)

For each issue, provide:
- Severity (critical/high/medium/low)
- Description
- Fix suggestion
- Code example

Return as JSON."""

        response = self.invoke_model(prompt, max_tokens=1500, temperature=0.3)
        return json.loads(response['text'])
    
    def invoke_model(self, prompt: str, max_tokens: int = 500, temperature: float = 0.7) -> Dict[str, Any]:
        body = json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": max_tokens,
            "temperature": temperature,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        })
        
        response = self.client.invoke_model(
            modelId=self.model_id,
            body=body
        )
        
        response_body = json.loads(response['body'].read())
        return {
            'text': response_body['content'][0]['text'],
            'usage': response_body['usage']
        }
```

### Lambda-to-DynamoDB Integration

**DynamoDB Helper**:
```python
import boto3
from datetime import datetime
from typing import Dict, Any, List

class DynamoDBHelper:
    def __init__(self, table_name: str):
        self.dynamodb = boto3.resource('dynamodb', region_name='ap-south-1')
        self.table = self.dynamodb.Table(table_name)
    
    def put_item_with_retry(self, item: Dict[str, Any], max_retries: int = 3) -> bool:
        """Put item with exponential backoff retry"""
        for attempt in range(max_retries):
            try:
                self.table.put_item(Item=item)
                return True
            except self.dynamodb.meta.client.exceptions.ProvisionedThroughputExceededException:
                if attempt < max_retries - 1:
                    wait_time = (2 ** attempt) * 0.1  # Exponential backoff
                    time.sleep(wait_time)
                else:
                    raise
        return False
    
    def query_with_pagination(self, key_condition: str, **kwargs) -> List[Dict[str, Any]]:
        """Query with automatic pagination"""
        items = []
        last_evaluated_key = None
        
        while True:
            query_kwargs = {
                'KeyConditionExpression': key_condition,
                **kwargs
            }
            
            if last_evaluated_key:
                query_kwargs['ExclusiveStartKey'] = last_evaluated_key
            
            response = self.table.query(**query_kwargs)
            items.extend(response.get('Items', []))
            
            last_evaluated_key = response.get('LastEvaluatedKey')
            if not last_evaluated_key:
                break
        
        return items
```

### Lambda-to-S3 Integration

**S3 Helper for Audio Files**:
```python
import boto3
from datetime import datetime, timedelta

class S3AudioHelper:
    def __init__(self, bucket_name: str):
        self.s3 = boto3.client('s3', region_name='ap-south-1')
        self.bucket_name = bucket_name
    
    def upload_audio(self, audio_data: bytes, filename: str, metadata: Dict[str, str]) -> str:
        """Upload audio file to S3"""
        self.s3.put_object(
            Bucket=self.bucket_name,
            Key=filename,
            Body=audio_data,
            ContentType='audio/mpeg',
            Metadata=metadata
        )
        return filename
    
    def generate_presigned_url(self, filename: str, expiration: int = 3600) -> str:
        """Generate presigned URL valid for 1 hour"""
        url = self.s3.generate_presigned_url(
            'get_object',
            Params={
                'Bucket': self.bucket_name,
                'Key': filename
            },
            ExpiresIn=expiration
        )
        return url
```

## Performance Optimization Strategies

### 1. Lambda Cold Start Optimization

**Provisioned Concurrency**:
- Configure 2 provisioned instances for Signal Detector and Production Predictor
- Keep functions warm during business hours (9 AM - 9 PM IST)
- Use EventBridge scheduled rules to ping functions every 5 minutes

**Code Optimization**:
```python
# Import optimization - move imports inside functions for rarely used modules
import json
import os
import boto3  # Always needed

def lambda_handler(event, context):
    # Import heavy modules only when needed
    if needs_bedrock:
        from bedrock_client import BedrockClient
    
    # Reuse connections
    global dynamodb_client
    if dynamodb_client is None:
        dynamodb_client = boto3.resource('dynamodb')
```

**Layer Usage**:
- Create Lambda Layer for shared dependencies (boto3, requests)
- Reduce deployment package size to < 10MB
- Use Lambda Layer for Bedrock client wrapper

### 2. Extension Performance Optimization

**Debouncing Strategy**:
```typescript
class SmartDebouncer {
  private timers: Map<string, NodeJS.Timeout> = new Map();
  
  debounce(key: string, callback: () => void, delay: number) {
    // Clear existing timer for this key
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key)!);
    }
    
    // Set new timer
    const timer = setTimeout(() => {
      callback();
      this.timers.delete(key);
    }, delay);
    
    this.timers.set(key, timer);
  }
  
  // Adaptive debouncing based on activity
  getAdaptiveDelay(activityLevel: 'low' | 'medium' | 'high'): number {
    switch (activityLevel) {
      case 'low': return 15000;    // 15 seconds
      case 'medium': return 30000; // 30 seconds
      case 'high': return 60000;   // 60 seconds
    }
  }
}
```

**Caching Strategy**:
```typescript
class CacheManager {
  private cache: Map<string, { data: any, expiry: number }> = new Map();
  
  set(key: string, data: any, ttl: number = 300000) { // 5 min default
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttl
    });
  }
  
  get(key: string): any | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }
  
  // Cache patterns for context analyzer
  cacheProjectContext(projectId: string, context: any) {
    this.set(`context:${projectId}`, context, 3600000); // 1 hour
  }
  
  // Cache audio URLs
  cacheAudioUrl(text: string, language: string, url: string) {
    this.set(`audio:${text}:${language}`, url, 3600000); // 1 hour
  }
}
```

### 3. DynamoDB Performance Optimization

**Query Optimization**:
- Use GSI (Global Secondary Index) for common query patterns
- Implement pagination for large result sets
- Use batch operations for multiple items

**Example**:
```python
# Efficient: Query with GSI
response = sessions_table.query(
    IndexName='start-time-index',
    KeyConditionExpression='user_id = :uid AND start_time > :time',
    ExpressionAttributeValues={
        ':uid': user_id,
        ':time': last_week
    },
    Limit=20
)

# Inefficient: Scan entire table
response = sessions_table.scan(
    FilterExpression='user_id = :uid',
    ExpressionAttributeValues={':uid': user_id}
)
```

**Batch Operations**:
```python
# Write multiple signals at once
with signals_table.batch_writer() as batch:
    for signal in signals:
        batch.put_item(Item=signal)
```

### 4. Bedrock API Optimization

**Prompt Optimization**:
- Keep prompts concise (< 1000 tokens)
- Use structured output format (JSON)
- Set appropriate max_tokens to avoid over-generation

**Caching Strategy**:
```python
class BedrockCache:
    def __init__(self):
        self.cache = {}
    
    def get_cached_response(self, prompt_hash: str) -> str | None:
        # Cache common explanations
        if prompt_hash in self.cache:
            return self.cache[prompt_hash]
        return None
    
    def cache_response(self, prompt_hash: str, response: str):
        # Cache for 1 hour
        self.cache[prompt_hash] = response
```

### 5. Audio Streaming Optimization

**Progressive Loading**:
```typescript
class AudioStreamer {
  async streamAudio(url: string) {
    // Use HTML5 audio with progressive loading
    const audio = new Audio();
    audio.preload = 'metadata'; // Load metadata first
    audio.src = url;
    
    // Start playback as soon as possible
    audio.addEventListener('canplay', () => {
      audio.play();
    });
    
    // Show loading progress
    audio.addEventListener('progress', (e) => {
      const percent = (audio.buffered.end(0) / audio.duration) * 100;
      this.updateProgressBar(percent);
    });
  }
}
```

## Security Design

### 1. Authentication and Authorization

**Cognito Integration**:
```typescript
class AuthManager {
  private cognitoClient: CognitoIdentityServiceProvider;
  private userPool: string;
  private clientId: string;
  
  async signIn(email: string, password: string): Promise<string> {
    const response = await this.cognitoClient.initiateAuth({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: this.clientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password
      }
    }).promise();
    
    return response.AuthenticationResult.IdToken;
  }
  
  async refreshToken(refreshToken: string): Promise<string> {
    const response = await this.cognitoClient.initiateAuth({
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      ClientId: this.clientId,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken
      }
    }).promise();
    
    return response.AuthenticationResult.IdToken;
  }
  
  async handleTokenExpiry() {
    // Automatically refresh token when expired
    const refreshToken = await this.getStoredRefreshToken();
    const newToken = await this.refreshToken(refreshToken);
    await this.storeToken(newToken);
  }
}
```

**JWT Validation in Lambda**:
```python
import jwt
from jwt import PyJWKClient

def validate_token(token: str) -> Dict[str, Any]:
    # Get Cognito public keys
    jwks_url = f"https://cognito-idp.ap-south-1.amazonaws.com/{USER_POOL_ID}/.well-known/jwks.json"
    jwks_client = PyJWKClient(jwks_url)
    
    # Get signing key
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    
    # Verify token
    decoded = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        audience=CLIENT_ID
    )
    
    return decoded
```

### 2. Data Protection

**Encryption at Rest**:
- DynamoDB: Enable encryption using AWS managed keys (KMS)
- S3: Enable default encryption for audio bucket
- Secrets: Store API keys in AWS Secrets Manager

**Encryption in Transit**:
- API Gateway: Enforce TLS 1.3
- All HTTP requests use HTTPS
- Certificate validation in extension

**Data Sanitization**:
```python
def sanitize_code_snippet(code: str) -> str:
    """Remove sensitive data from code before logging"""
    # Remove potential secrets
    code = re.sub(r'password\s*=\s*["\'][^"\']+["\']', 'password="***"', code, flags=re.IGNORECASE)
    code = re.sub(r'api[_-]?key\s*=\s*["\'][^"\']+["\']', 'api_key="***"', code, flags=re.IGNORECASE)
    code = re.sub(r'token\s*=\s*["\'][^"\']+["\']', 'token="***"', code, flags=re.IGNORECASE)
    
    # Truncate to prevent logging large code blocks
    if len(code) > 500:
        code = code[:500] + "... [truncated]"
    
    return code
```

### 3. Input Validation

**Request Validation**:
```python
from pydantic import BaseModel, validator

class AnalyzeRequest(BaseModel):
    user_id: str
    session_id: str
    code: str
    language: str
    time_spent: int
    
    @validator('code')
    def validate_code(cls, v):
        if len(v) > 100000:  # 100KB limit
            raise ValueError('Code too large')
        return v
    
    @validator('language')
    def validate_language(cls, v):
        allowed = ['javascript', 'typescript', 'python', 'java', 'go']
        if v not in allowed:
            raise ValueError(f'Language must be one of {allowed}')
        return v
    
    @validator('time_spent')
    def validate_time(cls, v):
        if v < 0 or v > 86400:  # Max 24 hours
            raise ValueError('Invalid time_spent')
        return v
```

### 4. Rate Limiting and Abuse Prevention

**API Gateway Throttling**:
```yaml
# In SAM template
CodePartnerAPI:
  Type: AWS::Serverless::Api
  Properties:
    ThrottleSettings:
      RateLimit: 100  # requests per second
      BurstLimit: 200
    UsagePlan:
      Quota:
        Limit: 10000  # requests per day
        Period: DAY
      Throttle:
        RateLimit: 100
        BurstLimit: 200
```

**Per-User Rate Limiting**:
```python
from datetime import datetime, timedelta

class RateLimiter:
    def __init__(self, redis_client):
        self.redis = redis_client
    
    def check_rate_limit(self, user_id: str, limit: int = 100, window: int = 60) -> bool:
        """Check if user exceeded rate limit (100 requests per minute)"""
        key = f"rate_limit:{user_id}:{datetime.now().strftime('%Y%m%d%H%M')}"
        
        current = self.redis.incr(key)
        if current == 1:
            self.redis.expire(key, window)
        
        return current <= limit
```

### 5. Secure Logging

**CloudWatch Logging Strategy**:
```python
import logging
import json

class SecureLogger:
    def __init__(self):
        self.logger = logging.getLogger()
        self.logger.setLevel(logging.INFO)
    
    def log_request(self, event: Dict[str, Any]):
        """Log request without sensitive data"""
        safe_event = {
            'user_id': event.get('user_id'),
            'session_id': event.get('session_id'),
            'language': event.get('language'),
            'timestamp': datetime.utcnow().isoformat(),
            'code_length': len(event.get('code', ''))
            # DO NOT log actual code or tokens
        }
        self.logger.info(json.dumps(safe_event))
    
    def log_error(self, error: Exception, context: Dict[str, Any]):
        """Log errors with context but no sensitive data"""
        self.logger.error(json.dumps({
            'error_type': type(error).__name__,
            'error_message': str(error),
            'context': self.sanitize_context(context)
        }))
```

## Error Handling

### Extension Error Handling

**Global Error Handler**:
```typescript
class ErrorHandler {
  handleError(error: any, context: string) {
    // Log error locally
    console.error(`[CodePartner] Error in ${context}:`, error);
    
    // Categorize error
    if (this.isNetworkError(error)) {
      this.handleNetworkError(error);
    } else if (this.isAuthError(error)) {
      this.handleAuthError(error);
    } else if (this.isRateLimitError(error)) {
      this.handleRateLimitError(error);
    } else {
      this.handleGenericError(error);
    }
  }
  
  private handleNetworkError(error: any) {
    vscode.window.showErrorMessage(
      'CodePartner: Network connection failed. Please check your internet connection.',
      'Retry'
    ).then(selection => {
      if (selection === 'Retry') {
        this.retryLastRequest();
      }
    });
  }
  
  private handleAuthError(error: any) {
    vscode.window.showErrorMessage(
      'CodePartner: Authentication expired. Please sign in again.',
      'Sign In'
    ).then(selection => {
      if (selection === 'Sign In') {
        this.triggerSignIn();
      }
    });
  }
  
  private handleRateLimitError(error: any) {
    const retryAfter = error.response?.headers['retry-after'] || 60;
    vscode.window.showWarningMessage(
      `CodePartner: Rate limit exceeded. Please wait ${retryAfter} seconds.`
    );
  }
  
  private handleGenericError(error: any) {
    vscode.window.showErrorMessage(
      `CodePartner: An error occurred. ${error.message}`,
      'Report Issue'
    ).then(selection => {
      if (selection === 'Report Issue') {
        this.openIssueReporter(error);
      }
    });
  }
}
```

### Lambda Error Handling

**Structured Error Responses**:
```python
class LambdaError(Exception):
    def __init__(self, status_code: int, error_type: str, message: str, details: str = None):
        self.status_code = status_code
        self.error_type = error_type
        self.message = message
        self.details = details

def lambda_handler(event, context):
    try:
        # Process request
        result = process_request(event)
        return {
            'statusCode': 200,
            'headers': get_cors_headers(),
            'body': json.dumps(result)
        }
    
    except ValidationError as e:
        return error_response(400, 'ValidationError', str(e))
    
    except BedrockError as e:
        return error_response(503, 'ServiceUnavailable', 'AI service temporarily unavailable', str(e))
    
    except DynamoDBError as e:
        return error_response(500, 'DatabaseError', 'Database operation failed', str(e))
    
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        return error_response(500, 'InternalError', 'An unexpected error occurred')

def error_response(status_code: int, error_type: str, message: str, details: str = None):
    return {
        'statusCode': status_code,
        'headers': get_cors_headers(),
        'body': json.dumps({
            'error': error_type,
            'message': message,
            'details': details,
            'timestamp': datetime.utcnow().isoformat(),
            'request_id': context.aws_request_id
        })
    }
```

### Fallback Strategies

**Audio Playback Fallback**:
```typescript
class AudioPlayerWithFallback {
  async playExplanation(text: string, language: string) {
    try {
      // Try to get audio
      const audioUrl = await this.getAudioUrl(text, language);
      await this.playAudio(audioUrl);
    } catch (error) {
      // Fallback to text display
      this.showTextExplanation(text);
      vscode.window.showWarningMessage(
        'Audio playback failed. Showing text explanation instead.'
      );
    }
  }
  
  private showTextExplanation(text: string) {
    const panel = vscode.window.createWebviewPanel(
      'explanation',
      'Explanation',
      vscode.ViewColumn.Beside,
      {}
    );
    
    panel.webview.html = `
      <html>
        <body>
          <h2>Explanation</h2>
          <p>${text}</p>
        </body>
      </html>
    `;
  }
}
```

**Bedrock Fallback**:
```python
class BedrockClientWithFallback:
    def generate_message(self, prompt: str) -> str:
        try:
            # Try Bedrock
            return self.bedrock_client.invoke_model(prompt)
        except Exception as e:
            logger.warning(f"Bedrock unavailable: {e}")
            # Fallback to template-based messages
            return self.generate_template_message(prompt)
    
    def generate_template_message(self, prompt: str) -> str:
        # Use pre-defined templates based on context
        templates = {
            'time_waste': "You've been working on this for a while. Consider taking a break or trying a different approach.",
            'sql_injection': "Potential SQL injection detected. Use parameterized queries instead of string concatenation.",
            'missing_error_handling': "Add try-catch blocks to handle potential errors gracefully."
        }
        
        # Match prompt to template
        for key, template in templates.items():
            if key in prompt.lower():
                return template
        
        return "Consider reviewing your code for potential improvements."
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Bedrock Integration for Signal Messages

*For any* coding pattern analysis request with valid user_id, session_id, and code, when the Signal Detector processes the request, it should invoke Bedrock Claude and return a contextual message that is non-empty and relevant to the provided context.

**Validates: Requirements 1.1**

### Property 2: Time Tracking Accuracy

*For any* coding session with recorded start and end times, the sum of productive_time, debugging_time, stuck_time, and idle_time should equal the total session duration within a 5-second tolerance.

**Validates: Requirements 1.2**

### Property 3: Adaptive Intervention Timing

*For any* developer with a known skill level (beginner/intermediate/advanced), the intervention timing threshold should adjust appropriately: beginners receive interventions sooner (< 15 minutes), intermediate at standard time (15 minutes), and advanced later (> 15 minutes).

**Validates: Requirements 1.3, 1.8**

### Property 4: Signal Storage Completeness

*For any* generated signal, when stored in DynamoDB, the record should contain all required fields: signal_id, session_id, type, severity, message, suggestion, timestamp, and user_response.

**Validates: Requirements 1.4**

### Property 5: Learning Moment Persistence

*For any* learning moment recorded during a session, the moment should be stored in DynamoDB and retrievable in future sessions for pattern recognition.

**Validates: Requirements 1.7**

### Property 6: SQL Injection Detection

*For any* code sample containing SQL query string concatenation patterns (e.g., "SELECT * FROM users WHERE id = " + userId), the Production Predictor should detect it as a SQL injection vulnerability with severity "critical".

**Validates: Requirements 2.1**

### Property 7: XSS Vulnerability Detection

*For any* code sample using innerHTML, document.write, or eval with user input, the Production Predictor should detect it as an XSS vulnerability with severity "high" or "critical".

**Validates: Requirements 2.2**

### Property 8: Authentication Issue Detection

*For any* code sample with hardcoded passwords, API keys, or tokens, the Production Predictor should detect it as an authentication/authorization issue with severity "critical".

**Validates: Requirements 2.3**

### Property 9: Performance Issue Detection

*For any* code sample with database queries inside loops (N+1 pattern) or synchronous blocking I/O operations, the Production Predictor should detect it as a performance issue.

**Validates: Requirements 2.4**

### Property 10: Reliability Risk Detection

*For any* code sample with risky operations (fetch, parse, query) without try-catch blocks, the Production Predictor should detect it as a reliability risk with appropriate severity.

**Validates: Requirements 2.5**

### Property 11: Risk Severity Classification

*For any* detected risk, the severity classification should be one of exactly four values: "critical", "high", "medium", or "low", and the classification should be consistent with the risk type (security vulnerabilities weighted higher than performance issues).

**Validates: Requirements 2.7**

### Property 12: Risk Storage with Fix Suggestions

*For any* detected risk with severity "critical" or "high", when stored in DynamoDB, the record should include non-empty fixSuggestion and codeExample fields.

**Validates: Requirements 2.8**

### Property 13: Risk Resolution Confirmation

*For any* previously detected risk, when the same code is re-analyzed after applying the suggested fix, the risk should no longer be detected (confirming resolution).

**Validates: Requirements 2.10**

### Property 14: Bedrock Explanation Generation

*For any* explanation request with valid text and language, the Voice Explainer should invoke Bedrock Claude and return explanation text that is non-empty and contextually relevant.

**Validates: Requirements 3.1**

### Property 15: Polly Voice Synthesis

*For any* explanation text and language selection, the Voice Explainer should invoke Amazon Polly with the correct voice mapping (Aditi for Hindi/Tamil/Telugu, Joanna for English).

**Validates: Requirements 3.3, 3.4, 3.5, 3.6, 3.7**

### Property 16: Audio File Storage and Naming

*For any* generated audio file, it should be stored in S3 with a filename matching the pattern "explanation_{language}_{session_id}_{timestamp}.mp3" and be retrievable via presigned URL.

**Validates: Requirements 3.8, 3.9**

### Property 17: Audio Streaming from Presigned URLs

*For any* valid presigned S3 URL, the Extension should be able to load and stream the audio without errors.

**Validates: Requirements 4.3**

### Property 18: Audio Playback Progress Tracking

*For any* audio playback in progress, the progress indicator should update continuously and reflect the current playback position as a percentage of total duration.

**Validates: Requirements 4.4**

### Property 19: Audio Error Handling with Fallback

*For any* audio playback failure (network error, invalid URL, unsupported format), the Extension should display a user-friendly error message and provide a text fallback.

**Validates: Requirements 4.6**

### Property 20: Language Switching Without Re-request

*For any* cached audio explanation, when the user switches to a different language, if that language's audio is already cached, no new API request should be made.

**Validates: Requirements 4.7**

### Property 21: File Change Debouncing

*For any* sequence of file changes occurring within 30 seconds, only one API call should be made after the last change (debouncing prevents excessive API calls).

**Validates: Requirements 5.2**

### Property 22: Code Context Extraction

*For any* file change event, the extracted context should include file_path, function_name (if applicable), and line_number where the change occurred.

**Validates: Requirements 5.3**

### Property 23: File Change Timestamp Recording

*For any* file change event, a timestamp should be recorded and stored with the event data.

**Validates: Requirements 5.4**

### Property 24: Activity State Tracking

*For any* coding session, the system should track time in each of four states (productive, debugging, stuck, idle), and transitions between states should be recorded with timestamps.

**Validates: Requirements 5.5**

### Property 25: Repetitive Action Detection

*For any* sequence of identical actions (e.g., same file edited 5+ times in 10 minutes), the system should detect it as a repetitive pattern indicating potential time-waste.

**Validates: Requirements 5.6**

### Property 26: Production Readiness Score Calculation

*For any* code analysis result, the production readiness score should be calculated as 100 minus weighted deductions (Critical: -25, High: -15, Medium: -8, Low: -3), bounded between 0 and 100.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 27: Score Recalculation After Fixes

*For any* code with detected issues, when issues are fixed and code is re-analyzed, the production readiness score should increase proportionally to the severity of fixed issues.

**Validates: Requirements 6.8**

### Property 28: Severity-Based Alert Styling

*For any* production risk alert displayed in the Extension, the styling (color, border, animation) should correspond to the risk severity (Critical=red+pulsing, High=orange, Medium=yellow, Low=blue).

**Validates: Requirements 7.3**

### Property 29: Syntax Highlighting in Code Examples

*For any* fix suggestion containing code examples, the code should be displayed with syntax highlighting appropriate to the detected language.

**Validates: Requirements 7.4, 7.9**

### Property 30: Loading State Display

*For any* API call in progress, a loading indicator should be visible in the UI until the response is received or an error occurs.

**Validates: Requirements 7.5**

### Property 31: User-Friendly Error Messages

*For any* error condition (network failure, API error, timeout), the Extension should display a message that explains the problem in plain language and suggests an action (e.g., "Retry", "Check connection").

**Validates: Requirements 7.6**

### Property 32: Notification Dismissibility

*For any* notification or alert displayed in the Extension, the user should be able to dismiss it via a close button or action.

**Validates: Requirements 7.8**

### Property 33: Project Structure Scanning

*For any* project opened in VS Code, the Context Analyzer should scan the project structure and detect file organization patterns within the configured timeout (10 seconds for up to 1000 files).

**Validates: Requirements 8.1**

### Property 34: Naming Convention Detection

*For any* codebase with consistent naming patterns, the Context Analyzer should correctly identify the convention (camelCase, snake_case, PascalCase, kebab-case) for variables, functions, classes, and files.

**Validates: Requirements 8.2**

### Property 35: State Management Detection

*For any* project using a state management library (Redux, Context API, MobX, Zustand), the Context Analyzer should correctly identify the approach by analyzing imports and usage patterns.

**Validates: Requirements 8.3**

### Property 36: Styling Methodology Detection

*For any* project using a styling approach (CSS modules, styled-components, Tailwind, Sass), the Context Analyzer should correctly identify it by analyzing file extensions and imports.

**Validates: Requirements 8.4**

### Property 37: Component Pattern Extraction

*For any* codebase with recurring component patterns, the Context Analyzer should extract and categorize these patterns with frequency counts.

**Validates: Requirements 8.5**

### Property 38: Testing Framework Detection

*For any* project with test files, the Context Analyzer should identify the testing framework (Jest, Vitest, Mocha, Pytest) by analyzing imports and file naming patterns.

**Validates: Requirements 8.6**

### Property 39: Context Pattern Storage

*For any* detected codebase pattern, the pattern should be stored in DynamoDB with project_id, context_type, and pattern data.

**Validates: Requirements 8.7**

### Property 40: Similar Code Detection

*For any* new code written, if similar functionality exists in the codebase (similarity score > 0.7), the Context Analyzer should detect it and suggest code reuse.

**Validates: Requirements 8.9**

### Property 41: Session Data Collection

*For any* completed coding session, the Session Analyzer should collect all session data including start_time, end_time, duration, time allocation across states, file changes, signals, and risks.

**Validates: Requirements 9.1**

### Property 42: Time Allocation Tracking

*For any* session, the tracked time in productive coding, debugging, and stuck states should sum to the total active time (excluding idle time).

**Validates: Requirements 9.2**

### Property 43: Productivity Metrics Calculation

*For any* session, the productivity score should be calculated as (productive_time / total_active_time) * 100, bounded between 0 and 100.

**Validates: Requirements 9.3**

### Property 44: Habit Pattern Detection Across Sessions

*For any* user with multiple sessions, the Session Analyzer should detect recurring patterns (e.g., "frequently stuck on async code", "high productivity in mornings") by analyzing historical data.

**Validates: Requirements 9.4**

### Property 45: AI-Powered Insight Generation

*For any* session retrospective request, the Session Analyzer should invoke Bedrock Claude to generate insights, achievements, and recommendations based on session data.

**Validates: Requirements 9.5, 9.6, 9.7, 9.8**

### Property 46: Growth Metrics with Star Ratings

*For any* session retrospective, growth metrics (debugging speed, code quality) should include star ratings (1-5) calculated from normalized scores.

**Validates: Requirements 9.9**

### Property 47: Historical Session Comparison

*For any* current session, the Session Analyzer should compare metrics (productivity, debugging time, error rate) to the user's historical average and indicate trends (improving/declining/stable).

**Validates: Requirements 9.10**

### Property 48: Retrospective Storage

*For any* generated retrospective, it should be stored in DynamoDB linked to the session_id and retrievable for future reference.

**Validates: Requirements 9.11**

### Property 49: Multi-Dimensional Skill Evaluation

*For any* user, the Adaptive Mentor should evaluate skills across three dimensions (debugging, architecture, best_practices) independently, each with its own score and level.

**Validates: Requirements 10.1**

### Property 50: Problem-Solving Speed Tracking

*For any* user across multiple sessions, the Adaptive Mentor should track average time to resolve issues and detect improvements (decreasing resolution time = skill improvement).

**Validates: Requirements 10.2**

### Property 51: Code Quality Assessment

*For any* user's code over time, the Adaptive Mentor should assess quality improvements by tracking metrics like error reduction, pattern adherence, and best practice adoption.

**Validates: Requirements 10.3**

### Property 52: Concept Mastery Detection

*For any* user, the Adaptive Mentor should detect concept mastery by analyzing error patterns: repeated errors indicate lack of mastery, while error elimination indicates mastery.

**Validates: Requirements 10.4**

### Property 53: Syntax Error Reduction Tracking

*For any* user across multiple sessions, the Adaptive Mentor should track the frequency of basic syntax errors and detect reduction over time as an indicator of skill progression.

**Validates: Requirements 10.5**

### Property 54: Skill Data Persistence

*For any* skill evaluation update, the new skill data should be stored in DynamoDB with timestamp, and historical skill data should be preserved for trend analysis.

**Validates: Requirements 10.6**

### Property 55: Guidance Complexity Adaptation

*For any* user with a known skill level, the guidance provided should match the complexity: beginners receive basic syntax help, intermediate users receive pattern suggestions, advanced users receive architectural guidance.

**Validates: Requirements 10.7, 10.11**

### Property 56: Progressive Challenge System

*For any* user who completes a challenge, the next recommended challenge should be slightly more difficult (progressive difficulty increase).

**Validates: Requirements 10.8**

### Property 57: Learning Path Generation

*For any* user with identified skill gaps, the Adaptive Mentor should generate a learning path with recommended topics and resources prioritized by gap severity.

**Validates: Requirements 10.9**

### Property 58: Milestone Recognition

*For any* user achieving a predefined milestone (e.g., "10 sessions completed", "skill level increased"), the Adaptive Mentor should recognize it and trigger a celebration notification.

**Validates: Requirements 10.10**

### Property 59: Pattern Conflict Detection

*For any* code that conflicts with detected project patterns (e.g., using snake_case in a camelCase project), the Extension should display a contextual hint highlighting the inconsistency.

**Validates: Requirements 11.1, 11.3**

### Property 60: Inline Code Suggestions

*For any* detected pattern inconsistency, the Extension should provide an inline suggestion showing the correct pattern to maintain consistency.

**Validates: Requirements 11.2**

### Property 61: Code Reuse Suggestions

*For any* new code with similar functionality to existing code (similarity > 0.7), the Extension should suggest reusing the existing implementation.

**Validates: Requirements 11.4**

### Property 62: Similar Code References

*For any* code reuse suggestion, the Extension should show references to the similar existing code including file path and function name.

**Validates: Requirements 11.5**

### Property 63: Architectural Guidance

*For any* code that violates detected architectural patterns (e.g., placing business logic in UI components in an MVC project), the Extension should provide architectural guidance.

**Validates: Requirements 11.6**

### Property 64: Hint Dismissal and Acceptance

*For any* displayed hint, the user should be able to either dismiss it or accept it, and the action should be recorded.

**Validates: Requirements 11.7**

### Property 65: Hint Acceptance Rate Tracking

*For any* series of hints shown to a user, the Extension should track the acceptance rate (accepted / total shown) to improve hint relevance over time.

**Validates: Requirements 11.8**

### Property 66: Automatic Session Start

*For any* coding session, when the Extension detects the first file change or typing activity, it should automatically start tracking time.

**Validates: Requirements 13.1**

### Property 67: Real-Time State Tracking

*For any* active session, the Extension should continuously track and update time spent in productive coding, debugging, and idle states in real-time.

**Validates: Requirements 13.2**

### Property 68: Status Bar Duration Display

*For any* active session, the current session duration should be displayed in the VS Code status bar and update every minute.

**Validates: Requirements 13.3**

### Property 69: Real-Time Productivity Metrics Display

*For any* active session, productivity metrics (productive time percentage, signals received, risks detected) should be displayed in a sidebar panel and update in real-time.

**Validates: Requirements 13.4**

### Property 70: Stuck State Detection

*For any* session where a developer spends more than 5 minutes on the same issue without progress (no file changes, no debugging activity), the system should detect it as "stuck" state and increment stuck time.

**Validates: Requirements 13.5**

### Property 71: Intervention and Learning Moment Tracking

*For any* session, when signals are shown or learning moments occur, they should be tracked with timestamps and included in session data.

**Validates: Requirements 13.6**

### Property 72: Session Data Transmission

*For any* session end event, the Extension should send complete session data to the Session Analyzer Lambda via API call.

**Validates: Requirements 13.7**

### Property 73: CloudWatch Error Logging

*For any* Lambda function error, detailed error information (error type, message, stack trace, context) should be logged to CloudWatch for debugging.

**Validates: Requirements 16.1**

### Property 74: User-Friendly API Error Messages

*For any* API call failure in the Extension, a user-friendly error message should be displayed explaining the problem and suggesting an action.

**Validates: Requirements 16.2**

### Property 75: Retry Logic for Transient Failures

*For any* transient failure (network timeout, 5xx error), the Extension should automatically retry the request up to 3 times with exponential backoff before showing an error.

**Validates: Requirements 16.3**

### Property 76: Authentication Failure Guidance

*For any* authentication failure (401 error), the Extension should display a message guiding the user to re-authenticate and provide a "Sign In" button.

**Validates: Requirements 16.4**

### Property 77: Audio Playback Fallback

*For any* audio playback failure, the Extension should provide a fallback text explanation so the user can still access the content.

**Validates: Requirements 16.5**

### Property 78: Graceful Network Error Handling

*For any* network error (connection refused, timeout, DNS failure), the Extension should handle it gracefully without crashing and display an appropriate error message.

**Validates: Requirements 16.6**

### Property 79: DynamoDB Exponential Backoff Retry

*For any* DynamoDB operation failure (ProvisionedThroughputExceededException), the Lambda function should retry with exponential backoff (delays: 100ms, 200ms, 400ms).

**Validates: Requirements 16.7**

### Property 80: Local Error Logging

*For any* error in the Extension, error details should be logged locally (console.error) for debugging purposes.

**Validates: Requirements 16.8**

### Property 81: Bedrock Fallback Responses

*For any* Bedrock API unavailability, the system should provide cached responses or template-based fallback messages instead of failing completely.

**Validates: Requirements 16.9**

### Property 82: JWT Token Validation

*For any* API request, the API Gateway should validate the JWT token, and requests with invalid or missing tokens should be rejected with 401 status.

**Validates: Requirements 19.2**

### Property 83: Unauthorized Access Prevention

*For any* API request without valid authentication, the API Gateway should prevent access to Lambda functions and return 403 Forbidden.

**Validates: Requirements 19.3**

### Property 84: Sensitive Data Sanitization

*For any* code snippet logged or stored, sensitive information (passwords, API keys, tokens) should be sanitized (replaced with "***") before logging.

**Validates: Requirements 19.7**

### Property 85: Token Expiry Handling

*For any* expired JWT token, the Extension should detect the expiry, automatically refresh the token using the refresh token, and retry the failed request.

**Validates: Requirements 19.8**

### Property 86: Rate Limit Enforcement

*For any* user exceeding the rate limit (100 requests/second, 10,000 requests/day), the API Gateway should throttle requests and return 429 Too Many Requests with Retry-After header.

**Validates: Requirements 19.9**

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit Tests**: Verify specific examples, edge cases, error conditions, and integration points
- **Property Tests**: Verify universal properties across all inputs through randomization

Both approaches are complementary and necessary. Unit tests catch concrete bugs and validate specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Unit Testing Strategy

**Focus Areas**:
1. **Specific Examples**: Test concrete scenarios with known inputs and expected outputs
2. **Edge Cases**: Empty inputs, null values, boundary conditions, maximum sizes
3. **Error Conditions**: Invalid inputs, network failures, service unavailability
4. **Integration Points**: API contracts, database schemas, service interactions

**Example Unit Tests**:
```typescript
// Extension unit tests
describe('FileMonitor', () => {
  it('should debounce rapid file changes', async () => {
    const monitor = new FileMonitor();
    const spy = jest.spyOn(monitor, 'processFileChange');
    
    // Trigger 5 changes rapidly
    for (let i = 0; i < 5; i++) {
      monitor.handleFileChange(testUri);
    }
    
    // Wait for debounce delay
    await sleep(30000);
    
    // Should only process once
    expect(spy).toHaveBeenCalledTimes(1);
  });
  
  it('should handle empty code gracefully', async () => {
    const result = await guardianAPI.analyzeCode('', 'javascript', {});
    expect(result.signals).toEqual([]);
  });
});
```

```python
# Lambda unit tests
def test_sql_injection_detection():
    code = 'query = "SELECT * FROM users WHERE id = " + user_id'
    risks = detect_security_vulnerabilities(code, 'python')
    
    assert len(risks) > 0
    assert any(r['category'] == 'sql_injection' for r in risks)
    assert any(r['severity'] == 'critical' for r in risks)

def test_empty_code_returns_no_risks():
    risks = analyze_production_risks('', 'javascript', 'test.js', {})
    assert risks == []
```

### Property-Based Testing Strategy

**Library Selection**:
- **JavaScript/TypeScript**: fast-check
- **Python**: Hypothesis

**Configuration**:
- Minimum 100 iterations per property test (due to randomization)
- Each test must reference its design document property
- Tag format: `Feature: complete-extension-features, Property {number}: {property_text}`

**Example Property Tests**:
```typescript
import fc from 'fast-check';

describe('Property Tests', () => {
  it('Property 2: Time Tracking Accuracy', () => {
    // Feature: complete-extension-features, Property 2: Time tracking accuracy
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 86400000 }), // productive_time
        fc.integer({ min: 0, max: 86400000 }), // debugging_time
        fc.integer({ min: 0, max: 86400000 }), // stuck_time
        fc.integer({ min: 0, max: 86400000 }), // idle_time
        (productive, debugging, stuck, idle) => {
          const totalTracked = productive + debugging + stuck + idle;
          const session = createSession(productive, debugging, stuck, idle);
          
          // Total tracked time should equal session duration (within 5s tolerance)
          const difference = Math.abs(session.duration_ms - totalTracked);
          expect(difference).toBeLessThan(5000);
        }
      ),
      { numRuns: 100 }
    );
  });
  
  it('Property 21: File Change Debouncing', () => {
    // Feature: complete-extension-features, Property 21: File change debouncing
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 29000 }), { minLength: 2, maxLength: 10 }),
        async (changeTimings) => {
          const monitor = new FileMonitor();
          const apiCallSpy = jest.spyOn(monitor, 'callAPI');
          
          // Trigger changes at specified timings (all within 30 seconds)
          for (const timing of changeTimings) {
            await sleep(timing);
            monitor.handleFileChange(testUri);
          }
          
          // Wait for debounce
          await sleep(30000);
          
          // Should only make one API call
          expect(apiCallSpy).toHaveBeenCalledTimes(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

```python
from hypothesis import given, strategies as st

class TestProductionPredictor:
    @given(
        code=st.text(min_size=10, max_size=1000),
        user_input=st.text(min_size=1, max_size=100)
    )
    def test_property_6_sql_injection_detection(self, code, user_input):
        """
        Feature: complete-extension-features, Property 6: SQL injection detection
        
        For any code containing SQL query string concatenation,
        the Production Predictor should detect it as SQL injection.
        """
        # Create code with SQL injection pattern
        vulnerable_code = f'query = "SELECT * FROM users WHERE id = " + {user_input}'
        
        risks = detect_security_vulnerabilities(vulnerable_code, 'python')
        
        # Should detect SQL injection
        sql_injection_risks = [r for r in risks if r['category'] == 'sql_injection']
        assert len(sql_injection_risks) > 0
        assert all(r['severity'] == 'critical' for r in sql_injection_risks)
    
    @given(
        critical_count=st.integers(min_value=0, max_value=5),
        high_count=st.integers(min_value=0, max_value=5),
        medium_count=st.integers(min_value=0, max_value=5),
        low_count=st.integers(min_value=0, max_value=5)
    )
    def test_property_26_readiness_score_calculation(
        self, critical_count, high_count, medium_count, low_count
    ):
        """
        Feature: complete-extension-features, Property 26: Production readiness score calculation
        
        For any code analysis result, the score should be calculated correctly
        with weighted deductions and bounded between 0 and 100.
        """
        # Create risks with specified counts
        risks = (
            [{'severity': 'critical'}] * critical_count +
            [{'severity': 'high'}] * high_count +
            [{'severity': 'medium'}] * medium_count +
            [{'severity': 'low'}] * low_count
        )
        
        score = calculate_readiness_score(risks)
        
        # Score should be between 0 and 100
        assert 0 <= score['overall'] <= 100
        
        # Calculate expected score
        expected = 100 - (critical_count * 25 + high_count * 15 + 
                         medium_count * 8 + low_count * 3)
        expected = max(0, min(100, expected))
        
        assert score['overall'] == expected
    
    @given(
        skill_level=st.sampled_from(['beginner', 'intermediate', 'advanced']),
        time_spent=st.integers(min_value=0, max_value=3600)
    )
    def test_property_3_adaptive_intervention_timing(self, skill_level, time_spent):
        """
        Feature: complete-extension-features, Property 3: Adaptive intervention timing
        
        For any developer with a known skill level, intervention timing
        should adjust appropriately based on skill level.
        """
        threshold = calculate_intervention_timing(skill_level, time_spent, {})
        
        base_threshold = 900  # 15 minutes
        
        if skill_level == 'beginner':
            # Beginners get help sooner
            assert threshold < base_threshold
        elif skill_level == 'intermediate':
            # Intermediate at standard time
            assert threshold == base_threshold
        else:  # advanced
            # Advanced get help later
            assert threshold > base_threshold
```

### Integration Testing

**API Integration Tests**:
```typescript
describe('API Integration Tests', () => {
  it('should complete full signal detection flow', async () => {
    // 1. Send code to Signal Detector
    const response = await guardianAPI.analyzeCode(testCode, 'javascript', context);
    
    // 2. Verify signal returned
    expect(response.signals).toBeDefined();
    expect(response.signals.length).toBeGreaterThan(0);
    
    // 3. Verify signal stored in DynamoDB
    const storedSignal = await getSignalFromDB(response.signals[0].signal_id);
    expect(storedSignal).toBeDefined();
    
    // 4. Display signal in UI
    signalUI.showSignal(response.signals[0]);
    
    // 5. Verify UI updated
    expect(document.querySelector('.signal-notification')).toBeTruthy();
  });
  
  it('should complete full voice explanation flow', async () => {
    // 1. Request explanation
    const response = await guardianAPI.getVoiceExplanation(text, 'hindi');
    
    // 2. Verify audio URL returned
    expect(response.audio_url).toBeDefined();
    
    // 3. Verify audio file exists in S3
    const audioExists = await checkS3FileExists(response.audio_url);
    expect(audioExists).toBe(true);
    
    // 4. Play audio
    await audioPlayer.playExplanation(text, 'hindi');
    
    // 5. Verify playback started
    expect(audioPlayer.isPlaying()).toBe(true);
  });
});
```

### Performance Testing

**Load Testing**:
```python
import locust

class CodePartnerUser(locust.HttpUser):
    wait_time = locust.between(1, 5)
    
    @locust.task(3)
    def analyze_code(self):
        self.client.post('/analyze', json={
            'user_id': 'test-user',
            'session_id': 'test-session',
            'code': generate_random_code(),
            'language': 'javascript',
            'time_spent': 900,
            'context': {}
        })
    
    @locust.task(2)
    def predict_risks(self):
        self.client.post('/predict', json={
            'user_id': 'test-user',
            'session_id': 'test-session',
            'code': generate_random_code(),
            'language': 'python',
            'file_path': 'test.py',
            'context': {}
        })
    
    @locust.task(1)
    def get_voice_explanation(self):
        self.client.post('/explain', json={
            'user_id': 'test-user',
            'session_id': 'test-session',
            'text': 'Explain SQL injection',
            'language': 'english',
            'context': {}
        })

# Run with: locust -f load_test.py --users 100 --spawn-rate 10
```

**Performance Benchmarks**:
- Signal Detector: < 5 seconds for 95% of requests
- Production Predictor: < 5 seconds for 95% of requests
- Voice Explainer: < 3 seconds for 95% of requests
- Context Analyzer: < 10 seconds for codebases up to 1000 files
- Extension startup: < 2 seconds
- Extension memory usage: < 100MB during normal operation

### End-to-End Testing

**Scenario Tests**:
```typescript
describe('E2E: Complete Coding Session', () => {
  it('should track full session with signals and retrospective', async () => {
    // 1. Start session
    await vscode.commands.executeCommand('codepartner.startSession');
    
    // 2. Make file changes
    await editFile('test.js', 'const x = 1;');
    await sleep(30000); // Wait for debounce
    
    // 3. Verify signal received
    const signals = await waitForSignals();
    expect(signals.length).toBeGreaterThan(0);
    
    // 4. Check production risks
    await vscode.commands.executeCommand('codepartner.checkProduction');
    const risks = await waitForRisks();
    
    // 5. End session
    await vscode.commands.executeCommand('codepartner.endSession');
    
    // 6. View retrospective
    await vscode.commands.executeCommand('codepartner.showRetrospective');
    const retrospective = await waitForRetrospective();
    
    // 7. Verify retrospective contains expected data
    expect(retrospective.summary.duration).toBeDefined();
    expect(retrospective.achievements.length).toBeGreaterThan(0);
    expect(retrospective.recommendations.length).toBeGreaterThan(0);
  });
});
```

### Test Coverage Goals

- **Unit Test Coverage**: > 80% for all Lambda functions and Extension code
- **Property Test Coverage**: All 86 correctness properties implemented
- **Integration Test Coverage**: All API endpoints and service integrations
- **E2E Test Coverage**: All major user workflows (session tracking, risk detection, voice explanations, skill progression)

### Continuous Testing

**CI/CD Pipeline**:
```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run Lambda unit tests
        run: pytest backend/tests/
      - name: Run Extension unit tests
        run: npm test --prefix vscode-extension
  
  property-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run property tests
        run: pytest backend/tests/property_tests/
  
  integration-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to test environment
        run: sam deploy --config-env test
      - name: Run integration tests
        run: npm run test:integration --prefix vscode-extension
  
  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run E2E tests
        run: npm run test:e2e --prefix vscode-extension
```

## Deployment Strategy

### Infrastructure as Code

All infrastructure is defined in `backend/template.yaml` using AWS SAM (Serverless Application Model).

**Deployment Environments**:
- **dev**: Development environment for testing
- **staging**: Pre-production environment for final validation
- **prod**: Production environment for end users

**Deployment Command**:
```bash
# Deploy to dev
sam build && sam deploy --config-env dev

# Deploy to prod
sam build && sam deploy --config-env prod
```

### Monitoring and Observability

**CloudWatch Dashboards**:
- Lambda function metrics (invocations, errors, duration, throttles)
- API Gateway metrics (requests, latency, 4xx/5xx errors)
- DynamoDB metrics (read/write capacity, throttles)
- Custom metrics (signal acceptance rate, production readiness scores, skill progression)

**CloudWatch Alarms**:
```yaml
# High error rate alarm
HighErrorRateAlarm:
  Type: AWS::CloudWatch::Alarm
  Properties:
    AlarmName: CodePartner-HighErrorRate
    MetricName: Errors
    Namespace: AWS/Lambda
    Statistic: Sum
    Period: 300
    EvaluationPeriods: 1
    Threshold: 10
    ComparisonOperator: GreaterThanThreshold
    AlarmActions:
      - !Ref AlertTopic

# High latency alarm
HighLatencyAlarm:
  Type: AWS::CloudWatch::Alarm
  Properties:
    AlarmName: CodePartner-HighLatency
    MetricName: Duration
    Namespace: AWS/Lambda
    Statistic: Average
    Period: 300
    EvaluationPeriods: 2
    Threshold: 5000  # 5 seconds
    ComparisonOperator: GreaterThanThreshold
    AlarmActions:
      - !Ref AlertTopic
```

**Logging Strategy**:
- All Lambda functions log to CloudWatch Logs
- Structured JSON logging for easy parsing
- Log retention: 30 days for dev, 90 days for prod
- Sensitive data sanitized before logging

### Rollback Procedures

**Automated Rollback**:
```bash
# Rollback to previous version
aws lambda update-function-code \
  --function-name CodePartner-SignalDetector-prod \
  --s3-bucket deployment-bucket \
  --s3-key previous-version.zip

# Rollback entire stack
sam deploy --config-env prod --parameter-overrides Version=previous
```

**Manual Rollback Checklist**:
1. Identify failing component (Lambda, API Gateway, DynamoDB)
2. Check CloudWatch logs for error details
3. Rollback to last known good version
4. Verify rollback with smoke tests
5. Notify users of temporary service disruption
6. Post-mortem analysis to prevent recurrence

## Conclusion

This design document provides a comprehensive blueprint for completing all remaining features of the CodePartner VS Code extension. The architecture is designed for scalability, performance, and reliability, with clear separation of concerns between the extension, Lambda functions, and AWS services.

Key design decisions:
- **Microservices architecture** with dedicated Lambda functions for each concern
- **Real-time monitoring** with debouncing to balance responsiveness and performance
- **AI-powered intelligence** using Bedrock Claude for contextual analysis
- **Multilingual support** with Amazon Polly for inclusive developer experience
- **Adaptive mentoring** that evolves with developer skill progression
- **Comprehensive testing** with both unit and property-based tests
- **Security-first** approach with authentication, encryption, and data sanitization
- **Performance optimization** through caching, debouncing, and provisioned concurrency

The 86 correctness properties defined in this document provide a rigorous specification for testing and validation, ensuring the system behaves correctly across all scenarios.
