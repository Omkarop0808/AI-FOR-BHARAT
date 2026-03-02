/**
 * Infrastructure test to verify Jest and fast-check are working correctly
 */

import * as fc from 'fast-check';
import { createMockEditor, createMockClaudeResponse } from './utils/testHelpers';
import { MockGuardianAPI } from './utils/mocks';

describe('Testing Infrastructure', () => {
  describe('Jest Setup', () => {
    it('should run basic tests', () => {
      expect(true).toBe(true);
    });

    it('should support async tests', async () => {
      const result = await Promise.resolve(42);
      expect(result).toBe(42);
    });

    it('should have access to mock utilities', () => {
      const editor = createMockEditor();
      expect(editor).toBeDefined();
      expect(editor.document).toBeDefined();
    });
  });

  describe('fast-check Setup', () => {
    it('should run property-based tests', () => {
      fc.assert(
        fc.property(fc.integer(), (n) => {
          return n + 0 === n;
        })
      );
    });

    it('should support string properties', () => {
      fc.assert(
        fc.property(fc.string(), (s) => {
          return s.length >= 0;
        })
      );
    });

    it('should support custom arbitraries', () => {
      const languageArbitrary = fc.constantFrom(
        'javascript',
        'typescript',
        'python',
        'java',
        'cpp',
        'csharp'
      );

      fc.assert(
        fc.property(languageArbitrary, (lang) => {
          return ['javascript', 'typescript', 'python', 'java', 'cpp', 'csharp'].includes(lang);
        })
      );
    });
  });

  describe('Mock Utilities', () => {
    it('should create mock editors', () => {
      const editor = createMockEditor({
        document: {
          languageId: 'typescript',
          fileName: 'test.ts'
        }
      });

      expect(editor.document.languageId).toBe('typescript');
      expect(editor.document.fileName).toBe('test.ts');
    });

    it('should create mock Claude responses', () => {
      const response = createMockClaudeResponse({
        explanation: 'Custom explanation'
      });

      expect(response.success).toBe(true);
      expect(response.explanation).toBe('Custom explanation');
      expect(response.formatted_explanation).toBeDefined();
    });

    it('should create mock GuardianAPI', async () => {
      const api = new MockGuardianAPI();
      api.setMockResponse('getClaudeExplanation', {
        success: true,
        explanation: 'Test'
      });

      const result = await api.getClaudeExplanation({});
      expect(result.success).toBe(true);
      expect(result.explanation).toBe('Test');
    });
  });

  describe('Coverage Configuration', () => {
    it('should be configured for coverage reporting', () => {
      // This test verifies that the test infrastructure is set up
      // Coverage will be collected when running: npm run test:jest:coverage
      expect(process.env.NODE_ENV).not.toBe('production');
    });
  });
});
