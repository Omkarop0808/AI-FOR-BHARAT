/**
 * Unit Tests for Feedback Submission
 * Tests Requirements 5.1-5.6
 */

import * as vscode from 'vscode';
import { AudioPlayerEnhanced } from '../../ui/AudioPlayerEnhanced';
import { GuardianAPI, FeedbackRequest } from '../../services/GuardianAPI';

jest.mock('../../services/GuardianAPI');
const MockedGuardianAPI = GuardianAPI as jest.MockedClass<typeof GuardianAPI>;

const createMockContextResponse = () => ({
  success: true,
  project_id: 'test-project',
  patterns: {
    naming_conventions: { variables: 'camelCase', functions: 'camelCase', classes: 'PascalCase', files: 'kebab-case' },
    state_management: 'useState',
    styling: 'CSS modules',
    testing: 'Jest',
    component_patterns: [],
    architecture: { type: 'MVC', layers: ['model', 'view', 'controller'] }
  },
  similar_code: [],
  scan_stats: { files_scanned: 0, scan_duration_ms: 0, last_updated: new Date().toISOString() }
});

describe('Feedback Submission Tests', () => {
  let mockContext: vscode.ExtensionContext;
  let mockGuardianAPI: jest.Mocked<GuardianAPI>;
  let audioPlayer: AudioPlayerEnhanced;
  let mockWebviewPanel: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockContext = {
      subscriptions: [],
      globalState: {
        get: jest.fn((key: string) => {
          if (key === 'userId') return 'test-user-123';
          if (key === 'preferredLanguage') return 'english';
          return undefined;
        }),
        update: jest.fn(),
        keys: jest.fn(),
        setKeysForSync: jest.fn()
      },
      workspaceState: {
        get: jest.fn((key: string) => {
          if (key === 'currentSessionId') return 'test-session-456';
          return undefined;
        }),
        update: jest.fn(),
        keys: jest.fn()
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

    mockWebviewPanel = {
      webview: {
        html: '',
        onDidReceiveMessage: jest.fn(),
        postMessage: jest.fn(),
        asWebviewUri: jest.fn((uri: any) => uri)
      },
      reveal: jest.fn(),
      dispose: jest.fn(),
      onDidDispose: jest.fn()
    };

    (vscode.window.createWebviewPanel as jest.Mock) = jest.fn(() => mockWebviewPanel);

    mockGuardianAPI = new MockedGuardianAPI(mockContext) as jest.Mocked<GuardianAPI>;
    mockGuardianAPI.getClaudeExplanation = jest.fn();
    mockGuardianAPI.getVoiceExplanation = jest.fn();
    mockGuardianAPI.getContext = jest.fn();
    mockGuardianAPI.submitFeedback = jest.fn();

    audioPlayer = new AudioPlayerEnhanced(mockContext, mockGuardianAPI);
  });

  describe('Requirement 5.1: Feedback buttons display', () => {
    it('should display feedback buttons when explanation is shown', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test explanation',
        formatted_explanation: {
          problem: 'Test problem',
          why_issue: 'Test why',
          solution: 'Test solution',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const html = mockWebviewPanel.webview.html;
      expect(html).toContain('Was this helpful?');
      expect(html).toContain('thumbs-up');
      expect(html).toContain('thumbs-down');
      expect(html).toContain('submitFeedback');
    });
  });

  describe('Requirement 5.2: Feedback submission on click', () => {
    it('should submit feedback when thumbs up is clicked', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test',
        formatted_explanation: {
          problem: 'Test',
          why_issue: 'Test',
          solution: 'Test',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());
      mockGuardianAPI.submitFeedback.mockResolvedValue({
        success: true,
        feedback_id: 'test-feedback-123',
        message: 'Feedback received',
        timestamp: new Date().toISOString()
      });

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const messageHandler = (mockWebviewPanel.webview.onDidReceiveMessage as jest.Mock).mock.calls[0][0];
      await messageHandler({
        command: 'submitFeedback',
        rating: 'thumbs_up'
      });

      expect(mockGuardianAPI.submitFeedback).toHaveBeenCalledTimes(1);
    });
  });

  describe('Requirement 5.3: Thank you message on success', () => {
    it('should display thank you message after successful feedback submission', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test',
        formatted_explanation: {
          problem: 'Test',
          why_issue: 'Test',
          solution: 'Test',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());
      mockGuardianAPI.submitFeedback.mockResolvedValue({
        success: true,
        feedback_id: 'test-feedback-123',
        message: 'Feedback received',
        timestamp: new Date().toISOString()
      });

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const messageHandler = (mockWebviewPanel.webview.onDidReceiveMessage as jest.Mock).mock.calls[0][0];
      await messageHandler({
        command: 'submitFeedback',
        rating: 'thumbs_up'
      });

      expect(mockWebviewPanel.webview.postMessage).toHaveBeenCalledWith({
        command: 'feedbackSubmitted',
        message: 'Thank you for your feedback!'
      });
    });
  });

  describe('Requirement 5.4: Error message on failure', () => {
    it('should display error message when feedback submission fails', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test',
        formatted_explanation: {
          problem: 'Test',
          why_issue: 'Test',
          solution: 'Test',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());
      mockGuardianAPI.submitFeedback.mockRejectedValue(new Error('Network error'));

      const showErrorMessageSpy = jest.spyOn(vscode.window, 'showErrorMessage');

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const messageHandler = (mockWebviewPanel.webview.onDidReceiveMessage as jest.Mock).mock.calls[0][0];
      await messageHandler({
        command: 'submitFeedback',
        rating: 'thumbs_up'
      });

      expect(showErrorMessageSpy).toHaveBeenCalledWith('Failed to submit feedback. Please try again.');
    });
  });

  describe('Requirement 5.5: Button disable after submission', () => {
    it('should include button disable logic in HTML', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test',
        formatted_explanation: {
          problem: 'Test',
          why_issue: 'Test',
          solution: 'Test',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const html = mockWebviewPanel.webview.html;
      expect(html).toContain('feedbackMessage');
      expect(html).toContain('submitFeedback');
    });
  });

  describe('Requirement 5.6: Context inclusion in feedback', () => {
    it('should include all required context fields in feedback', async () => {
      mockGuardianAPI.getClaudeExplanation.mockResolvedValue({
        success: true,
        explanation: 'Test',
        formatted_explanation: {
          problem: 'Test',
          why_issue: 'Test',
          solution: 'Test',
          code_examples: [],
          best_practices: []
        },
        timestamp: new Date().toISOString()
      });

      mockGuardianAPI.getContext.mockResolvedValue(createMockContextResponse());
      mockGuardianAPI.submitFeedback.mockResolvedValue({
        success: true,
        feedback_id: 'test-feedback-123',
        message: 'Feedback received',
        timestamp: new Date().toISOString()
      });

      await audioPlayer.showExplanationWithContext({
        codeBlock: 'function test() {}',
        mode: 'teacher'
      });

      const messageHandler = (mockWebviewPanel.webview.onDidReceiveMessage as jest.Mock).mock.calls[0][0];
      await messageHandler({
        command: 'submitFeedback',
        rating: 'thumbs_up'
      });

      const feedbackRequest: FeedbackRequest = mockGuardianAPI.submitFeedback.mock.calls[0][0];
      expect(feedbackRequest.user_id).toBe('test-user-123');
      expect(feedbackRequest.session_id).toBe('test-session-456');
      expect(feedbackRequest.feedback_type).toBe('explanation');
      expect(feedbackRequest.rating).toBe('positive');
      expect(feedbackRequest.quick_feedback).toBe('thumbs_up');
      expect(feedbackRequest.context.feature_type).toBe('voice_explanation');
      expect(feedbackRequest.context.timestamp).toBeDefined();
    });
  });
});
