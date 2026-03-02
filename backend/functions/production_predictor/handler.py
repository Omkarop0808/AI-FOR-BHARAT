"""
CodePartner - Production Predictor Lambda Function
Detects security vulnerabilities, performance issues, and reliability risks
"""

import json
import os
import re
from datetime import datetime
from typing import Dict, List

import boto3

dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))
bedrock_runtime = boto3.client('bedrock-runtime', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))
RISKS_TABLE = os.environ.get('RISKS_TABLE', 'CodePartner-ProductionRisks-dev')
BEDROCK_MODEL_ID = 'anthropic.claude-3-sonnet-20240229-v1:0'


def lambda_handler(event, context):
    """Main Lambda handler for production risk prediction"""
    try:
        if 'body' in event:
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
        else:
            body = event
        
        user_id = body.get('user_id')
        session_id = body.get('session_id')
        code = body.get('code', '')
        language = body.get('language', 'javascript')
        file_path = body.get('file_path', 'unknown')
        context_data = body.get('context', {})
        
        if not user_id or not session_id or not code:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing required fields'})
            }
        
        risks = analyze_production_risks(code, language, file_path, context_data)
        
        # Calculate production readiness score
        readiness_score = calculate_readiness_score(risks)
        
        critical_risks = [r for r in risks if r['severity'] in ['critical', 'high']]
        for risk in critical_risks:
            store_risk(session_id, user_id, risk)
        
        return {
            'statusCode': 200,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({
                'success': True,
                'risks': risks,
                'production_readiness_score': readiness_score['overall'],
                'score_breakdown': {
                    'security': readiness_score['security'],
                    'performance': readiness_score['performance'],
                    'reliability': readiness_score['reliability']
                },
                'risk_count': len(risks),
                'critical_count': len([r for r in risks if r['severity'] == 'critical']),
                'high_count': len([r for r in risks if r['severity'] == 'high']),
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


def analyze_production_risks(code: str, language: str, file_path: str, context: Dict) -> List[Dict]:
    """Analyzes code for production risks"""
    risks = []
    risks.extend(detect_security_vulnerabilities(code, language))
    risks.extend(detect_performance_issues(code, language))
    risks.extend(detect_reliability_risks(code, language))
    
    # Enhance critical risks with AI-generated suggestions
    use_ai = context.get('use_ai', False)  # Optional AI enhancement
    
    for risk in risks:
        risk['file_path'] = file_path
        risk['language'] = language
        risk['detected_at'] = datetime.utcnow().isoformat()
        
        # For critical risks, optionally enhance with AI if not already mocked
        if use_ai and risk['severity'] == 'critical' and not risk.get('mock_ai'):
            try:
                ai_suggestions = generate_ai_fix_suggestion(code, risk, language)
                risk['fixSuggestion'] = ai_suggestions.get('fixSuggestion', risk.get('fixSuggestion', ''))
                risk['codeExample'] = ai_suggestions.get('codeExample', risk.get('codeExample', ''))
                risk['bestPractice'] = ai_suggestions.get('bestPractice', risk.get('bestPractice', ''))
                risk['learnMore'] = ai_suggestions.get('learnMore', risk.get('learnMore', ''))
            except Exception as e:
                print(f"Error enhancing risk with AI: {e}")
                # Keep existing suggestions
    
    return risks


def find_line_number(code: str, char_position: int) -> int:
    """Find line number from character position"""
    lines_before = code[:char_position].count('\n')
    return lines_before + 1


def calculate_readiness_score(risks: List[Dict]) -> Dict:
    """
    Calculate production readiness score based on detected risks
    Returns a score from 0-100 with category breakdown
    """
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
    overall_score = max(0, min(100, score))
    
    # Calculate category breakdown
    security_risks = [r for r in risks if r["type"] == "security_vulnerability"]
    performance_risks = [r for r in risks if r["type"] == "performance_issue"]
    reliability_risks = [r for r in risks if r["type"] == "reliability_risk"]
    
    def calculate_category_score(category_risks):
        """Calculate score for a specific category"""
        if not category_risks:
            return 100
        
        category_score = 100
        for risk in category_risks:
            category_score -= severity_weights.get(risk["severity"], 0)
        
        return max(0, min(100, category_score))
    
    return {
        "overall": overall_score,
        "security": calculate_category_score(security_risks),
        "performance": calculate_category_score(performance_risks),
        "reliability": calculate_category_score(reliability_risks)
    }


def generate_ai_fix_suggestion(code: str, risk: Dict, language: str) -> Dict:
    """
    Generate AI-powered fix suggestions using Bedrock Claude
    Returns enhanced fix suggestion with code examples and best practices
    """
    try:
        prompt = f"""You are a senior software engineer reviewing code for production readiness.

Risk Detected:
- Type: {risk['type']}
- Category: {risk['category']}
- Severity: {risk['severity']}
- Title: {risk['title']}
- Description: {risk['description']}

Code Context (Language: {language}):
```
{code[:500]}  # First 500 chars for context
```

Please provide:
1. A detailed fix suggestion (2-3 sentences)
2. A code example showing the fix (use proper syntax for {language})
3. Best practice recommendations (3-4 bullet points)
4. A relevant learning resource URL

Format your response as JSON:
{{
  "fixSuggestion": "detailed fix suggestion",
  "codeExample": "code example with comments",
  "bestPractice": "bullet point recommendations",
  "learnMore": "URL to learning resource"
}}"""

        request_body = {
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 500,
            "temperature": 0.7,
            "messages": [
                {
                    "role": "user",
                    "content": prompt
                }
            ]
        }
        
        response = bedrock_runtime.invoke_model(
            modelId=BEDROCK_MODEL_ID,
            body=json.dumps(request_body)
        )
        
        response_body = json.loads(response['body'].read())
        ai_response = response_body['content'][0]['text']
        
        # Try to parse JSON response
        try:
            ai_data = json.loads(ai_response)
            return ai_data
        except:
            # If not valid JSON, return structured response
            return {
                "fixSuggestion": ai_response[:200],
                "codeExample": "# See documentation for examples",
                "bestPractice": "Refer to OWASP guidelines",
                "learnMore": "https://owasp.org"
            }
            
    except Exception as e:
        print(f"Error generating AI fix suggestion: {e}")
        # Return fallback response
        return {
            "fixSuggestion": risk.get('fixSuggestion', 'Review and fix the identified issue'),
            "codeExample": risk.get('codeExample', '# Code example not available'),
            "bestPractice": risk.get('bestPractice', 'Follow security best practices'),
            "learnMore": risk.get('learnMore', 'https://owasp.org')
        }



def detect_security_vulnerabilities(code: str, language: str) -> List[Dict]:
    """Detects security vulnerabilities"""
    vulnerabilities = []
    code_lines = code.split('\n')
    code_lower = code.lower()
    
    # SQL Injection
    sql_patterns = [
        r'(select|insert|update|delete)\s+.*\+',
        r'execute\s*\([^)]*\+',
        r'query\s*=\s*["\'][^"\']*["\']\s*\+'
    ]
    
    for pattern in sql_patterns:
        match = re.search(pattern, code_lower, re.IGNORECASE)
        if match:
            # Find line number
            line_num = find_line_number(code, match.start())
            
            vulnerabilities.append({
                'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
                'type': 'security_vulnerability',
                'category': 'sql_injection',
                'severity': 'critical',
                'title': 'SQL Injection Vulnerability',
                'description': 'User input directly concatenated to SQL query',
                'line': line_num,
                'why_dangerous': '🚨 CRITICAL: Attackers can inject malicious SQL commands to:\n• Access ALL database records (including passwords, credit cards)\n• Delete entire database\n• Modify data without authorization\n• Bypass authentication\n\nReal-world impact: This is how major data breaches happen!',
                'fixSuggestion': '✅ Modern Solution (2024 Best Practice):\n\n1. Use Parameterized Queries (Prepared Statements)\n2. NEVER concatenate user input with SQL\n3. Use ORM libraries when possible\n4. Validate and sanitize ALL user inputs',
                'codeExample': '''// ❌ VULNERABLE CODE (What you have now):
const query = "SELECT * FROM users WHERE id = " + userId;
db.query(query);  // Attacker can send: "1 OR 1=1" to get all users!

// ✅ SECURE CODE (Modern approach):
// Option 1: Parameterized Query (Best)
const query = "SELECT * FROM users WHERE id = ?";
db.query(query, [userId]);  // SQL injection impossible!

// Option 2: ORM (Recommended for new projects)
const user = await User.findOne({ where: { id: userId } });

// Option 3: Input validation + escaping (Last resort)
const safeId = db.escape(userId);
const query = `SELECT * FROM users WHERE id = ${safeId}`;''',
                'bestPractice': '💡 Pro Tips:\n• Use TypeORM, Prisma, or Sequelize for automatic protection\n• Enable SQL query logging in development\n• Use database user with minimal permissions\n• Add rate limiting to prevent brute force attacks',
                'learnMore': 'https://owasp.org/www-community/attacks/SQL_Injection',
                'mock_ai': True
            })
            break
    
    # XSS Detection
    xss_patterns = [
        r'innerHTML\s*=\s*.*\+',
        r'document\.write\s*\(.*\+',
        r'eval\s*\('
    ]
    
    for pattern in xss_patterns:
        if re.search(pattern, code, re.IGNORECASE):
            vulnerabilities.append({
                'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
                'type': 'security_vulnerability',
                'category': 'xss',
                'severity': 'high',
                'title': 'Cross-Site Scripting (XSS) Vulnerability',
                'description': 'User input rendered without sanitization',
                'why_dangerous': 'Attackers can inject JavaScript to steal user data or hijack sessions',
                'fixSuggestion': 'Use textContent instead of innerHTML, or sanitize with DOMPurify',
                'codeExample': '# BAD: element.innerHTML = userInput\n# GOOD: element.textContent = userInput',
                'mock_ai': True
            })
            break
    
    # Hardcoded Secrets
    secret_patterns = [
        (r'password\s*=\s*["\'][^"\']+["\']', 'password'),
        (r'api[_-]?key\s*=\s*["\'][^"\']+["\']', 'API key'),
        (r'secret\s*=\s*["\'][^"\']+["\']', 'secret'),
        (r'token\s*=\s*["\'][^"\']+["\']', 'token')
    ]
    
    for pattern, secret_type in secret_patterns:
        match = re.search(pattern, code_lower, re.IGNORECASE)
        if match:
            line_num = find_line_number(code, match.start())
            
            vulnerabilities.append({
                'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
                'type': 'security_vulnerability',
                'category': 'hardcoded_secrets',
                'severity': 'critical',
                'title': f'Hardcoded {secret_type.title()} Detected',
                'description': f'Sensitive {secret_type} hardcoded in source code',
                'line': line_num,
                'why_dangerous': f'🚨 CRITICAL: Hardcoded secrets are a MAJOR security risk:\n• Exposed in Git history (even if deleted later!)\n• Visible to anyone with code access\n• Can\'t be rotated without code changes\n• Often accidentally pushed to public repos\n\n💰 Real cost: Companies pay $1000s in AWS bills after leaked keys!',
                'fixSuggestion': f'✅ Modern Solution (2024 Best Practice):\n\n1. Use Environment Variables (.env files)\n2. Use Secret Management Services\n3. NEVER commit secrets to Git\n4. Rotate compromised secrets immediately',
                'codeExample': f'''// ❌ VULNERABLE CODE (What you have now):
const {secret_type.replace(" ", "_")} = "sk-1234567890abcdef";  // EXPOSED IN GIT!

// ✅ SECURE CODE (Modern approach):
// Option 1: Environment Variables (Best for most apps)
const {secret_type.replace(" ", "_")} = process.env.{secret_type.replace(" ", "_").upper()};

// Option 2: AWS Secrets Manager (Best for production)
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager();
const secret = await secretsManager.getSecretValue({{
  SecretId: '{secret_type.replace(" ", "-")}'
}}).promise();

// Option 3: .env file (Development only)
// Create .env file:
// {secret_type.replace(" ", "_").upper()}=your-secret-here
// Add .env to .gitignore!
require('dotenv').config();
const {secret_type.replace(" ", "_")} = process.env.{secret_type.replace(" ", "_").upper()};''',
                'bestPractice': f'''💡 Pro Tips for {secret_type.title()} Management:
• Add .env to .gitignore BEFORE first commit
• Use different secrets for dev/staging/production
• Rotate secrets every 90 days
• Use AWS Secrets Manager, Azure Key Vault, or HashiCorp Vault
• Enable secret scanning in GitHub (free!)
• Never log secrets (even in debug mode)''',
                'learnMore': 'https://owasp.org/www-community/vulnerabilities/Use_of_hard-coded_password',
                'mock_ai': True
            })
            break
    
    # Authentication Issues
    auth_patterns = [
        (r'(login|signin|authenticate)\s*\([^)]*\)\s*{[^}]*}(?!.*verify|check|validate)', 'missing_auth_check'),
        (r'password\s*==\s*["\'][^"\']{1,6}["\']', 'weak_password'),
        (r'if\s*\(\s*password\s*==\s*userInput\s*\)', 'plain_password_comparison')
    ]
    
    for pattern, auth_type in auth_patterns:
        match = re.search(pattern, code, re.IGNORECASE)
        if match:
            line_num = find_line_number(code, match.start())
            
            if auth_type == 'missing_auth_check':
                vulnerabilities.append({
                    'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
                    'type': 'security_vulnerability',
                    'category': 'auth_issue',
                    'severity': 'critical',
                    'title': 'Missing Authentication Check',
                    'description': 'Authentication function without proper validation',
                    'line': line_num,
                    'why_dangerous': '🚨 CRITICAL: Missing auth checks allow:\n• Unauthorized access to user accounts\n• Account takeover attacks\n• Bypass of security controls\n• Data breaches',
                    'fixSuggestion': 'Add proper authentication validation with secure password hashing',
                    'codeExample': '''// ❌ VULNERABLE CODE:
function login(username, password) {
  return { success: true };  // No validation!
}

// ✅ SECURE CODE:
async function login(username, password) {
  const user = await User.findOne({ username });
  if (!user) return { success: false, error: 'Invalid credentials' };
  
  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) return { success: false, error: 'Invalid credentials' };
  
  return { success: true, token: generateJWT(user) };
}''',
                    'bestPractice': '• Use bcrypt or argon2 for password hashing\n• Implement rate limiting\n• Use JWT or session tokens\n• Enable 2FA for sensitive operations',
                    'learnMore': 'https://owasp.org/www-project-top-ten/2017/A2_2017-Broken_Authentication',
                    'mock_ai': True
                })
            elif auth_type == 'weak_password':
                vulnerabilities.append({
                    'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
                    'type': 'security_vulnerability',
                    'category': 'auth_issue',
                    'severity': 'high',
                    'title': 'Weak Password Validation',
                    'description': 'Password validation allows weak passwords',
                    'line': line_num,
                    'why_dangerous': 'Weak passwords are easily cracked by brute force attacks',
                    'fixSuggestion': 'Enforce strong password policy: min 8 chars, uppercase, lowercase, numbers, special chars',
                    'codeExample': '''// ❌ VULNERABLE CODE:
if (password.length >= 4) { /* accept */ }

// ✅ SECURE CODE:
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$/;
if (!passwordRegex.test(password)) {
  throw new Error('Password must be 8+ chars with uppercase, lowercase, number, and special char');
}''',
                    'bestPractice': '• Use password strength libraries (zxcvbn)\n• Implement password history\n• Require password changes every 90 days',
                    'learnMore': 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html',
                    'mock_ai': True
                })
            break
    
    return vulnerabilities


def detect_performance_issues(code: str, language: str) -> List[Dict]:
    """Detects performance issues"""
    issues = []
    code_lower = code.lower()
    
    # N+1 Query Problem
    if re.search(r'for\s+.*in.*:\s*.*\.(query|find|get)\(', code_lower):
        issues.append({
            'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'performance_issue',
            'category': 'n_plus_one_query',
            'severity': 'high',
            'title': 'N+1 Query Problem',
            'description': 'Database query inside loop - causes multiple round trips',
            'why_dangerous': 'Severely impacts performance with large datasets. 1000 items = 1000 queries!',
            'fixSuggestion': 'Fetch all data in one query before the loop, or use JOIN/eager loading',
            'codeExample': '# BAD: for user in users: user.posts.all()\n# GOOD: users = User.objects.prefetch_related("posts")',
            'mock_ai': True
        })
    
    # Synchronous blocking operations
    if re.search(r'(requests\.get|fetch|http\.request)\s*\([^)]*\)', code) and 'async' not in code_lower:
        issues.append({
            'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'performance_issue',
            'category': 'blocking_operation',
            'severity': 'medium',
            'title': 'Blocking I/O Operation',
            'description': 'Synchronous HTTP request blocks execution',
            'why_dangerous': 'Slows down application, poor user experience',
            'fixSuggestion': 'Use async/await or Promise.all() for concurrent requests',
            'codeExample': '# BAD: response = requests.get(url)\n# GOOD: response = await aiohttp.get(url)',
            'mock_ai': True
        })
    
    # Inefficient array operations
    if re.search(r'\.push\s*\(.*\)\s*}', code) and 'for' in code_lower:
        issues.append({
            'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'performance_issue',
            'category': 'inefficient_loop',
            'severity': 'low',
            'title': 'Inefficient Array Operation',
            'description': 'Manual loop instead of built-in array methods',
            'why_dangerous': 'Slower and less readable than built-in methods',
            'fixSuggestion': 'Use map(), filter(), reduce() instead of manual loops',
            'codeExample': '# BAD: for item in items: result.push(item * 2)\n# GOOD: result = items.map(item => item * 2)',
            'mock_ai': True
        })
    
    return issues


def detect_reliability_risks(code: str, language: str) -> List[Dict]:
    """Detects reliability risks"""
    risks = []
    code_lower = code.lower()
    
    # Missing error handling
    has_try_catch = 'try' in code_lower and ('catch' in code_lower or 'except' in code_lower)
    has_risky_operations = any(op in code_lower for op in ['fetch', 'request', 'query', 'parse', 'json'])
    
    if has_risky_operations and not has_try_catch:
        # Find the risky operation line
        risky_ops = ['fetch', 'request', 'query', 'parse', 'json']
        for op in risky_ops:
            match = re.search(rf'\b{op}\b', code_lower)
            if match:
                line_num = find_line_number(code, match.start())
                break
        else:
            line_num = 1
            
        risks.append({
            'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'reliability_risk',
            'category': 'missing_error_handling',
            'severity': 'high',
            'title': 'Missing Error Handling',
            'description': 'Risky operations without try-catch blocks',
            'line': line_num,
            'why_dangerous': '⚠️ HIGH RISK: Unhandled errors cause:\n• Application crashes (bad user experience)\n• Data loss (incomplete transactions)\n• Security issues (error messages expose internals)\n• Difficult debugging (no error context)\n\n📊 Stats: 40% of production bugs are unhandled errors!',
            'fixSuggestion': '✅ Modern Solution (2024 Best Practice):\n\n1. Wrap ALL risky operations in try-catch\n2. Use async/await with proper error handling\n3. Implement global error handlers\n4. Log errors with context (user ID, timestamp, stack trace)',
            'codeExample': '''// ❌ VULNERABLE CODE (What you have now):
const data = JSON.parse(userInput);  // Crashes if invalid JSON!
const response = await fetch(apiUrl);  // Crashes if network fails!

// ✅ SECURE CODE (Modern approach):
// Option 1: Try-Catch with Specific Error Handling
try {
  const data = JSON.parse(userInput);
  const response = await fetch(apiUrl);
  
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  
  const result = await response.json();
  return result;
  
} catch (error) {
  if (error instanceof SyntaxError) {
    console.error('Invalid JSON:', error);
    return { error: 'Invalid data format' };
  }
  
  if (error.name === 'TypeError') {
    console.error('Network error:', error);
    return { error: 'Network connection failed' };
  }
  
  // Log unexpected errors
  console.error('Unexpected error:', error);
  throw error;  // Re-throw if you can't handle it
}

// Option 2: Promise-based Error Handling
fetch(apiUrl)
  .then(response => response.json())
  .then(data => processData(data))
  .catch(error => {
    console.error('Request failed:', error);
    showUserFriendlyError();
  });

// Option 3: Global Error Handler (React/Node.js)
process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
  // Send to error tracking service (Sentry, Rollbar)
});''',
            'bestPractice': '''💡 Pro Tips for Error Handling:
• Use error monitoring tools (Sentry, Rollbar, LogRocket)
• Create custom error classes for different error types
• Never show raw error messages to users (security risk!)
• Always log errors with context (user ID, action, timestamp)
• Use circuit breakers for external API calls
• Implement retry logic with exponential backoff
• Test error scenarios (network failures, invalid inputs)''',
            'learnMore': 'https://javascript.info/try-catch',
            'mock_ai': True
        })
    
    # Null/undefined checks
    if re.search(r'\.\w+\s*\(', code) and 'if' not in code_lower[:50]:
        match = re.search(r'\.\w+\s*\(', code)
        line_num = find_line_number(code, match.start()) if match else 1
        
        risks.append({
            'risk_id': f"risk_{int(datetime.utcnow().timestamp() * 1000)}",
            'type': 'reliability_risk',
            'category': 'null_pointer_risk',
            'severity': 'medium',
            'title': 'Potential Null/Undefined Access',
            'description': 'Method called without null check',
            'line': line_num,
            'why_dangerous': '⚠️ MEDIUM RISK: Null/undefined errors are:\n• #1 cause of JavaScript crashes\n• Hard to debug in production\n• Poor user experience (white screen)\n• Can cause data corruption\n\n"Cannot read property of undefined" - Most common JS error!',
            'fixSuggestion': '✅ Modern Solution (2024 Best Practice):\n\n1. Use Optional Chaining (?.) - ES2020 feature\n2. Use Nullish Coalescing (??) for defaults\n3. Add TypeScript for compile-time null checks\n4. Validate data at API boundaries',
            'codeExample': '''// ❌ VULNERABLE CODE (What you have now):
const name = user.profile.name;  // Crashes if user or profile is null!
const email = user.contact.email.toLowerCase();  // Multiple failure points!

// ✅ SECURE CODE (Modern approach):
// Option 1: Optional Chaining (Best - ES2020)
const name = user?.profile?.name;  // Returns undefined if any part is null
const email = user?.contact?.email?.toLowerCase();  // Safe!

// Option 2: Nullish Coalescing with Defaults
const name = user?.profile?.name ?? 'Anonymous';  // Default value
const email = user?.contact?.email ?? 'no-email@example.com';

// Option 3: Guard Clauses (Traditional)
if (!user || !user.profile) {
  console.error('User profile not found');
  return null;
}
const name = user.profile.name;

// Option 4: TypeScript (Best for large projects)
interface User {
  profile?: {
    name: string;
  };
}
const name = user?.profile?.name;  // TypeScript ensures safety!

// Option 5: Lodash get() (Legacy projects)
const name = _.get(user, 'profile.name', 'Anonymous');''',
            'bestPractice': '''💡 Pro Tips for Null Safety:
• Use TypeScript with strict null checks enabled
• Enable ESLint rule: no-unsafe-optional-chaining
• Validate API responses with Zod or Yup
• Use default parameters: function greet(name = 'Guest') {{}}
• Check array length before accessing: arr?.[0]
• Use Array.isArray() before array operations
• Consider using Maybe/Option types (fp-ts library)''',
            'learnMore': 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining',
            'mock_ai': True
        })
    
    return risks


def store_risk(session_id: str, user_id: str, risk: Dict):
    """Stores risk in DynamoDB with all metadata"""
    try:
        table = dynamodb.Table(RISKS_TABLE)
        
        item = {
            'session_id': session_id,
            'risk_id': risk['risk_id'],
            'user_id': user_id,
            'type': risk['type'],
            'category': risk['category'],
            'severity': risk['severity'],
            'title': risk['title'],
            'description': risk['description'],
            'line': risk.get('line', 0),
            'file_path': risk.get('file_path', 'unknown'),
            'language': risk.get('language', 'unknown'),
            'why_dangerous': risk.get('why_dangerous', ''),
            'fixSuggestion': risk.get('fixSuggestion', ''),
            'codeExample': risk.get('codeExample', ''),
            'bestPractice': risk.get('bestPractice', ''),
            'learnMore': risk.get('learnMore', ''),
            'timestamp': risk['detected_at'],
            'status': 'pending'  # pending, acknowledged, fixed
        }
        
        table.put_item(Item=item)
        print(f"Risk stored: {risk['risk_id']}")
        
    except Exception as e:
        print(f"Error storing risk: {e}")
