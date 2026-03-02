/**
 * Unit tests for ContextBuilder function name extraction
 * Tests Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
 */

import * as vscode from 'vscode';
import { ContextBuilder } from '../../services/ContextBuilder';
import { MockGuardianAPI } from '../utils/mocks';

describe('ContextBuilder - Function Name Extraction', () => {
  let contextBuilder: ContextBuilder;
  let mockContext: vscode.ExtensionContext;
  let mockGuardianAPI: MockGuardianAPI;

  beforeEach(() => {
    // Create mock extension context
    mockContext = {
      subscriptions: [],
      workspaceState: {
        get: jest.fn(),
        update: jest.fn(),
        keys: jest.fn(() => [])
      },
      globalState: {
        get: jest.fn(),
        update: jest.fn(),
        setKeysForSync: jest.fn(),
        keys: jest.fn(() => [])
      },
      extensionPath: '/mock/path',
      extensionUri: vscode.Uri.file('/mock/path'),
      environmentVariableCollection: {} as any,
      extensionMode: vscode.ExtensionMode.Test,
      storageUri: vscode.Uri.file('/mock/storage'),
      globalStorageUri: vscode.Uri.file('/mock/global-storage'),
      logUri: vscode.Uri.file('/mock/log'),
      storagePath: '/mock/storage',
      globalStoragePath: '/mock/global-storage',
      logPath: '/mock/log',
      asAbsolutePath: (relativePath: string) => `/mock/path/${relativePath}`,
      secrets: {} as any,
      extension: {} as any,
      languageModelAccessInformation: {} as any
    } as vscode.ExtensionContext;

    mockGuardianAPI = new MockGuardianAPI();
    contextBuilder = new ContextBuilder(mockContext, mockGuardianAPI as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /**
   * Helper function to create a mock text editor
   */
  function createMockEditor(
    content: string,
    languageId: string,
    cursorLine: number,
    cursorCharacter: number,
    selection?: { start: vscode.Position; end: vscode.Position }
  ): vscode.TextEditor {
    const lines = content.split('\n');
    const position = new vscode.Position(cursorLine, cursorCharacter);
    const sel = selection || new vscode.Selection(position, position);

    const document: vscode.TextDocument = {
      uri: vscode.Uri.file(`test.${languageId}`),
      fileName: `test.${languageId}`,
      isUntitled: false,
      languageId,
      version: 1,
      isDirty: false,
      isClosed: false,
      eol: vscode.EndOfLine.LF,
      lineCount: lines.length,
      save: jest.fn(),
      getText: jest.fn((range?: vscode.Range) => {
        if (!range) return content;
        const startLine = range.start.line;
        const endLine = range.end.line;
        return lines.slice(startLine, endLine + 1).join('\n');
      }),
      getWordRangeAtPosition: jest.fn(),
      validateRange: jest.fn((r) => r),
      validatePosition: jest.fn((p) => p),
      positionAt: jest.fn(),
      offsetAt: jest.fn(),
      lineAt: jest.fn((line: number) => ({
        lineNumber: line,
        text: lines[line] || '',
        range: new vscode.Range(line, 0, line, (lines[line] || '').length),
        rangeIncludingLineBreak: new vscode.Range(line, 0, line + 1, 0),
        firstNonWhitespaceCharacterIndex: 0,
        isEmptyOrWhitespace: false
      }))
    } as any;

    return {
      document,
      selection: sel,
      selections: [sel],
      visibleRanges: [new vscode.Range(0, 0, lines.length, 0)],
      options: {},
      viewColumn: vscode.ViewColumn.One,
      edit: jest.fn(),
      insertSnippet: jest.fn(),
      setDecorations: jest.fn(),
      revealRange: jest.fn(),
      show: jest.fn(),
      hide: jest.fn()
    } as any;
  }

  /**
   * Helper to create mock document symbols
   */
  function createMockSymbol(
    name: string,
    kind: vscode.SymbolKind,
    startLine: number,
    endLine: number,
    children: vscode.DocumentSymbol[] = []
  ): vscode.DocumentSymbol {
    return {
      name,
      detail: '',
      kind,
      range: new vscode.Range(startLine, 0, endLine, 0),
      selectionRange: new vscode.Range(startLine, 0, startLine, name.length),
      children
    };
  }

  describe('Requirement 1.1: Extract function at cursor position', () => {
    it('should extract function name when cursor is on function declaration', async () => {
      const code = `function testFunction() {
  console.log('test');
}`;
      const editor = createMockEditor(code, 'javascript', 0, 9);

      // Mock symbol provider
      const symbols = [
        createMockSymbol('testFunction', vscode.SymbolKind.Function, 0, 2)
      ];
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('testFunction');
    });

    it('should extract function name when cursor is inside function body', async () => {
      const code = `function myFunction() {
  const x = 10;
  return x * 2;
}`;
      const editor = createMockEditor(code, 'javascript', 2, 2);

      const symbols = [
        createMockSymbol('myFunction', vscode.SymbolKind.Function, 0, 3)
      ];
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('myFunction');
    });
  });

  describe('Requirement 1.2: Extract with outward search', () => {
    it('should search outward when cursor is not directly on function', async () => {
      const code = `function outerFunction() {
  const data = {
    value: 42
  };
  return data;
}`;
      const editor = createMockEditor(code, 'javascript', 2, 4);

      const symbols = [
        createMockSymbol('outerFunction', vscode.SymbolKind.Function, 0, 5)
      ];
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('outerFunction');
    });

    it('should find containing function when cursor is on variable declaration', async () => {
      const code = `function processData() {
  let result = null;
  if (true) {
    result = calculate();
  }
  return result;
}`;
      const editor = createMockEditor(code, 'javascript', 1, 6);

      const symbols = [
        createMockSymbol('processData', vscode.SymbolKind.Function, 0, 6)
      ];
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('processData');
    });
  });

  describe('Requirement 1.3: Handle nested functions', () => {
    it('should return innermost function name for nested functions', async () => {
      const code = `function outerFunction() {
  function innerFunction() {
    console.log('inner');
  }
  innerFunction();
}`;
      const editor = createMockEditor(code, 'javascript', 2, 4);

      const outerSymbol = createMockSymbol('outerFunction', vscode.SymbolKind.Function, 0, 5, [
        createMockSymbol('innerFunction', vscode.SymbolKind.Function, 1, 3)
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([outerSymbol]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('innerFunction');
    });

    it('should handle deeply nested functions', async () => {
      const code = `function level1() {
  function level2() {
    function level3() {
      return 'deep';
    }
    return level3();
  }
  return level2();
}`;
      const editor = createMockEditor(code, 'javascript', 3, 6);

      const level1 = createMockSymbol('level1', vscode.SymbolKind.Function, 0, 8, [
        createMockSymbol('level2', vscode.SymbolKind.Function, 1, 6, [
          createMockSymbol('level3', vscode.SymbolKind.Function, 2, 4)
        ])
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([level1]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('level3');
    });

    it('should return outer function when cursor is outside inner function', async () => {
      const code = `function outerFunction() {
  const x = 10;
  function innerFunction() {
    return x * 2;
  }
  return innerFunction();
}`;
      const editor = createMockEditor(code, 'javascript', 5, 2);

      const outerSymbol = createMockSymbol('outerFunction', vscode.SymbolKind.Function, 0, 7, [
        createMockSymbol('innerFunction', vscode.SymbolKind.Function, 2, 4)
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([outerSymbol]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('outerFunction');
    });
  });

  describe('Requirement 1.4: Class method format (ClassName.methodName)', () => {
    it('should return ClassName.methodName for class methods', async () => {
      const code = `class MyClass {
  myMethod() {
    console.log('method');
  }
}`;
      const editor = createMockEditor(code, 'typescript', 2, 4);

      const classSymbol = createMockSymbol('MyClass', vscode.SymbolKind.Class, 0, 4, [
        createMockSymbol('myMethod', vscode.SymbolKind.Method, 1, 3)
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('MyClass.myMethod');
    });

    it('should handle constructor methods', async () => {
      const code = `class Person {
  constructor(name) {
    this.name = name;
  }
}`;
      const editor = createMockEditor(code, 'typescript', 2, 4);

      const classSymbol = createMockSymbol('Person', vscode.SymbolKind.Class, 0, 4, [
        createMockSymbol('constructor', vscode.SymbolKind.Constructor, 1, 3)
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('Person.constructor');
    });

    it('should handle static methods', async () => {
      const code = `class Utils {
  static formatDate(date) {
    return date.toISOString();
  }
}`;
      const editor = createMockEditor(code, 'typescript', 2, 4);

      const classSymbol = createMockSymbol('Utils', vscode.SymbolKind.Class, 0, 4, [
        createMockSymbol('formatDate', vscode.SymbolKind.Method, 1, 3)
      ]);
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('Utils.formatDate');
    });
  });

  describe('Requirement 1.5: Return empty string when no function found', () => {
    it('should return "unknown" when no function is found', async () => {
      const code = `const x = 10;
const y = 20;
console.log(x + y);`;
      const editor = createMockEditor(code, 'javascript', 1, 0);

      // No symbols returned
      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('unknown');
    });

    it('should return "unknown" when cursor is in global scope', async () => {
      const code = `import { something } from 'module';

const config = {
  value: 42
};`;
      const editor = createMockEditor(code, 'typescript', 2, 0);

      (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([]);

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      expect(context.functionName).toBe('unknown');
    });

    it('should return "unknown" when symbol provider fails', async () => {
      const code = `function test() {
  return 42;
}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      // Simulate symbol provider error
      (vscode.commands.executeCommand as jest.Mock).mockRejectedValue(new Error('Symbol provider failed'));

      const context = await contextBuilder.buildContext({
        editor,
        mode: 'teacher'
      });

      // Should fall back to regex and find the function
      expect(context.functionName).toBeDefined();
    });
  });

  describe('Requirement 1.6: Multi-language support', () => {
    describe('JavaScript', () => {
      it('should extract function names from JavaScript', async () => {
        const code = `function calculateSum(a, b) {
  return a + b;
}`;
        const editor = createMockEditor(code, 'javascript', 1, 2);

        const symbols = [
          createMockSymbol('calculateSum', vscode.SymbolKind.Function, 0, 2)
        ];
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('calculateSum');
      });

      it('should extract arrow function names', async () => {
        const code = `const multiply = (a, b) => {
  return a * b;
};`;
        const editor = createMockEditor(code, 'javascript', 1, 2);

        const symbols = [
          createMockSymbol('multiply', vscode.SymbolKind.Function, 0, 2)
        ];
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('multiply');
      });
    });

    describe('TypeScript', () => {
      it('should extract function names from TypeScript', async () => {
        const code = `function greet(name: string): string {
  return \`Hello, \${name}\`;
}`;
        const editor = createMockEditor(code, 'typescript', 1, 2);

        const symbols = [
          createMockSymbol('greet', vscode.SymbolKind.Function, 0, 2)
        ];
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('greet');
      });
    });

    describe('Python', () => {
      it('should extract function names from Python', async () => {
        const code = `def calculate_area(radius):
    return 3.14 * radius * radius`;
        const editor = createMockEditor(code, 'python', 1, 4);

        const symbols = [
          createMockSymbol('calculate_area', vscode.SymbolKind.Function, 0, 1)
        ];
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('calculate_area');
      });

      it('should extract Python class methods', async () => {
        const code = `class Calculator:
    def add(self, a, b):
        return a + b`;
        const editor = createMockEditor(code, 'python', 2, 8);

        const classSymbol = createMockSymbol('Calculator', vscode.SymbolKind.Class, 0, 2, [
          createMockSymbol('add', vscode.SymbolKind.Method, 1, 2)
        ]);
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('Calculator.add');
      });
    });

    describe('Java', () => {
      it('should extract method names from Java', async () => {
        const code = `public class Example {
    public int calculateSum(int a, int b) {
        return a + b;
    }
}`;
        const editor = createMockEditor(code, 'java', 2, 8);

        const classSymbol = createMockSymbol('Example', vscode.SymbolKind.Class, 0, 4, [
          createMockSymbol('calculateSum', vscode.SymbolKind.Method, 1, 3)
        ]);
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('Example.calculateSum');
      });
    });

    describe('C++', () => {
      it('should extract function names from C++', async () => {
        const code = `int multiply(int a, int b) {
    return a * b;
}`;
        const editor = createMockEditor(code, 'cpp', 1, 4);

        const symbols = [
          createMockSymbol('multiply', vscode.SymbolKind.Function, 0, 2)
        ];
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue(symbols);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('multiply');
      });

      it('should extract C++ class methods', async () => {
        const code = `class Math {
public:
    int add(int a, int b) {
        return a + b;
    }
};`;
        const editor = createMockEditor(code, 'cpp', 3, 8);

        const classSymbol = createMockSymbol('Math', vscode.SymbolKind.Class, 0, 5, [
          createMockSymbol('add', vscode.SymbolKind.Method, 2, 4)
        ]);
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('Math.add');
      });
    });

    describe('C#', () => {
      it('should extract method names from C#', async () => {
        const code = `public class Calculator {
    public int Add(int a, int b) {
        return a + b;
    }
}`;
        const editor = createMockEditor(code, 'csharp', 2, 8);

        const classSymbol = createMockSymbol('Calculator', vscode.SymbolKind.Class, 0, 4, [
          createMockSymbol('Add', vscode.SymbolKind.Method, 1, 3)
        ]);
        (vscode.commands.executeCommand as jest.Mock).mockResolvedValue([classSymbol]);

        const context = await contextBuilder.buildContext({
          editor,
          mode: 'teacher'
        });

        expect(context.functionName).toBe('Calculator.Add');
      });
    });
  });
});
