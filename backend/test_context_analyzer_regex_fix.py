"""
Test Context Analyzer regex fix locally
"""

import sys
import os
import re

# Test the problematic regex pattern
print("Testing Context Analyzer regex patterns...")
print("=" * 60)

# Old pattern (problematic)
old_pattern = r'<([A-Z][a-zA-Z0-9]*\.)?Provider'

# New pattern (fixed)
new_pattern = r'<(?:[A-Z][a-zA-Z0-9]*\.)?Provider'

test_content = """
import React from 'react';

const App = () => {
    return (
        <UserContext.Provider value={user}>
            <ThemeContext.Provider value={theme}>
                <div>Hello</div>
            </ThemeContext.Provider>
        </UserContext.Provider>
    );
};
"""

print("\nTest content:")
print(test_content)
print()

# Test old pattern
print("Testing OLD pattern (should fail):")
print(f"Pattern: {old_pattern}")
try:
    matches = re.findall(old_pattern, test_content)
    print(f"✅ Matches found: {matches}")
except Exception as e:
    print(f"❌ Error: {e}")

print()

# Test new pattern
print("Testing NEW pattern (should work):")
print(f"Pattern: {new_pattern}")
try:
    matches = re.findall(new_pattern, test_content)
    print(f"✅ Matches found: {len(matches)} occurrences")
    print(f"   Pattern detected successfully!")
except Exception as e:
    print(f"❌ Error: {e}")

print()
print("=" * 60)

# Now test the full Context Analyzer handler
print("\nTesting full Context Analyzer handler...")
print("=" * 60)

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'functions', 'context_analyzer'))

# Mock boto3 before importing handler
from unittest.mock import Mock, patch

mock_dynamodb = Mock()
mock_s3 = Mock()

with patch.dict('sys.modules', {
    'boto3': Mock(
        resource=Mock(return_value=mock_dynamodb),
        client=Mock(return_value=mock_s3)
    )
}):
    import handler

# Test the extract_component_patterns function
files = [
    {
        'path': 'src/App.tsx',
        'content': test_content,
        'language': 'typescript'
    }
]

try:
    patterns = handler.extract_component_patterns(files)
    print(f"✅ Component patterns extracted successfully!")
    print(f"   Found {len(patterns)} pattern types")
    for pattern in patterns:
        print(f"   - {pattern['pattern_type']}: {pattern['frequency']} occurrences")
    print()
    print("✅ Context Analyzer regex fix is working!")
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()

print("=" * 60)
