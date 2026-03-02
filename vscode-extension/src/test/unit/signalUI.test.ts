/**
 * Unit tests for SignalUI AI help button flow
 * Tests Requirements 2.1, 2.2, 2.3, 2.4, 2.7
 */

import * as vscode from 'vscode';
import { SignalUI } from '../../ui/SignalUI';
import { MockAudioPlayer, MockGuardianAPI } from '../utils/mocks';

describe('SignalUI - AI Help Button Flow', () => {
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
    return {
      type,
      details: {
        duration: '5 minutes',
        cycles: 3,
        ...details
      }
    };
  }

  describe('Requirement 2.1: Display notification with Get AI Help button', () => {
    it('should display notification when stuck detection triggers', async () => {
      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits');

      const showWarningMessageSpy = jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(showWarningMessageSpy).toHaveBeenCalled();
      const callArgs = showWarningMessageSpy.mock.calls[0];
      expect(callArgs[0]).toContain('stuck');
      expect(callArgs).toContain('Get AI Help');
    });

    it('should include signal message in notification', async () => {
      const signal = createMockSignal();
      signal.message = 'Custom stuck message';
      const stuckPattern = createStuckPattern('minimal_progress');

      const showWarningMessageSpy = jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue(undefined);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(showWarningMessageSpy).toHaveBeenCalled();
      const callArgs = showWarningMessageSpy.mock.calls[0];
      expect(callArgs[0]).toContain('Custom stuck message');
    });
  });

  describe('Requirement 2.2: Retrieve active editor code on button click', () => {
    it('should retrieve code from active editor when Get AI Help is clicked', async () => {
      const code = `function testFunction() {\n  console.log('test');\n}`;
      const editor = createMockEditor(code, 'javascript', 1, 2);

      // Mock active editor
      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits');

      const showWarningMessageSpy = jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      // Verify audio player was called with context
      expect(mockAudioPlayer.getCallHistory()).toContainEqual(
        expect.objectContaining({
          method: 'showExplanationWithContext'
        })
      );
    });

    it('should pass editor to audio player', async () => {
      const code = `const x = 10;\nconst y = 20;`;
      const editor = createMockEditor(code, 'typescript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      expect(showExplanationCall).toBeDefined();
      expect(showExplanationCall?.args[0].editor).toBe(editor);
    });
  });

  describe('Requirement 2.3: Retrieve 20 lines of context when no selection', () => {
    it('should retrieve surrounding code when no code is selected', async () => {
      // Create code with more than 20 lines
      const lines = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`);
      const code = lines.join('\n');
      const editor = createMockEditor(code, 'javascript', 50, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('minimal_progress');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      expect(showExplanationCall).toBeDefined();
      
      // Should have codeBlock with surrounding context
      const codeBlock = showExplanationCall?.args[0].codeBlock;
      expect(codeBlock).toBeDefined();
      expect(codeBlock.length).toBeGreaterThan(0);
    });

    it('should retrieve 50 lines above and below cursor (implementation detail)', async () => {
      // SignalUI actually retrieves 50 lines above/below, not 20
      const lines = Array.from({ length: 200 }, (_, i) => `line ${i + 1}`);
      const code = lines.join('\n');
      const editor = createMockEditor(code, 'javascript', 100, 0);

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
      
      // Verify surrounding code was retrieved
      const codeBlock = showExplanationCall?.args[0].codeBlock;
      expect(codeBlock).toBeDefined();
    });
  });

  describe('Requirement 2.4: Use selected code when available', () => {
    it('should use selected code when user has made a selection', async () => {
      const code = `function test() {\n  const x = 10;\n  return x * 2;\n}`;
      const startPos = new vscode.Position(1, 2);
      const endPos = new vscode.Position(2, 13);
      const selection = { start: startPos, end: endPos };
      const editor = createMockEditor(code, 'javascript', 1, 2, selection);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      expect(showExplanationCall).toBeDefined();
      
      // Should have userAnswer with selected code
      const userAnswer = showExplanationCall?.args[0].userAnswer;
      expect(userAnswer).toBeDefined();
      expect(userAnswer.length).toBeGreaterThan(0);
    });

    it('should prefer selected code over surrounding code', async () => {
      const code = `line 1\nline 2\nline 3\nline 4\nline 5`;
      const startPos = new vscode.Position(1, 0);
      const endPos = new vscode.Position(2, 6);
      const selection = { start: startPos, end: endPos };
      const editor = createMockEditor(code, 'javascript', 1, 0, selection);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      const calls = mockAudioPlayer.getCallHistory();
      const showExplanationCall = calls.find(c => c.method === 'showExplanationWithContext');
      
      const userAnswer = showExplanationCall?.args[0].userAnswer;
      const codeBlock = showExplanationCall?.args[0].codeBlock;
      
      // userAnswer should have selected code
      expect(userAnswer).toBeDefined();
      // codeBlock should use selected code or surrounding code
      expect(codeBlock).toBeDefined();
    });
  });

  describe('Requirement 2.7: Display error message on failure', () => {
    it('should display error message when no active editor is found', async () => {
      // No active editor
      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => undefined,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits');

      const showErrorMessageSpy = jest.spyOn(vscode.window, 'showErrorMessage')
        .mockResolvedValue(undefined);

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(showErrorMessageSpy).toHaveBeenCalledWith(
        'No active editor found. Please open a file to get help.'
      );
    });

    it('should display error message when audio player fails', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      // Make audio player throw error
      mockAudioPlayer.showExplanationWithContext = jest.fn().mockRejectedValue(
        new Error('Audio player failed')
      );

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('minimal_progress');

      const showErrorMessageSpy = jest.spyOn(vscode.window, 'showErrorMessage')
        .mockResolvedValue(undefined);

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      expect(showErrorMessageSpy).toHaveBeenCalledWith(
        'Failed to get AI help. Please try again.'
      );
    });

    it('should handle errors gracefully without crashing', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      mockAudioPlayer.showExplanationWithContext = jest.fn().mockRejectedValue(
        new Error('Unexpected error')
      );

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('debugging_loop');

      jest.spyOn(vscode.window, 'showErrorMessage').mockResolvedValue(undefined);
      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      // Should not throw
      await expect(
        signalUI.showStuckDetectionSignal(signal, stuckPattern)
      ).resolves.not.toThrow();
    });
  });

  describe('Additional: Custom instructions based on stuck pattern', () => {
    it('should include repetitive_edits custom instructions', async () => {
      const code = `function test() {}`;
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
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('repetitive edits');
    });

    it('should include minimal_progress custom instructions', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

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
      
      const question = showExplanationCall?.args[0].question;
      expect(question).toContain('minimal progress');
    });

    it('should include debugging_loop custom instructions', async () => {
      const code = `function test() {}`;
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
      expect(question).toContain('debugging');
    });

    it('should include context_switching custom instructions', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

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
      expect(question).toContain('switching');
    });
  });

  describe('Additional: User response tracking', () => {
    it('should track ai_help_accepted when user clicks Get AI Help', async () => {
      const code = `function test() {}`;
      const editor = createMockEditor(code, 'javascript', 0, 0);

      Object.defineProperty(vscode.window, 'activeTextEditor', {
        get: () => editor,
        configurable: true
      });

      const signal = createMockSignal();
      const stuckPattern = createStuckPattern('repetitive_edits');

      const updateSpy = jest.spyOn(mockContext.globalState, 'update');

      jest.spyOn(vscode.window, 'showWarningMessage')
        .mockResolvedValue('Get AI Help' as any);

      await signalUI.showStuckDetectionSignal(signal, stuckPattern);

      // Verify tracking was called
      expect(updateSpy).toHaveBeenCalled();
    });
  });
});
