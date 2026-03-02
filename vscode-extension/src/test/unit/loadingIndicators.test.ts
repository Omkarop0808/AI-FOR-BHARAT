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
     