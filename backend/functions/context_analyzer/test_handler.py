"""
Test script for Context Analyzer Lambda
"""

import json
from handler import (
    analyze_naming_conventions,
    detect_state_management,
    detect_styling_approach,
    detect_testing_framework,
    extract_component_patterns,
    infer_architecture,
    calculate_similarity,
    analyze_codebase
)


def test_naming_conventions():
    """Test naming convention detection"""
    print("\n=== Testing Naming Convention Detection ===")
    
    files = [
        {
            'path': 'src/components/UserProfile.tsx',
            'content': '''
const userName = "John";
let userAge = 25;
const user_email = "john@example.com";

function getUserData() {
    return { userName, userAge };
}

function get_user_profile() {
    return user_email;
}

class UserProfile extends Component {
    render() {
        return <div>{userName}</div>;
    }
}
            ''',
            'language': 'typescript'
        },
        {
            'path': 'src/utils/helper-functions.js',
            'content': '''
const formatDate = (date) => {
    return date.toISOString();
};

const parseUserInput = (input) => {
    return input.trim();
};
            ''',
            'language': 'javascript'
        }
    ]
    
    result = analyze_naming_conventions(files)
    print(f"Naming conventions detected: {json.dumps(result, indent=2)}")
    
    # Assertions
    assert result['variables'] in ['camelCase', 'snake_case'], "Variables should be camelCase or snake_case"
    assert result['functions'] in ['camelCase', 'snake_case'], "Functions should be camelCase or snake_case"
    assert result['classes'] == 'PascalCase', "Classes should be PascalCase"
    assert result['files'] in ['kebab-case', 'PascalCase', 'camelCase'], "Files should have a recognized pattern"
    
    print("✅ Naming convention detection test passed!")


def test_state_management():
    """Test state management detection"""
    print("\n=== Testing State Management Detection ===")
    
    files = [
        {
            'path': 'src/store/index.ts',
            'content': '''
import { createStore } from 'redux';
import { useSelector, useDispatch } from 'react-redux';

const store = createStore(reducer);
            ''',
            'language': 'typescript'
        }
    ]
    
    result = detect_state_management(files)
    print(f"State management detected: {result}")
    
    assert result == 'redux', "Should detect Redux"
    print("✅ State management detection test passed!")


def test_styling_approach():
    """Test styling approach detection"""
    print("\n=== Testing Styling Approach Detection ===")
    
    files = [
        {
            'path': 'src/components/Button.tsx',
            'content': '''
import styled from 'styled-components';

const StyledButton = styled.button`
    background-color: blue;
    color: white;
`;
            ''',
            'language': 'typescript'
        }
    ]
    
    result = detect_styling_approach(files)
    print(f"Styling approach detected: {result}")
    
    assert result == 'styled_components', "Should detect styled-components"
    print("✅ Styling approach detection test passed!")


def test_testing_framework():
    """Test testing framework detection"""
    print("\n=== Testing Framework Detection ===")
    
    files = [
        {
            'path': 'src/components/Button.test.tsx',
            'content': '''
import { describe, it, expect } from 'vitest';

describe('Button', () => {
    it('should render correctly', () => {
        expect(true).toBe(true);
    });
});
            ''',
            'language': 'typescript'
        }
    ]
    
    result = detect_testing_framework(files)
    print(f"Testing framework detected: {result}")
    
    assert result == 'vitest', "Should detect Vitest"
    print("✅ Testing framework detection test passed!")


def test_component_patterns():
    """Test component pattern extraction"""
    print("\n=== Testing Component Pattern Extraction ===")
    
    files = [
        {
            'path': 'src/components/UserProfile.tsx',
            'content': '''
const UserProfile = (props) => {
    const [user, setUser] = useState(null);
    const data = useCustomData();
    
    return <div>{user?.name}</div>;
};

function withAuth(Component) {
    return (props) => <Component {...props} />;
}

const useCustomData = () => {
    return { data: [] };
};
            ''',
            'language': 'typescript'
        }
    ]
    
    result = extract_component_patterns(files)
    print(f"Component patterns detected: {json.dumps(result, indent=2)}")
    
    assert len(result) > 0, "Should detect at least one pattern"
    pattern_types = [p['pattern_type'] for p in result]
    assert 'functional_component' in pattern_types or 'hook_usage' in pattern_types, "Should detect functional components or hooks"
    
    print("✅ Component pattern extraction test passed!")


def test_architecture_inference():
    """Test architecture inference"""
    print("\n=== Testing Architecture Inference ===")
    
    files = [
        {
            'path': 'src/models/User.ts',
            'content': 'export class User {}',
            'language': 'typescript'
        },
        {
            'path': 'src/views/UserView.tsx',
            'content': 'export const UserView = () => <div />;',
            'language': 'typescript'
        },
        {
            'path': 'src/controllers/UserController.ts',
            'content': 'export class UserController {}',
            'language': 'typescript'
        }
    ]
    
    result = infer_architecture(files)
    print(f"Architecture detected: {json.dumps(result, indent=2)}")
    
    assert result['type'] in ['mvc', 'mvvm', 'clean', 'layered', 'unknown'], "Should detect a valid architecture type"
    assert len(result['layers']) > 0, "Should detect at least one layer"
    
    print("✅ Architecture inference test passed!")


def test_similarity_calculation():
    """Test code similarity calculation"""
    print("\n=== Testing Code Similarity Calculation ===")
    
    code1 = '''
function calculateTotal(items) {
    let total = 0;
    for (let item of items) {
        total += item.price;
    }
    return total;
}
    '''
    
    code2 = '''
function calculateSum(products) {
    let sum = 0;
    for (let product of products) {
        sum += product.price;
    }
    return sum;
}
    '''
    
    code3 = '''
function getUserName(user) {
    return user.name;
}
    '''
    
    similarity_high = calculate_similarity(code1, code2)
    similarity_low = calculate_similarity(code1, code3)
    
    print(f"Similarity between similar functions: {similarity_high:.2f}")
    print(f"Similarity between different functions: {similarity_low:.2f}")
    
    assert similarity_high > 0.7, "Similar code should have high similarity score"
    assert similarity_low < 0.5, "Different code should have low similarity score"
    
    print("✅ Code similarity calculation test passed!")


def test_full_analysis():
    """Test full codebase analysis"""
    print("\n=== Testing Full Codebase Analysis ===")
    
    files = [
        {
            'path': 'src/components/UserProfile.tsx',
            'content': '''
import React, { useState } from 'react';
import styled from 'styled-components';

const StyledDiv = styled.div`
    padding: 20px;
`;

const UserProfile = ({ userId }) => {
    const [userData, setUserData] = useState(null);
    
    return <StyledDiv>{userData?.name}</StyledDiv>;
};

export default UserProfile;
            ''',
            'language': 'typescript'
        },
        {
            'path': 'src/components/UserProfile.test.tsx',
            'content': '''
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import UserProfile from './UserProfile';

describe('UserProfile', () => {
    it('should render', () => {
        const { container } = render(<UserProfile userId="123" />);
        expect(container).toBeTruthy();
    });
});
            ''',
            'language': 'typescript'
        },
        {
            'path': 'src/store/userSlice.ts',
            'content': '''
import { createSlice } from '@reduxjs/toolkit';

const userSlice = createSlice({
    name: 'user',
    initialState: {},
    reducers: {}
});

export default userSlice.reducer;
            ''',
            'language': 'typescript'
        }
    ]
    
    result = analyze_codebase(files)
    print(f"Full analysis result: {json.dumps(result, indent=2)}")
    
    assert 'naming_conventions' in result, "Should include naming conventions"
    assert 'state_management' in result, "Should include state management"
    assert 'styling' in result, "Should include styling approach"
    assert 'testing' in result, "Should include testing framework"
    assert 'component_patterns' in result, "Should include component patterns"
    assert 'architecture' in result, "Should include architecture"
    
    print("✅ Full codebase analysis test passed!")


def run_all_tests():
    """Run all tests"""
    print("=" * 60)
    print("Context Analyzer Lambda - Test Suite")
    print("=" * 60)
    
    try:
        test_naming_conventions()
        test_state_management()
        test_styling_approach()
        test_testing_framework()
        test_component_patterns()
        test_architecture_inference()
        test_similarity_calculation()
        test_full_analysis()
        
        print("\n" + "=" * 60)
        print("✅ ALL TESTS PASSED!")
        print("=" * 60)
        
    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}")
        raise
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        raise


if __name__ == '__main__':
    run_all_tests()
