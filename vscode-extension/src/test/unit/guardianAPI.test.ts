/**
 * Unit tests for GuardianAPI Claude API integration
 * Tests Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6
 */

import * as vscode from 'vscode';
import axios from 'axios';
import { GuardianAPI } from '../../services/GuardianAPI';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('GuardianAPI - Claude API Integration', () => {
  let guardianAPI: GuardianAPI;
  let mockContext: vscode.ExtensionContext;
  let mockAxiosInstance: any;

  beforeEach(() => {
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

    // Set environment variables for Bedrock fallback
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

  describe('Requirement 3.1: Request structure with all required fields', () => {
    it('should include all required fields in Claude API request', async () => {
      const request = {
        code: 'function test() { return 42; }',
        context: {
          filePath: 'test.ts',
          functionName: 'test',
          lineNumbers: '1-3',
          surroundingCode: 'const x = 10;',
          language: 'typescript'
        },
        style: 'teacher' as const,
        language: 'english' as const,
        customInstructions: 'Focus on best practices'
      };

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

      await guardianAPI.getClaudeExplanation(request);

      // Verify the request was made with all required fields
      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/claude/explain', expect.any(Object));
      expect(callArgs.user_id).toBe('test-user-123');
      expect(callArgs.session_id).toBeDefined(); // Session ID is generated dynamically
      expect(callArgs.prompt).toBeDefined();
      expect(callArgs.code).toBe(request.code);
      expect(callArgs.context).toEqual(request.context);
      expect(callArgs.style).toBe(request.style);
      expect(callArgs.language).toBe(request.language);
      expect(callArgs.custom_instructions).toBe(request.customInstructions);
    });

    it('should include context fields in the request', async () => {
      const request = {
        code: 'const add = (a, b) => a + b;',
        context: {
          filePath: 'utils.js',
          functionName: 'add',
          lineNumbers: '5-7',
          surroundingCode: 'module.exports = { add };',
          language: 'javascript'
        },
        style: 'expert' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Expert explanation',
          formatted_explanation: {
            problem: 'Addition function',
            why_issue: 'Basic operation',
            solution: 'Arrow function',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(callArgs.context).toEqual(request.context);
      expect(callArgs.context.filePath).toBe('utils.js');
      expect(callArgs.context.functionName).toBe('add');
      expect(callArgs.context.lineNumbers).toBe('5-7');
      expect(callArgs.context.language).toBe('javascript');
    });

    it('should construct prompt with all context information', async () => {
      const request = {
        code: 'def calculate(x): return x * 2',
        context: {
          filePath: 'math.py',
          functionName: 'calculate',
          lineNumbers: '10-12',
          surroundingCode: 'import math',
          language: 'python'
        },
        style: 'simple' as const,
        language: 'hindi' as const,
        customInstructions: 'Explain for beginners'
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Simple explanation',
          formatted_explanation: {
            problem: 'Calculation',
            why_issue: 'Doubling',
            solution: 'Multiply by 2',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      const prompt = callArgs.prompt;

      // Verify prompt includes context information
      expect(prompt).toContain('math.py');
      expect(prompt).toContain('calculate');
      expect(prompt).toContain('10-12');
      expect(prompt).toContain('python');
      expect(prompt).toContain('def calculate(x): return x * 2');
      expect(prompt).toContain('Explain for beginners');
    });
  });

  describe('Requirement 3.2: Response parsing into structured sections', () => {
    it('should parse Claude response into structured format', async () => {
      const request = {
        code: 'function test() {}',
        context: {},
        style: 'teacher' as const,
        language: 'english' as const
      };

      const mockExplanation = `**Problem Description**: This is a test function.

**Why It's Important**: Functions organize code.

**Solution Approach**: Define a function with the function keyword.

**Code Examples**:
\`\`\`javascript
function example() {
  console.log('test');
}
\`\`\`

**Best Practices**:
- Use descriptive names
- Keep functions small`;

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: mockExplanation,
          formatted_explanation: {
            problem: 'This is a test function.',
            why_issue: 'Functions organize code.',
            solution: 'Define a function with the function keyword.',
            code_examples: ['function example() {\n  console.log(\'test\');\n}'],
            best_practices: ['Use descriptive names', 'Keep functions small']
          },
          timestamp: new Date().toISOString()
        }
      });

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.success).toBe(true);
      expect(response.formatted_explanation).toBeDefined();
      expect(response.formatted_explanation.problem).toBe('This is a test function.');
      expect(response.formatted_explanation.why_issue).toBe('Functions organize code.');
      expect(response.formatted_explanation.solution).toBe('Define a function with the function keyword.');
      expect(response.formatted_explanation.code_examples).toHaveLength(1);
      expect(response.formatted_explanation.best_practices).toHaveLength(2);
    });

    it('should handle all structured sections', async () => {
      const request = {
        code: 'const x = 10;',
        context: {},
        style: 'expert' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Full explanation',
          formatted_explanation: {
            problem: 'Variable declaration',
            why_issue: 'Stores data',
            solution: 'Use const for immutable values',
            code_examples: ['const y = 20;', 'const name = "test";'],
            best_practices: ['Use const by default', 'Use let for mutable', 'Avoid var']
          },
          timestamp: new Date().toISOString()
        }
      });

      const response = await guardianAPI.getClaudeExplanation(request);

      // Verify all sections are present
      expect(response.formatted_explanation.problem).toBeDefined();
      expect(response.formatted_explanation.why_issue).toBeDefined();
      expect(response.formatted_explanation.solution).toBeDefined();
      expect(response.formatted_explanation.code_examples).toBeDefined();
      expect(response.formatted_explanation.best_practices).toBeDefined();
      
      // Verify arrays
      expect(Array.isArray(response.formatted_explanation.code_examples)).toBe(true);
      expect(Array.isArray(response.formatted_explanation.best_practices)).toBe(true);
    });
  });

  describe('Requirement 3.3: Lambda to Bedrock fallback', () => {
    it('should fall back to Bedrock when Lambda fails', async () => {
      const request = {
        code: 'function fallbackTest() {}',
        context: {},
        style: 'teacher' as const,
        language: 'english' as const
      };

      // Mock Lambda failure
      mockAxiosInstance.post.mockRejectedValueOnce(new Error('Lambda unavailable'));

      // Mock successful Bedrock response using axios.post directly
      mockedAxios.post = jest.fn().mockResolvedValueOnce({
        data: {
          content: [{
            text: 'Bedrock explanation'
          }]
        }
      });

      const response = await guardianAPI.getClaudeExplanation(request);

      // Verify Lambda was called first
      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        '/claude/explain',
        expect.any(Object)
      );

      // Verify Bedrock was called as fallback
      expect(mockedAxios.post).toHaveBeenCalled();
      
      // Verify response is successful
      expect(response.success).toBe(true);
      expect(response.explanation).toBeDefined();
    });

    it('should use Bedrock endpoint when Lambda times out', async () => {
      const request = {
        code: 'function timeoutTest() {}',
        context: {},
        style: 'expert' as const,
        language: 'english' as const
      };

      // Mock Lambda timeout
      const timeoutError = new Error('timeout');
      (timeoutError as any).code = 'ECONNABORTED';
      mockAxiosInstance.post.mockRejectedValueOnce(timeoutError);

      // Mock Bedrock success
      mockedAxios.post = jest.fn().mockResolvedValueOnce({
        data: {
          content: [{
            text: 'Bedrock response after timeout'
          }]
        }
      });

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.success).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalled();
    });

    it('should use Bedrock when Lambda returns 500 error', async () => {
      const request = {
        code: 'function errorTest() {}',
        context: {},
        style: 'simple' as const,
        language: 'english' as const
      };

      // Mock Lambda 500 error
      const serverError = new Error('Server error');
      (serverError as any).response = { status: 500 };
      mockAxiosInstance.post.mockRejectedValueOnce(serverError);

      // Mock Bedrock success
      mockedAxios.post = jest.fn().mockResolvedValueOnce({
        data: {
          content: [{
            text: 'Bedrock explanation after server error'
          }]
        }
      });

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.success).toBe(true);
      expect(mockedAxios.post).toHaveBeenCalled();
    });
  });

  describe('Requirement 3.4: Final fallback explanation', () => {
    it('should return fallback explanation when both Lambda and Bedrock fail', async () => {
      const request = {
        code: 'function totalFailure() {}',
        context: {},
        style: 'teacher' as const,
        language: 'english' as const
      };

      // Mock both Lambda and Bedrock failures
      mockAxiosInstance.post.mockRejectedValue(new Error('Network error'));

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.success).toBe(false);
      expect(response.explanation).toContain('Unable to generate AI explanation');
      expect(response.formatted_explanation.problem).toContain('temporarily unavailable');
      expect(response.formatted_explanation.solution).toContain('try again');
    });

    it('should provide helpful fallback message', async () => {
      const request = {
        code: 'const test = 123;',
        context: {},
        style: 'expert' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockRejectedValue(new Error('Complete failure'));

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.success).toBe(false);
      expect(response.explanation).toBeTruthy();
      expect(response.formatted_explanation).toBeDefined();
      expect(response.formatted_explanation.problem).toBeTruthy();
      expect(response.formatted_explanation.solution).toBeTruthy();
    });

    it('should include timestamp in fallback response', async () => {
      const request = {
        code: 'function test() {}',
        context: {},
        style: 'simple' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockRejectedValue(new Error('Failure'));

      const response = await guardianAPI.getClaudeExplanation(request);

      expect(response.timestamp).toBeDefined();
      expect(new Date(response.timestamp).getTime()).toBeGreaterThan(0);
    });
  });

  describe('Requirement 3.5: Style-specific explanations', () => {
    it('should generate teacher style explanation with beginner-friendly language', async () => {
      const request = {
        code: 'const arr = [1, 2, 3];',
        context: {},
        style: 'teacher' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Teacher explanation',
          formatted_explanation: {
            problem: 'Array declaration',
            why_issue: 'Store multiple values',
            solution: 'Use array literal',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      const prompt = callArgs.prompt;

      // Verify teacher style instructions in prompt
      expect(prompt).toContain('educational');
      expect(prompt).toContain('beginner-friendly');
      expect(prompt).toContain('examples');
      expect(prompt).toContain('step by step');
    });

    it('should generate expert style explanation with technical terminology', async () => {
      const request = {
        code: 'async function fetchData() { return await api.get(); }',
        context: {},
        style: 'expert' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Expert explanation',
          formatted_explanation: {
            problem: 'Async data fetching',
            why_issue: 'Non-blocking I/O',
            solution: 'Promise-based async/await',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      const prompt = callArgs.prompt;

      // Verify expert style instructions in prompt
      expect(prompt).toContain('technical');
      expect(prompt).toContain('concise');
      expect(prompt).toContain('advanced knowledge');
      expect(prompt).toContain('architectural');
      expect(prompt).toContain('performance');
    });

    it('should generate simple style explanation with minimal jargon', async () => {
      const request = {
        code: 'let x = 5;',
        context: {},
        style: 'simple' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Simple explanation',
          formatted_explanation: {
            problem: 'Variable',
            why_issue: 'Store number',
            solution: 'Use let',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      const prompt = callArgs.prompt;

      // Verify simple style instructions in prompt
      expect(prompt).toContain('simplest');
      expect(prompt).toContain('ELI5');
      expect(prompt).toContain('minimal jargon');
      expect(prompt).toContain('everyday analogies');
      expect(prompt).toContain('short sentences');
    });

    it('should pass style parameter to API', async () => {
      const styles: Array<'teacher' | 'expert' | 'simple'> = ['teacher', 'expert', 'simple'];

      for (const style of styles) {
        mockAxiosInstance.post.mockResolvedValue({
          data: {
            success: true,
            explanation: `${style} explanation`,
            formatted_explanation: {
              problem: 'Test',
              why_issue: 'Test',
              solution: 'Test',
              code_examples: [],
              best_practices: []
            },
            timestamp: new Date().toISOString()
          }
        });

        await guardianAPI.getClaudeExplanation({
          code: 'test',
          context: {},
          style,
          language: 'english'
        });

        const callArgs = mockAxiosInstance.post.mock.calls[mockAxiosInstance.post.mock.calls.length - 1][1];
        expect(callArgs.style).toBe(style);
      }
    });
  });

  describe('Requirement 3.6: Language-specific explanations', () => {
    it('should generate explanation in English', async () => {
      const request = {
        code: 'function greet() { return "Hello"; }',
        context: {},
        style: 'teacher' as const,
        language: 'english' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'English explanation',
          formatted_explanation: {
            problem: 'Greeting function',
            why_issue: 'User interaction',
            solution: 'Return string',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(callArgs.language).toBe('english');
      
      // English should not have language-specific instructions
      const prompt = callArgs.prompt;
      expect(prompt).not.toContain('IMPORTANT: Provide the explanation in');
    });

    it('should generate explanation in Hindi', async () => {
      const request = {
        code: 'const name = "राज";',
        context: {},
        style: 'teacher' as const,
        language: 'hindi' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Hindi explanation',
          formatted_explanation: {
            problem: 'नाम चर',
            why_issue: 'डेटा संग्रहण',
            solution: 'const का उपयोग',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(callArgs.language).toBe('hindi');
      
      // Verify Hindi language instructions in prompt
      const prompt = callArgs.prompt;
      expect(prompt).toContain('HINDI');
      expect(prompt).toContain('hindi');
    });

    it('should generate explanation in Tamil', async () => {
      const request = {
        code: 'function calculate() {}',
        context: {},
        style: 'expert' as const,
        language: 'tamil' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Tamil explanation',
          formatted_explanation: {
            problem: 'கணக்கீடு செயல்பாடு',
            why_issue: 'தரவு செயலாக்கம்',
            solution: 'செயல்பாடு வரையறை',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(callArgs.language).toBe('tamil');
      
      // Verify Tamil language instructions in prompt
      const prompt = callArgs.prompt;
      expect(prompt).toContain('TAMIL');
      expect(prompt).toContain('tamil');
    });

    it('should generate explanation in Telugu', async () => {
      const request = {
        code: 'let count = 0;',
        context: {},
        style: 'simple' as const,
        language: 'telugu' as const
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: {
          success: true,
          explanation: 'Telugu explanation',
          formatted_explanation: {
            problem: 'లెక్కింపు వేరియబుల్',
            why_issue: 'సంఖ్య నిల్వ',
            solution: 'let ఉపయోగించండి',
            code_examples: [],
            best_practices: []
          },
          timestamp: new Date().toISOString()
        }
      });

      await guardianAPI.getClaudeExplanation(request);

      const callArgs = mockAxiosInstance.post.mock.calls[0][1];
      expect(callArgs.language).toBe('telugu');
      
      // Verify Telugu language instructions in prompt
      const prompt = callArgs.prompt;
      expect(prompt).toContain('TELUGU');
      expect(prompt).toContain('telugu');
    });

    it('should pass language parameter to API for all supported languages', async () => {
      const languages: Array<'english' | 'hindi' | 'tamil' | 'telugu'> = 
        ['english', 'hindi', 'tamil', 'telugu'];

      for (const language of languages) {
        mockAxiosInstance.post.mockResolvedValue({
          data: {
            success: true,
            explanation: `${language} explanation`,
            formatted_explanation: {
              problem: 'Test',
              why_issue: 'Test',
              solution: 'Test',
              code_examples: [],
              best_practices: []
            },
            timestamp: new Date().toISOString()
          }
        });

        await guardianAPI.getClaudeExplanation({
          code: 'test',
          context: {},
          style: 'teacher',
          language
        });

        const callArgs = mockAxiosInstance.post.mock.calls[mockAxiosInstance.post.mock.calls.length - 1][1];
        expect(callArgs.language).toBe(language);
      }
    });

    it('should include language instructions for non-English languages', async () => {
      const nonEnglishLanguages: Array<'hindi' | 'tamil' | 'telugu'> = ['hindi', 'tamil', 'telugu'];

      for (const language of nonEnglishLanguages) {
        mockAxiosInstance.post.mockResolvedValue({
          data: {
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
          }
        });

        await guardianAPI.getClaudeExplanation({
          code: 'test',
          context: {},
          style: 'teacher',
          language
        });

        const callArgs = mockAxiosInstance.post.mock.calls[mockAxiosInstance.post.mock.calls.length - 1][1];
        const prompt = callArgs.prompt;
        
        // Verify language-specific instructions are present
        expect(prompt).toContain('IMPORTANT: Provide the explanation in');
        expect(prompt.toUpperCase()).toContain(language.toUpperCase());
      }
    });
  });
});
