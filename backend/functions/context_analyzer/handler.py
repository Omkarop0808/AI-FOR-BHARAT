"""
CodePartner - Context Analyzer Lambda Function
Scans codebases to understand patterns, naming conventions, frameworks, and detect similar code
"""

import json
import os
import re
from datetime import datetime
from typing import Dict, List, Tuple
from collections import Counter, defaultdict
import difflib

import boto3

dynamodb = boto3.resource('dynamodb', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))
s3_client = boto3.client('s3', region_name=os.environ.get('AWS_REGION', 'ap-south-1'))

CONTEXT_TABLE = os.environ.get('CONTEXT_TABLE', 'CodePartner-Context-dev')
CONTEXT_BUCKET = os.environ.get('CONTEXT_BUCKET', 'codepartner-context-dev')


def lambda_handler(event, context):
    """Main Lambda handler for context analysis"""
    try:
        # Extract project_id from path parameters
        path_params = event.get('pathParameters', {})
        project_id = path_params.get('projectId')
        
        if not project_id:
            return {
                'statusCode': 400,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps({'error': 'Missing project_id'})
            }
        
        # Check if we have cached context
        cached_context = get_cached_context(project_id)
        if cached_context:
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps(cached_context)
            }
        
        # For POST requests, analyze the provided files
        if event.get('httpMethod') == 'POST':
            body = json.loads(event['body']) if isinstance(event['body'], str) else event['body']
            files = body.get('files', [])
            
            if not files:
                return {
                    'statusCode': 400,
                    'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                    'body': json.dumps({'error': 'No files provided for analysis'})
                }
            
            # Analyze the codebase
            start_time = datetime.utcnow()
            patterns = analyze_codebase(files)
            scan_duration = int((datetime.utcnow() - start_time).total_seconds() * 1000)
            
            # Store patterns in DynamoDB
            store_patterns(project_id, patterns, len(files), scan_duration)
            
            response_data = {
                'success': True,
                'project_id': project_id,
                'patterns': patterns,
                'scan_stats': {
                    'files_scanned': len(files),
                    'scan_duration_ms': scan_duration,
                    'last_updated': datetime.utcnow().isoformat()
                }
            }
            
            return {
                'statusCode': 200,
                'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
                'body': json.dumps(response_data)
            }
        
        # For GET requests, return cached data or error
        return {
            'statusCode': 404,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': 'No context data found for this project'})
        }
        
    except Exception as e:
        print(f"Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return {
            'statusCode': 500,
            'headers': {'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*'},
            'body': json.dumps({'error': str(e)})
        }


def get_cached_context(project_id: str) -> Dict:
    """Retrieve cached context from DynamoDB"""
    try:
        table = dynamodb.Table(CONTEXT_TABLE)
        
        # Get all context types for this project
        response = table.query(
            KeyConditionExpression='project_id = :pid',
            ExpressionAttributeValues={':pid': project_id}
        )
        
        if not response.get('Items'):
            return None
        
        # Reconstruct the patterns from stored items
        patterns = {}
        scan_stats = {}
        
        for item in response['Items']:
            context_type = item['context_type']
            if context_type == 'scan_stats':
                scan_stats = item.get('data', {})
            else:
                patterns[context_type] = item.get('data', {})
        
        if not patterns:
            return None
        
        return {
            'success': True,
            'project_id': project_id,
            'patterns': patterns,
            'scan_stats': scan_stats
        }
        
    except Exception as e:
        print(f"Error retrieving cached context: {e}")
        return None


def analyze_codebase(files: List[Dict]) -> Dict:
    """
    Analyze codebase files to extract patterns
    files: List of {path: str, content: str, language: str}
    """
    # Limit to 1000 files for performance
    files = files[:1000]
    
    patterns = {
        'naming_conventions': analyze_naming_conventions(files),
        'state_management': detect_state_management(files),
        'styling': detect_styling_approach(files),
        'testing': detect_testing_framework(files),
        'component_patterns': extract_component_patterns(files),
        'architecture': infer_architecture(files)
    }
    
    return patterns


def analyze_naming_conventions(files: List[Dict]) -> Dict:
    """
    Detect naming conventions used in the codebase
    Sub-task 5.2: Implement naming convention detection
    """
    variable_patterns = Counter()
    function_patterns = Counter()
    class_patterns = Counter()
    file_patterns = Counter()
    
    for file_info in files:
        content = file_info.get('content', '')
        file_path = file_info.get('path', '')
        language = file_info.get('language', '')
        
        # Analyze file naming
        file_name = os.path.basename(file_path)
        if '-' in file_name:
            file_patterns['kebab-case'] += 1
        elif '_' in file_name:
            file_patterns['snake_case'] += 1
        elif file_name and file_name[0].isupper():
            file_patterns['PascalCase'] += 1
        elif file_name and file_name[0].islower() and any(c.isupper() for c in file_name):
            file_patterns['camelCase'] += 1
        
        # Skip if no content
        if not content:
            continue
        
        # Detect variable naming patterns
        # Match variable declarations: var/let/const name = ..., name: type, etc.
        var_patterns = [
            r'\b(?:var|let|const)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)',  # JS/TS
            r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*',  # Python, general
            r'\b(?:int|string|bool|float|double)\s+([a-zA-Z_][a-zA-Z0-9_]*)'  # Java, C#
        ]
        
        for pattern in var_patterns:
            matches = re.findall(pattern, content)
            for var_name in matches:
                if '_' in var_name:
                    variable_patterns['snake_case'] += 1
                elif var_name and var_name[0].isupper():
                    variable_patterns['PascalCase'] += 1
                elif var_name and var_name[0].islower() and any(c.isupper() for c in var_name):
                    variable_patterns['camelCase'] += 1
        
        # Detect function naming patterns
        func_patterns = [
            r'\bfunction\s+([a-zA-Z_$][a-zA-Z0-9_$]*)',  # JS function
            r'\b(?:async\s+)?def\s+([a-zA-Z_][a-zA-Z0-9_]*)',  # Python
            r'\b(?:public|private|protected)?\s*(?:static\s+)?(?:async\s+)?(?:\w+\s+)?([a-zA-Z_][a-zA-Z0-9_]*)\s*\(',  # Java/C#
            r'\bconst\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\('  # Arrow functions
        ]
        
        for pattern in func_patterns:
            matches = re.findall(pattern, content)
            for func_name in matches:
                if '_' in func_name:
                    function_patterns['snake_case'] += 1
                elif func_name and func_name[0].isupper():
                    function_patterns['PascalCase'] += 1
                elif func_name and func_name[0].islower() and any(c.isupper() for c in func_name):
                    function_patterns['camelCase'] += 1
        
        # Detect class naming patterns
        class_patterns_regex = [
            r'\bclass\s+([A-Z][a-zA-Z0-9_]*)',  # Most languages
            r'\binterface\s+([A-Z][a-zA-Z0-9_]*)',  # TypeScript/Java
            r'\benum\s+([A-Z][a-zA-Z0-9_]*)'  # TypeScript/Java
        ]
        
        for pattern in class_patterns_regex:
            matches = re.findall(pattern, content)
            for class_name in matches:
                if '_' in class_name:
                    class_patterns['snake_case'] += 1
                else:
                    class_patterns['PascalCase'] += 1
    
    # Determine dominant patterns
    def get_dominant_pattern(counter):
        if not counter:
            return 'unknown'
        return counter.most_common(1)[0][0]
    
    return {
        'variables': get_dominant_pattern(variable_patterns),
        'functions': get_dominant_pattern(function_patterns),
        'classes': get_dominant_pattern(class_patterns),
        'files': get_dominant_pattern(file_patterns)
    }


def detect_state_management(files: List[Dict]) -> str:
    """
    Detect state management approach
    Sub-task 5.3: Implement framework and library detection (state management)
    """
    state_indicators = {
        'redux': ['createStore', 'useSelector', 'useDispatch', 'redux', '@reduxjs/toolkit'],
        'context_api': ['createContext', 'useContext', 'Context.Provider'],
        'mobx': ['observable', 'makeObservable', 'observer', 'mobx'],
        'zustand': ['create(', 'zustand'],
        'recoil': ['atom(', 'useRecoilState', 'recoil'],
        'jotai': ['atom(', 'useAtom', 'jotai']
    }
    
    scores = Counter()
    
    for file_info in files:
        content = file_info.get('content', '')
        if not content:
            continue
        
        for state_type, indicators in state_indicators.items():
            for indicator in indicators:
                if indicator in content:
                    scores[state_type] += 1
    
    if not scores:
        return 'none'
    
    return scores.most_common(1)[0][0]


def detect_styling_approach(files: List[Dict]) -> str:
    """
    Detect styling methodology
    Sub-task 5.3: Implement framework and library detection (styling)
    """
    styling_indicators = {
        'css_modules': ['.module.css', '.module.scss', 'styles.'],
        'styled_components': ['styled-components', 'styled.', 'css`'],
        'tailwind': ['tailwindcss', r'className=".*(?:flex|grid|p-|m-|text-|bg-)"'],
        'emotion': ['@emotion', 'css({', 'jsx`'],
        'sass': ['.scss', '.sass', '@mixin', '@include'],
        'less': ['.less'],
        'css': ['.css']
    }
    
    scores = Counter()
    
    for file_info in files:
        content = file_info.get('content', '')
        file_path = file_info.get('path', '')
        
        if not content and not file_path:
            continue
        
        for style_type, indicators in styling_indicators.items():
            for indicator in indicators:
                # Check file path
                if indicator.startswith('.') and file_path.endswith(indicator):
                    scores[style_type] += 2
                # Check content - use literal search first, then try regex for patterns starting with r'
                elif indicator in content:
                    scores[style_type] += 1
                elif indicator.startswith('r\'') or indicator.startswith('r"'):
                    # This is a regex pattern, use re.search
                    try:
                        if re.search(indicator[2:-1], content):  # Remove r' and '
                            scores[style_type] += 1
                    except re.error:
                        pass  # Skip invalid regex patterns
    
    if not scores:
        return 'none'
    
    return scores.most_common(1)[0][0]


def detect_testing_framework(files: List[Dict]) -> str:
    """
    Detect testing framework
    Sub-task 5.3: Implement framework and library detection (testing)
    """
    testing_indicators = {
        'jest': ['jest', 'describe(', 'it(', 'test(', 'expect('],
        'vitest': ['vitest', 'describe(', 'it(', 'test(', 'expect('],
        'mocha': ['mocha', 'describe(', 'it('],
        'pytest': ['pytest', 'def test_', 'import pytest'],
        'unittest': ['unittest', 'TestCase', 'def test_'],
        'jasmine': ['jasmine', 'describe(', 'it(', 'expect('],
        'cypress': ['cypress', 'cy.'],
        'playwright': ['playwright', '@playwright/test']
    }
    
    scores = Counter()
    
    for file_info in files:
        content = file_info.get('content', '')
        file_path = file_info.get('path', '')
        
        # Prioritize test files
        is_test_file = any(pattern in file_path.lower() for pattern in ['.test.', '.spec.', '_test.', 'test_'])
        
        if not content:
            continue
        
        for framework, indicators in testing_indicators.items():
            for indicator in indicators:
                if indicator in content:
                    weight = 2 if is_test_file else 1
                    scores[framework] += weight
    
    if not scores:
        return 'none'
    
    return scores.most_common(1)[0][0]


def extract_component_patterns(files: List[Dict]) -> List[Dict]:
    """
    Extract common component patterns from codebase
    Sub-task 5.4: Implement component pattern extraction
    """
    patterns = []
    pattern_counter = Counter()
    pattern_examples = defaultdict(list)
    
    # Common React/Vue component patterns
    component_patterns = {
        'functional_component': r'(?:const|function)\s+([A-Z][a-zA-Z0-9]*)\s*=\s*\([^)]*\)\s*=>',
        'class_component': r'class\s+([A-Z][a-zA-Z0-9]*)\s+extends\s+(?:React\.)?Component',
        'hook_usage': r'use[A-Z][a-zA-Z0-9]*\(',
        'hoc_pattern': r'with[A-Z][a-zA-Z0-9]*\(',
        'render_props': r'render\s*=\s*\{',
        'context_provider': r'<(?:[A-Z][a-zA-Z0-9]*\.)?Provider',
        'custom_hook': r'(?:export\s+)?(?:const|function)\s+(use[A-Z][a-zA-Z0-9]*)',
        'async_component': r'(?:async\s+)?(?:const|function)\s+([A-Z][a-zA-Z0-9]*)\s*=\s*async'
    }
    
    for file_info in files:
        content = file_info.get('content', '')
        file_path = file_info.get('path', '')
        
        if not content:
            continue
        
        for pattern_type, regex in component_patterns.items():
            matches = re.findall(regex, content)
            if matches:
                pattern_counter[pattern_type] += len(matches)
                # Store examples (limit to 3 per pattern)
                if len(pattern_examples[pattern_type]) < 3:
                    for match in matches[:3 - len(pattern_examples[pattern_type])]:
                        example = match if isinstance(match, str) else match[0] if match else ''
                        if example:
                            pattern_examples[pattern_type].append(f"{file_path}: {example}")
    
    # Convert to list format
    for pattern_type, frequency in pattern_counter.most_common(10):
        patterns.append({
            'pattern_type': pattern_type,
            'examples': pattern_examples[pattern_type],
            'frequency': frequency
        })
    
    return patterns


def infer_architecture(files: List[Dict]) -> Dict:
    """
    Infer architecture type from project structure
    Sub-task 5.1: Implement project structure scanning (architecture inference)
    """
    # Analyze directory structure
    directories = set()
    for file_info in files:
        file_path = file_info.get('path', '')
        if '/' in file_path:
            parts = file_path.split('/')
            for i in range(len(parts) - 1):
                directories.add('/'.join(parts[:i+1]))
    
    # Common architecture patterns
    architecture_indicators = {
        'mvc': ['models', 'views', 'controllers'],
        'mvvm': ['models', 'views', 'viewmodels'],
        'clean': ['domain', 'data', 'presentation', 'entities', 'usecases'],
        'layered': ['api', 'service', 'repository', 'model'],
        'feature_based': ['features', 'modules'],
        'domain_driven': ['domain', 'infrastructure', 'application']
    }
    
    scores = Counter()
    detected_layers = []
    
    for arch_type, indicators in architecture_indicators.items():
        matches = 0
        for indicator in indicators:
            if any(indicator in dir_path.lower() for dir_path in directories):
                matches += 1
                if indicator not in detected_layers:
                    detected_layers.append(indicator)
        
        if matches > 0:
            scores[arch_type] = matches
    
    if not scores:
        return {
            'type': 'unknown',
            'layers': list(directories)[:10]  # Return first 10 directories
        }
    
    return {
        'type': scores.most_common(1)[0][0],
        'layers': detected_layers
    }


def calculate_similarity(code1: str, code2: str) -> float:
    """
    Calculate similarity between two code snippets using Levenshtein distance
    Sub-task 5.5: Implement similar code detection
    """
    # Normalize code (remove whitespace, comments)
    def normalize(code):
        # Remove comments
        code = re.sub(r'//.*?$', '', code, flags=re.MULTILINE)
        code = re.sub(r'/\*.*?\*/', '', code, flags=re.DOTALL)
        code = re.sub(r'#.*?$', '', code, flags=re.MULTILINE)
        # Remove extra whitespace
        code = re.sub(r'\s+', ' ', code)
        return code.strip()
    
    norm1 = normalize(code1)
    norm2 = normalize(code2)
    
    # Use difflib for similarity
    similarity = difflib.SequenceMatcher(None, norm1, norm2).ratio()
    return similarity


def detect_similar_code(files: List[Dict], threshold: float = 0.7) -> List[Dict]:
    """
    Detect similar code across files
    Sub-task 5.5: Implement similar code detection
    """
    similar_matches = []
    
    # Extract functions from files
    functions = []
    for file_info in files:
        content = file_info.get('content', '')
        file_path = file_info.get('path', '')
        
        if not content:
            continue
        
        # Extract function definitions (simplified)
        func_patterns = [
            r'function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\([^)]*\)\s*\{([^}]+)\}',
            r'def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\([^)]*\):\s*([^\n]+(?:\n(?:    |\t)[^\n]+)*)',
            r'const\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*\([^)]*\)\s*=>\s*\{([^}]+)\}'
        ]
        
        for pattern in func_patterns:
            matches = re.findall(pattern, content, re.MULTILINE)
            for func_name, func_body in matches:
                functions.append({
                    'file_path': file_path,
                    'function_name': func_name,
                    'body': func_body
                })
    
    # Compare functions (limit comparisons for performance)
    max_comparisons = 1000
    comparisons = 0
    
    for i in range(len(functions)):
        if comparisons >= max_comparisons:
            break
        
        for j in range(i + 1, len(functions)):
            if comparisons >= max_comparisons:
                break
            
            func1 = functions[i]
            func2 = functions[j]
            
            # Skip if same file
            if func1['file_path'] == func2['file_path']:
                continue
            
            similarity = calculate_similarity(func1['body'], func2['body'])
            comparisons += 1
            
            if similarity >= threshold:
                similar_matches.append({
                    'file_path': func2['file_path'],
                    'function_name': func2['function_name'],
                    'similarity_score': round(similarity, 2),
                    'description': f"Similar to {func1['function_name']} in {func1['file_path']}"
                })
    
    # Return top 10 matches
    similar_matches.sort(key=lambda x: x['similarity_score'], reverse=True)
    return similar_matches[:10]


def store_patterns(project_id: str, patterns: Dict, files_scanned: int, scan_duration_ms: int):
    """
    Store patterns in DynamoDB
    Sub-task 5.6: Add context storage to DynamoDB
    """
    try:
        table = dynamodb.Table(CONTEXT_TABLE)
        timestamp = datetime.utcnow().isoformat()
        
        # Store each pattern type separately for efficient querying
        for context_type, data in patterns.items():
            item = {
                'project_id': project_id,
                'context_type': context_type,
                'data': data,
                'last_updated': timestamp
            }
            table.put_item(Item=item)
        
        # Store scan statistics
        scan_stats = {
            'project_id': project_id,
            'context_type': 'scan_stats',
            'data': {
                'files_scanned': files_scanned,
                'scan_duration_ms': scan_duration_ms,
                'last_updated': timestamp
            },
            'last_updated': timestamp
        }
        table.put_item(Item=scan_stats)
        
        print(f"Patterns stored for project: {project_id}")
        
    except Exception as e:
        print(f"Error storing patterns: {e}")
        raise
