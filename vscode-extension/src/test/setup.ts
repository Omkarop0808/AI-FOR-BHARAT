/**
 * Jest setup file for AI Integration Completion tests
 * This file runs before all tests to configure the test environment
 */

// Extend Jest timeout for async operations
jest.setTimeout(10000);

// Mock VS Code API globally
(global as any).vscode = {
  window: {
    showInformationMessage: jest.fn(),
    showErrorMessage: jest.fn(),
    showWarningMessage: jest.fn(),
    createOutputChannel: jest.fn(() => ({
      appendLine: jest.fn(),
      show: jest.fn(),
      dispose: jest.fn()
    })),
    createWebviewPanel: jest.fn(),
    withProgress: jest.fn((options, task) => task({ report: jest.fn() }))
  },
  workspace: {
    getConfiguration: jest.fn(() => ({
      get: jest.fn(),
      update: jest.fn(),
      has: jest.fn()
    })),
    workspaceFolders: [],
    onDidChangeConfiguration: jest.fn(),
    onDidSaveTextDocument: jest.fn(),
    onDidChangeTextDocument: jest.fn()
  },
  commands: {
    registerCommand: jest.fn(),
    executeCommand: jest.fn()
  },
  Uri: {
    file: jest.fn((path) => ({ fsPath: path, path })),
    parse: jest.fn((uri) => ({ fsPath: uri, path: uri }))
  },
  Range: jest.fn((start, end) => ({ start, end })),
  Position: jest.fn((line, character) => ({ line, character })),
  Selection: jest.fn((start, end) => ({ start, end })),
  TextEdit: {
    insert: jest.fn(),
    delete: jest.fn(),
    replace: jest.fn()
  },
  WorkspaceEdit: jest.fn(),
  ProgressLocation: {
    Notification: 15
  },
  ViewColumn: {
    One: 1,
    Two: 2,
    Three: 3
  },
  ExtensionContext: jest.fn()
} as any;

// Suppress console output during tests unless explicitly needed
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};
