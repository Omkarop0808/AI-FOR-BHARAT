/**
 * Test helper utilities for AI Integration Completion tests
 */

import * as vscode from 'vscode';

/**
 * Create a mock VS Code text editor
 */
export function createMockEditor(options: {
  document?: Partial<vscode.TextDocument>;
  selection?: vscode.Selection;
  selections?: vscode.Selection[];
} = {}): vscode.TextEditor {
  const mockDocument: vscode.TextDocument = {
    uri: vscode.Uri.file('/test/file.ts'),
    fileName: '/test/file.ts',
    isUntitled: false,
    languageId: 'typescript',
    version: 1,
    isDirty: false,
    isClosed: false,
    eol: vscode.EndOfLine.LF,
    lineCount: 100,
    save: jest.fn().mockResolvedValue(true),
    getText: jest.fn().mockReturnValue(''),
    getWordRangeAtPosition: jest.fn(),
    validateRange: jest.fn((range) => range),
    validatePosition: jest.fn((position) => position),
    positionAt: jest.fn(),
    offsetAt: jest.fn(),
    lineAt: jest.fn((line) => ({
      lineNumber: line,
      text: 'function testFunction() {',
      range: new vscode.Range(line, 0, line, 25),
      rangeIncludingLineBreak: new vscode.Range(line, 0, line + 1, 0),
      firstNonWhitespaceCharacterIndex: 0,
      isEmptyOrWhitespace: false
    })),
    ...options.document
  } as any;

  const defaultSelection = new vscode.Selection(
    new vscode.Position(0, 0),
    new vscode.Position(0, 0)
  );

  return {
    document: mockDocument,
    selection: options.selection || defaultSelection,
    selections: options.selections || [defaultSelection],
    visibleRanges: [],
    options: {
      cursorStyle: vscode.TextEditorCursorStyle.Line,
      insertSpaces: true,
      lineNumbers: vscode.TextEditorLineNumbersStyle.On,
      tabSize: 2
    },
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
 * Create a mock VS Code document symbol for function name extraction tests
 */
export function createMockSymbol(
  name: string,
  kind: vscode.SymbolKind,
  range: vscode.Range,
  children: vscode.DocumentSymbol[] = []
): vscode.DocumentSymbol {
  return {
    name,
    kind,
    range,
    selectionRange: range,
    children,
    detail: ''
  } as vscode.DocumentSymbol;
}

/**
 * Create mock code for testing
 */
export function createMockCode(language: string, functionName: string): string {
  const templates: Record<string, string> = {
    javascript: `function ${functionName}() {\n  console.log('test');\n}`,
    typescript: `function ${functionName}(): void {\n  console.log('test');\n}`,
    python: `def ${functionName}():\n    print('test')`,
    java: `public void ${functionName}() {\n  System.out.println("test");\n}`,
    cpp: `void ${functionName}() {\n  std::cout << "test";\n}`,
    csharp: `public void ${functionName}() {\n  Console.WriteLine("test");\n}`
  };
  return templates[language] || templates.javascript;
}

/**
 * Create a mock Claude API response
 */
export function createMockClaudeResponse(overrides: any = {}) {
  return {
    success: true,
    explanation: 'This is a test explanation',
    formatted_explanation: {
      problem: 'Test problem description',
      why_issue: 'Why this matters',
      solution: 'Solution approach',
      code_examples: ['example1', 'example2'],
      best_practices: ['practice1', 'practice2']
    },
    timestamp: new Date().toISOString(),
    ...overrides
  };
}

/**
 * Create a mock voice explanation response
 */
export function createMockVoiceResponse(overrides: any = {}) {
  return {
    success: true,
    text_explanation: 'Voice-optimized explanation',
    audio_url: 'https://example.com/audio.mp3',
    language: 'english',
    duration: 30,
    timestamp: new Date().toISOString(),
    ...overrides
  };
}

/**
 * Create a mock progressive signal
 */
export function createMockSignal(type: string = 'time_waste_alert', overrides: any = {}) {
  return {
    signal_id: 'test-signal-123',
    type,
    severity: 'medium',
    message: 'Test signal message',
    suggestion: 'Test suggestion',
    timestamp: new Date().toISOString(),
    intervention_timing: 15,
    ...overrides
  };
}

/**
 * Wait for async operations to complete
 */
export function waitFor(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a mock axios response
 */
export function createMockAxiosResponse(data: any, status: number = 200) {
  return {
    data,
    status,
    statusText: 'OK',
    headers: {},
    config: {} as any
  };
}

/**
 * Create a mock axios error
 */
export function createMockAxiosError(message: string, code?: string, status?: number) {
  const error: any = new Error(message);
  error.isAxiosError = true;
  error.code = code;
  if (status) {
    error.response = {
      status,
      data: { error: message },
      statusText: 'Error',
      headers: {},
      config: {} as any
    };
  }
  return error;
}

/**
 * Mock VS Code extension context
 */
export function createMockContext(): vscode.ExtensionContext {
  return {
    subscriptions: [],
    workspaceState: {
      get: jest.fn(),
      update: jest.fn(),
      keys: jest.fn().mockReturnValue([])
    },
    globalState: {
      get: jest.fn(),
      update: jest.fn(),
      keys: jest.fn().mockReturnValue([]),
      setKeysForSync: jest.fn()
    },
    extensionPath: '/test/extension',
    extensionUri: vscode.Uri.file('/test/extension'),
    environmentVariableCollection: {} as any,
    extensionMode: 3,
    storageUri: vscode.Uri.file('/test/storage'),
    globalStorageUri: vscode.Uri.file('/test/global-storage'),
    logUri: vscode.Uri.file('/test/logs'),
    storagePath: '/test/storage',
    globalStoragePath: '/test/global-storage',
    logPath: '/test/logs',
    asAbsolutePath: jest.fn((path) => `/test/extension/${path}`),
    secrets: {} as any,
    extension: {} as any
  } as any;
}
