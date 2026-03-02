# Test Utilities Documentation

This directory contains test utilities and mocks for the AI Integration Completion testing suite.

## Files

### testHelpers.ts
Contains helper functions for creating mock objects and test data.

**Key Functions:**

- `createMockEditor(options)` - Creates a mock VS Code text editor
- `createMockSymbol(name, kind, range, children)` - Creates a mock document symbol
- `createMockCode(language, functionName)` - Generates mock code in various languages
- `createMockClaudeResponse(overrides)` - Creates a mock Claude API response
- `createMockVoiceResponse(overrides)` - Creates a mock voice explanation response
- `createMockSignal(type, overrides)` - Creates a mock progressive signal
- `createMockAxiosResponse(data, status)` - Creates a mock axios response
- `createMockAxiosError(message, code, status)` - Creates a mock axios error
- `createMockContext()` - Creates a mock VS Code extension context
- `waitFor(ms)` - Utility for waiting in async tests

**Example Usage:**

```typescript
import { createMockEditor, createMockClaudeResponse } from './utils/testHelpers';

describe('My Test', () => {
  it('should work with mock editor', () => {
    const editor = createMockEditor({
      document: {
        languageId: 'typescript',
        fileName: 'test.ts'
      }
    });
    
    expect(editor.document.languageId).toBe('typescript');
  });
  
  it('should work with mock Claude response', () => {
    const response = createMockClaudeResponse({
      explanation: 'Custom explanation'
    });
    
    expect(response.success).toBe(true);
    expect(response.explanation).toBe('Custom explanation');
  });
});
```

### mocks.ts
Contains mock class implementations for testing services.

**Key Classes:**

- `MockGuardianAPI` - Mock implementation of GuardianAPI service
- `MockContextBuilder` - Mock implementation of ContextBuilder service
- `MockAudioPlayer` - Mock implementation of AudioPlayer component
- `MockPromptTemplates` - Mock implementation of PromptTemplates service

**Example Usage:**

```typescript
import { MockGuardianAPI } from './utils/mocks';

describe('My Test', () => {
  it('should call GuardianAPI', async () => {
    const api = new MockGuardianAPI();
    
    // Set up mock response
    api.setMockResponse('getClaudeExplanation', {
      success: true,
      explanation: 'Test explanation'
    });
    
    // Call the API
    const result = await api.getClaudeExplanation({
      code: 'test code',
      context: {},
      style: 'teacher',
      language: 'english'
    });
    
    // Verify the result
    expect(result.success).toBe(true);
    expect(result.explanation).toBe('Test explanation');
    
    // Check call history
    const history = api.getCallHistory();
    expect(history).toHaveLength(1);
    expect(history[0].method).toBe('getClaudeExplanation');
  });
});
```

## Running Tests

### Run all tests
```bash
npm run test:jest
```

### Run unit tests only
```bash
npm run test:unit
```

### Run property-based tests only
```bash
npm run test:property
```

### Run integration tests only
```bash
npm run test:integration
```

### Run tests with coverage
```bash
npm run test:jest:coverage
```

### Run tests in watch mode
```bash
npm run test:jest:watch
```

## Writing Tests

### Unit Tests

Unit tests should be named `*.test.ts` and placed alongside the code they test or in the `src/test` directory.

```typescript
import { MyClass } from '../services/MyClass';
import { createMockEditor } from './utils/testHelpers';

describe('MyClass', () => {
  let instance: MyClass;
  
  beforeEach(() => {
    instance = new MyClass();
  });
  
  it('should do something', () => {
    const result = instance.doSomething();
    expect(result).toBe(expected);
  });
});
```

### Property-Based Tests

Property-based tests should be named `*property*.test.ts` and use fast-check.

```typescript
import * as fc from 'fast-check';

describe('Property Tests', () => {
  it('should satisfy property X', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.integer(),
        (str, num) => {
          // Property that should hold for all inputs
          return someFunction(str, num) >= 0;
        }
      ),
      { numRuns: 100 } // Run 100 test cases
    );
  });
});
```

### Integration Tests

Integration tests should be named `*integration*.test.ts` and test multiple components together.

```typescript
import { ComponentA } from '../services/ComponentA';
import { ComponentB } from '../services/ComponentB';

describe('Integration Tests', () => {
  it('should integrate A and B', async () => {
    const a = new ComponentA();
    const b = new ComponentB(a);
    
    const result = await b.doSomethingWithA();
    expect(result).toBeDefined();
  });
});
```

## Coverage Thresholds

The project has the following coverage thresholds:

- **Branches**: 75%
- **Functions**: 85%
- **Lines**: 80%
- **Statements**: 80%

Tests will fail if coverage falls below these thresholds.

## Best Practices

1. **Use descriptive test names** - Test names should clearly describe what is being tested
2. **One assertion per test** - Keep tests focused on a single behavior
3. **Use beforeEach/afterEach** - Set up and tear down test state properly
4. **Mock external dependencies** - Use the provided mocks for VS Code API and services
5. **Test edge cases** - Include tests for empty inputs, null values, errors, etc.
6. **Use property-based tests** - For testing universal properties across many inputs
7. **Keep tests fast** - Unit tests should run in milliseconds
8. **Document complex tests** - Add comments explaining non-obvious test logic
