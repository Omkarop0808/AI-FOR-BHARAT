/**
 * Unit tests for Loading Indicators (Requirement 8)
 * Tests Requirements 8.1, 8.2, 8.3, 8.4, 8.5
 */

import * as vscode from 'vscode';
import axios from 'axios';
import { GuardianAPI } from '../../services/GuardianAPI';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock vscode.window.withProgress
const mockWithProgress = jest.fn();
jest.mock('vscode', () => ({
  ...jest.requireActual('vscode'),
  window: {
    ...jest.requireActual('vscode').window,
    withProgress: (...args: any[]) => mockWithProgress(...args)
  }
}));

describe('Loading Indicators (Requirement 8)', () => {
  let guardianAPI: GuardianAPI;
  let mockContext: vscode.ExtensionContext;
  let mockAxiosInstance: any;

  beforeEach(() => {
    // Reset mock
    mockWithProgress.mockClear();
    mockWithProgress.mockImplementation((options, task) => {
      // Simulate progress by calling the task function
      return task({ report: jest.fn() });
    });

    // Create mock axios instance
    mockAxiosInstance = {
      post: jest.fn(),
      get: jest.fn(),
      interceptors: {
        request: { use: jest.fn() },
        response: { use: jest.fn() }
      }
    };

    mockedAxios.create = jest.fn().mockReturnValue(mockAxiosInstance);

    // Create mock extension context
    mockContext = {
      subscriptions: [],
      workspaceState: {
        get: jest.fn(),
        update: jest.fn(),
        keys: jest.fn(() => [])
      },
      globalState: {
        get: jest.fn((key: string) => {
          if (key === 'guardianAuthToken') return 'mock-token';
          if (key === 'userId') return 'test-user-123';
          if (key === 'sessionId') return 'test-session-456';
          return undefined;
        }),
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

    // Set environment variables
    process.env.AWS_BEARER_TOKEN_BEDROCK = 'mock-bedrock-token';
    process.env.BEDROCK_MODEL_ID = 'mock-model-id';
    process.env.BEDROCK_REGION = 'ap-south-1';

    guardianAPI = new GuardianAPI(mockContext);
  });

  afterEach(() => {
    jest.clearAllMocks();
    delete process.env.AWS_BEARER_TOKEN_BEDROCK;
    delete process.env.BEDROCK_MODEL_ID;
    delete process.env.BEDROCK_REGION;
  });

  describe('Requirement 8.1: Loading indicator on API call start', () => {
    it('should display loading indicator when getClaudeExplanation starts', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Test explanation',
          formatted_explanation: {
            problem: 'Test problem',
            why_issue: 'Test why',
            solution: 'Test solution',
            code_examples: ['example1'],
            best_practices: ['practice1']
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation({
        code: 'const x = 1;',
        context: { filePath: 'test.ts' },
        style: 'teacher',
        language: 'english'
      });

      // Verify withProgress was called (loading indicator shown)
      expect(mockWithProgress).toHaveBeenCalled();
      const progressOptions = mockWithProgress.mock.calls[0][0];
      expect(progressOptions.title).toBe('Generating AI explanation...');
      expect(progressOptions.location).toBe(vscode.ProgressLocation.Notification);
    });

    it('should display loading indicator when analyzeCode starts', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          signals: [],
          signals_count: 0,
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.analyzeCode(
        'const x = 1;',
        'typescript',
        { skill_level: 'beginner', description: 'test', file_path: 'test.ts', function_name: 'test' },
        60
      );

      expect(mockWithProgress).toHaveBeenCalled();
      const progressOptions = mockWithProgress.mock.calls[0][0];
      expect(progressOptions.title).toBe('Analyzing code patterns...');
    });

    it('should display loading indicator when predictRisks starts', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          risks: [],
          production_readiness_score: 100,
          score_breakdown: { security: 100, performance: 100, reliability: 100 },
          risk_count: 0,
          critical_count: 0,
          high_count: 0,
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.predictRisks('const x = 1;', 'typescript', 'test.ts');

      expect(mockWithProgress).toHaveBeenCalled();
      const progressOptions = mockWithProgress.mock.calls[0][0];
      expect(progressOptions.title).toBe('Analyzing production risks...');
    });
  });

  describe('Requirement 8.2: Loading indicator dismissed on API response', () => {
    it('should dismiss loading indicator after successful response', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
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
        }
      });

      const result = await guardianAPI.getClaudeExplanation({
        code: 'const x = 1;',
        context: {},
        style: 'teacher',
        language: 'english'
      });

      expect(result.success).toBe(true);
      // The withProgress promise resolves, which dismisses the indicator
      expect(mockWithProgress).toHaveBeenCalledTimes(1);
    });
  });

  describe('Requirement 8.3: Loading indicator dismissed on error', () => {
    it('should dismiss loading indicator after API error', async () => {
      mockAxiosInstance.post.mockRejectedValue(new Error('Network error'));
      // Also make direct bedrock call fail
      mockedAxios.post = jest.fn().mockRejectedValue(new Error('Bedrock failed'));

      const result = await guardianAPI.getClaudeExplanation({
        code: 'const x = 1;',
        context: {},
        style: 'teacher',
        language: 'english'
      });

      // Should return fallback response, not throw
      expect(result.success).toBe(false);
      expect(mockWithProgress).toHaveBeenCalled();
    });
  });

  describe('Requirement 8.4: Multiple concurrent loading indicators', () => {
    it('should show separate loading indicators for concurrent API calls', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          signals: [],
          signals_count: 0,
          timestamp: new Date().toISOString()
        }
      });
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          user_id: 'test-user-123',
          skill_levels: {
            debugging: { level: 'beginner', score: 50, progress_to_next: 50, stars: 2 },
            architecture: { level: 'beginner', score: 30, progress_to_next: 70, stars: 1 },
            best_practices: { level: 'beginner', score: 40, progress_to_next: 60, stars: 1 }
          },
          milestones: [],
          next_challenges: [],
          learning_path: { current_focus: 'debugging', recommended_topics: [], resources: [] },
          guidance_level: 'basic_syntax'
        }
      });

      // Fire two concurrent API calls
      await Promise.all([
        guardianAPI.analyzeCode(
          'const x = 1;',
          'typescript',
          { skill_level: 'beginner', description: 'test', file_path: 'test.ts', function_name: 'test' },
          60
        ),
        guardianAPI.getSkillProgress('test-user-123')
      ]);

      // Both should have shown loading indicators
      expect(mockWithProgress).toHaveBeenCalledTimes(2);
    });
  });

  describe('Requirement 8.5: Loading indicator for voice explanation', () => {
    it('should display loading indicator for voice explanation requests', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          text_explanation: 'Test explanation in Hindi',
          audio_url: 'https://example.com/audio.mp3',
          language: 'hindi',
          duration: 30,
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getVoiceExplanation(
        'explain this code',
        'hindi',
        { skill_level: 'beginner', topic: 'variables' }
      );

      expect(mockWithProgress).toHaveBeenCalled();
      const progressOptions = mockWithProgress.mock.calls[0][0];
      expect(progressOptions.title).toBe('Generating explanation...');
    });
  });
});
