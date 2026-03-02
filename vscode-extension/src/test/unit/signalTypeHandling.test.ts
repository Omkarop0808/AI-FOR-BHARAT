/**
 * Unit tests for Signal Type Handling
 * Tests Requirement 6: Signal Type Testing
 * 
 * Requirements tested:
 * - 6.1: repetitive_edits custom instructions
 * - 6.2: minimal_progress custom instructions
 * - 6.3: debugging_loop custom instructions
 * - 6.4: context_switching custom instructions
 * - 6.5: Pattern details in API request
 * - 6.6: User response tracking
 */

import * as vscode from 'vscode';
import { SignalUI } from '../../ui/SignalUI';
import { MockAudioPlayer, MockGuardianAPI } from '../utils/mocks';

describe('SignalUI - Signal Type Handling (Requirement 6)', () => {
  let signalUI: SignalUI;
  let mockContext: vscode.ExtensionContext;
  let mockAudioPlayer: MockAudioPlayer;
  let mockGuardianAPI: MockGuardianAPI;

  beforeEach(() => {
    // Create mock extension context
    const mockGet = jest.fn((key: string, defaultValue?: any) => defaultValue);
    const mockUpdate = jest.fn();
    
    mockContext = {
      subscriptions: [],
      workspaceState: {
        get: mockGet as any,
        update: mockUpdate,
        keys: jest.fn(() => [])
      },
      globalState: {
        get: mockGet as any,
        update: mockUpdate,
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

    mockAudioPlayer = new MockAudioPlayer();
    mockGuardianAPI = new MockGuardianAPI();
    signalUI = new SignalUI(mockContext, mockAudioPlayer as any, mockGuardianAPI as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockAudioPlayer.getCallHistory().length = 0;
    mockGuardianAPI.clearCallHistory();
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
   * Helper to create a mock progressive signal
   */
  function createMockSignal(type: string = 'time_waste_alert'): any {
    return {
      signal_id: 'test-signal-123',
      type,
      severity: 'medium',
      message: 'You seem to be stuck on this code',
      suggestion: 'Try breaking down the problem into smaller steps',
      timestamp: new Date().toISOString(),
      intervention_timing: 300
    };
  }

  /**
   * Helper to create a stuck pattern
   */
  function createStuckPattern(type: string, details: any = {}): any {
    const baseDetails = {
      duration: '5 minutes',
      cycles: 3,
      repetitiveEdits: 10,
      fileChanges: 20,
      ...details
    };
    
    return {
      type,
      details: baseDetails
    };
  }

  describe('Requirement 6.1: repetitive_edits custom instructions', () => {
    it('should include repetitive_edits custom instructions in question', async () => {
      const code = `function calculateTotal(items) {\n  let total = 0;\n  return total;\n}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits', { 
        duration: '10 minutes',
        repetitiveEdits: 15
      });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('repetitive edits');
      expect(question).toContain('10 minutes');
    });

    it('should mention identifying patterns in repetitive_edits instructions', async () => {
      const code = `const x = 1;`;
      const editor = createMockEditor(code, 'typescript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits', { duration: '8 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('going wrong');
      expect(question).toContain('better approach');
    });

    it('should pass duration details for repetitive_edits', async () => {
      const code = `let count = 0;`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits', { duration: '12 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('12 minutes');
    });
  });

  describe('Requirement 6.2: minimal_progress custom instructions', () => {
    it('should include minimal_progress custom instructions in question', async () => {
      const code = `function processData(data) {\n  // TODO: implement\n}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('minimal_progress', { duration: '15 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('minimal progress');
      expect(question).toContain('15 minutes');
    });

    it('should mention breaking down problems in minimal_progress instructions', async () => {
      const code = `const result = complexCalculation();`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('minimal_progress', { duration: '20 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('clear explanation');
      expect(question).toContain('actionable steps');
    });

    it('should provide actionable steps for minimal_progress', async () => {
      const code = `// Starting implementation`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('minimal_progress', { duration: '18 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('move forward');
    });
  });

  describe('Requirement 6.3: debugging_loop custom instructions', () => {
    it('should include debugging_loop custom instructions in question', async () => {
      const code = `function buggyFunction() {\n  console.log('debug');\n  return null;\n}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop', { 
        cycles: 7,
        duration: '25 minutes'
      });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('debugging');
      expect(question).toContain('7 cycles');
    });

    it('should mention root cause analysis in debugging_loop instructions', async () => {
      const code = `if (condition) { /* bug here */ }`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop', { cycles: 5 });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('root cause');
      expect(question).toContain('debugging strategies');
    });

    it('should pass cycle count for debugging_loop', async () => {
      const code = `try { risky(); } catch(e) { }`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop', { cycles: 10 });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('10 cycles');
    });
  });

  describe('Requirement 6.4: context_switching custom instructions', () => {
    it('should include context_switching custom instructions in question', async () => {
      const code = `import { helper } from './utils';\nhelper.process();`;
      const editor = createMockEditor(code, 'typescript', 1, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('context_switching', { 
        fileChanges: 25,
        duration: '30 minutes'
      });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('switching');
    });

    it('should mention code relationships in context_switching instructions', async () => {
      const code = `export class Service { }`;
      const editor = createMockEditor(code, 'typescript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('context_switching');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('larger codebase');
      expect(question).toContain('focus');
    });

    it('should help understand codebase structure for context_switching', async () => {
      const code = `function integrate() { }`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('context_switching', { fileChanges: 30 });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('how this code fits');
    });
  });

  describe('Requirement 6.5: Pattern details in API request', () => {
    it('should include pattern type in the context passed to AudioPlayer', async () => {
      const code = `const data = [];`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits', { duration: '10 minutes' });

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      // The pattern details are embedded in the question field
      const question = showExplanationCall?.args[0].question;
      expect(question).toBeDefined();
      expect(question).toContain('repetitive edits');
    });

    it('should include all pattern details for each signal type', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signalTypes = [
        { type: 'repetitive_edits', details: { duration: '10 minutes' } },
        { type: 'minimal_progress', details: { duration: '15 minutes' } },
        { type: 'debugging_loop', details: { cycles: 5, duration: '20 minutes' } },
        { type: 'context_switching', details: { fileChanges: 25 } }
      ];

      for (const pattern of signalTypes) {
        jest.clearAllMocks();
        mockAudioPlayer.getCallHistory().length = 0;

        const signal = createMockSignal();
        const stuckPattern = createStuckPattern(pattern.type, pattern.details);

        jest.spyOn(vscode.window, 'showWarningMessage')
          .mockResolvedValue('Get AI Help' as any);

        await signalUI.showStuckDetectionSignal(signal, stuckPattern);

        const calls = mockAudioPlayer.getCallHistory();
        const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
        
        expect(showExplanationCall).toBeDefined();
        const question = showExplanationCall?.args[0].question;
        expect(question).toBeDefined();
        expect(question.length).toBeGreaterThan(0);
      }
    });

    it('should pass signal object to AudioPlayer for context', async () => {
      const code = `let value = 0;`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      signal.signal_id = 'unique-signal-456';
      const stuckPattern = createStuckPattern('minimal_progress');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      expect(showExplanationCall).toBeDefined();
      const passedSignal = showExplanationCall?.args[0].signal;
      expect(passedSignal).toBeDefined();
      expect(passedSignal.signal_id).toBe('unique-signal-456');
    });
  });

  describe('Requirement 6.6: User response tracking', () => {
    it('should track ai_help_accepted when user clicks Get AI Help', async () => {
      const code = `const x = 1;`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      signal.signal_id = 'track-test-789';
      const stuckPattern = createStuckPattern('repetitive_edits');

      const updateSpy = jest.spyOn(mockContext.globalState, 'update');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      // Verify tracking was called
      expect(updateSpy).toHaveBeenCalledWith(
        'signalResponses',
        expect.arrayContaining([
          expect.objectContaining({
            signal_id: 'track-test-789',
            action: 'ai_help_accepted'
          })
        ])
      );
    });

    it('should include timestamp in user response tracking', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop');

      const updateSpy = jest.spyOn(mockContext.globalState, 'update');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(updateSpy).toHaveBeenCalledWith(
        'signalResponses',
        expect.arrayContaining([
          expect.objectContaining({
            timestamp: expect.any(String)
          })
        ])
      );
    });

    it('should store signal_id, action, and timestamp for tracking', async () => {
      const code = `const result = calculate();`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      signal.signal_id = 'complete-track-test';
      const stuckPattern = createStuckPattern('minimal_progress');

      const updateSpy = jest.spyOn(mockContext.globalState, 'update');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(updateSpy).toHaveBeenCalledWith(
        'signalResponses',
        expect.arrayContaining([
          expect.objectContaining({
            signal_id: 'complete-track-test',
            action: 'ai_help_accepted',
            timestamp: expect.any(String)
          })
        ])
      );
    });

    it('should append to existing responses array', async () => {
      const code = `let count = 0;`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      // Set up existing responses
      const existingResponses = [
        { signal_id: 'old-signal', action: 'dismissed', timestamp: '2024-01-01T00:00:00Z' }
      ];
      
      const mockGet = jest.fn((key: string, defaultValue?: any) => {
        if (key === 'signalResponses') return existingResponses;
        return defaultValue;
      });
      
      mockContext.globalState.get = mockGet as any;

      const signal = createMockSignal();
      signal.signal_id = 'new-signal';
      const stuckPattern = createStuckPattern('context_switching');

      const updateSpy = jest.spyOn(mockContext.globalState, 'update');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(updateSpy).toHaveBeenCalledWith(
        'signalResponses',
        expect.arrayContaining([
          { signal_id: 'old-signal', action: 'dismissed', timestamp: '2024-01-01T00:00:00Z' },
          expect.objectContaining({
            signal_id: 'new-signal',
            action: 'ai_help_accepted'
          })
        ])
      );
    });

    it('should track responses for all signal types', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signalTypes = ['repetitive_edits', 'minimal_progress', 'debugging_loop', 'context_switching'];

      for (const type of signalTypes) {
        jest.clearAllMocks();
        mockAudioPlayer.getCallHistory().length = 0;

        const signal = createMockSignal();
        signal.signal_id = `track-${type}`;
        const stuckPattern = createStuckPattern(type);

        const updateSpy = jest.spyOn(mockContext.globalState, 'update');

        jest.spyOn(vscode.window, 'showWarningMessage')
          .mockResolvedValue('Get AI Help' as any);

        await signalUI.showStuckDetectionSignal(signal, stuckPattern);

        expect(updateSpy).toHaveBeenCalledWith(
          'signalResponses',
          expect.arrayContaining([
            expect.objectContaining({
              signal_id: `track-${type}`,
              action: 'ai_help_accepted'
            })
          ])
        );
      }
    });
  });

  describe('Integration: Complete signal type flow', () => {
    it('should handle complete flow for all signal types', async () => {
      const code = `function example() {\n  return true;\n}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const testCases = [
        {
          type: 'repetitive_edits',
          details: { duration: '10 minutes', repetitiveEdits: 15 },
          expectedInQuestion: ['repetitive edits', '10 minutes']
        },
        {
          type: 'minimal_progress',
          details: { duration: '15 minutes' },
          expectedInQuestion: ['minimal progress', '15 minutes']
        },
        {
          type: 'debugging_loop',
          details: { cycles: 7, duration: '20 minutes' },
          expectedInQuestion: ['debugging', '7 cycles']
        },
        {
          type: 'context_switching',
          details: { fileChanges: 25 },
          expectedInQuestion: ['switching']
        }
      ];

      for (const testCase of testCases) {
        jest.clearAllMocks();
        mockAudioPlayer.getCallHistory().length = 0;

        const signal = createMockSignal();
        signal.signal_id = `integration-${testCase.type}`;
        const stuckPattern = createStuckPattern(testCase.type, testCase.details);

        const updateSpy = jest.spyOn(mockContext.globalState, 'update');

        jest.spyOn(vscode.window, 'showWarningMessage')
          .mockResolvedValue('Get AI Help' as any);

        await signalUI.showStuckDetectionSignal(signal, stuckPattern);

        // Verify AudioPlayer was called
        const calls = mockAudioPlayer.getCallHistory();
        const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
        expect(showExplanationCall).toBeDefined();

        // Verify custom instructions in question
        const question = showExplanationCall?.args[0].question;
        for (const expected of testCase.expectedInQuestion) {
          expect(question).toContain(expected);
        }

        // Verify signal was passed
        const passedSignal = showExplanationCall?.args[0].signal;
        expect(passedSignal.signal_id).toBe(`integration-${testCase.type}`);

        // Verify tracking
        expect(updateSpy).toHaveBeenCalledWith(
          'signalResponses',
          expect.arrayContaining([
            expect.objectContaining({
              signal_id: `integration-${testCase.type}`,
              action: 'ai_help_accepted',
              timestamp: expect.any(String)
            })
          ])
        );
      }
    });
  });
});
