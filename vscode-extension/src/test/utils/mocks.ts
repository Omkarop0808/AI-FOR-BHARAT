/**
 * Mock implementations for testing AI Integration Completion
 */

import { EventEmitter } from 'events';

/**
 * Mock GuardianAPI for testing
 */
export class MockGuardianAPI extends EventEmitter {
  private mockResponses: Map<string, any> = new Map();
  private callHistory: Array<{ method: string; args: any[] }> = [];

  constructor() {
    super();
  }

  /**
   * Set a mock response for a specific method
   */
  setMockResponse(method: string, response: any) {
    this.mockResponses.set(method, response);
  }

  /**
   * Get call history for testing
   */
  getCallHistory() {
    return this.callHistory;
  }

  /**
   * Clear call history
   */
  clearCallHistory() {
    this.callHistory = [];
  }

  /**
   * Mock getClaudeExplanation
   */
  async getClaudeExplanation(request: any): Promise<any> {
    this.callHistory.push({ method: 'getClaudeExplanation', args: [request] });
    const response = this.mockResponses.get('getClaudeExplanation');
    if (response instanceof Error) {
      throw response;
    }
    return response || {
      success: true,
      explanation: 'Mock explanation',
      formatted_explanation: {
        problem: 'Mock problem',
        why_issue: 'Mock why',
        solution: 'Mock solution',
        code_examples: [],
        best_practices: []
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Mock getVoiceExplanation
   */
  async getVoiceExplanation(text: string, language: string, context: any): Promise<any> {
    this.callHistory.push({ method: 'getVoiceExplanation', args: [text, language, context] });
    const response = this.mockResponses.get('getVoiceExplanation');
    if (response instanceof Error) {
      throw response;
    }
    return response || {
      success: true,
      text_explanation: text,
      audio_url: 'https://mock-audio.mp3',
      language,
      duration: 30,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Mock getContext
   */
  async getContext(projectId: string): Promise<any> {
    this.callHistory.push({ method: 'getContext', args: [projectId] });
    const response = this.mockResponses.get('getContext');
    if (response instanceof Error) {
      throw response;
    }
    return response || {
      success: true,
      patterns: [],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Mock submitFeedback
   */
  async submitFeedback(feedback: any): Promise<any> {
    this.callHistory.push({ method: 'submitFeedback', args: [feedback] });
    const response = this.mockResponses.get('submitFeedback');
    if (response instanceof Error) {
      throw response;
    }
    return response || {
      success: true,
      message: 'Feedback submitted',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Mock showLoadingIndicator
   */
  showLoadingIndicator(operationId: string, message: string) {
    this.callHistory.push({ method: 'showLoadingIndicator', args: [operationId, message] });
    this.emit('loadingStart', { operationId, message });
  }

  /**
   * Mock hideLoadingIndicator
   */
  hideLoadingIndicator(operationId: string) {
    this.callHistory.push({ method: 'hideLoadingIndicator', args: [operationId] });
    this.emit('loadingEnd', { operationId });
  }
}

/**
 * Mock ContextBuilder for testing
 */
export class MockContextBuilder {
  private mockContext: any = null;
  private mockFunctionName: string = '';
  private callHistory: Array<{ method: string; args: any[] }> = [];

  /**
   * Set mock context to return
   */
  setMockContext(context: any) {
    this.mockContext = context;
  }

  /**
   * Set mock function name
   */
  setMockFunctionName(name: string) {
    this.mockFunctionName = name;
  }

  /**
   * Get call history
   */
  getCallHistory() {
    return this.callHistory;
  }

  /**
   * Mock buildContext
   */
  async buildContext(params: any): Promise<any> {
    this.callHistory.push({ method: 'buildContext', args: [params] });
    return this.mockContext || {
      codeBlock: params.codeBlock || 'mock code',
      surroundingCode: 'mock surrounding code',
      filePath: 'test.ts',
      functionName: this.mockFunctionName,
      lineNumbers: { start: 1, end: 10 },
      language: 'typescript',
      mode: params.mode || 'teacher'
    };
  }

  /**
   * Mock detectFunctionName
   */
  async detectFunctionName(editor: any): Promise<string> {
    this.callHistory.push({ method: 'detectFunctionName', args: [editor] });
    return this.mockFunctionName;
  }

  /**
   * Mock getCodebasePatterns
   */
  async getCodebasePatterns(): Promise<any> {
    this.callHistory.push({ method: 'getCodebasePatterns', args: [] });
    return [];
  }
}

/**
 * Mock AudioPlayer for testing
 */
export class MockAudioPlayer extends EventEmitter {
  private isPlaying: boolean = false;
  private currentTime: number = 0;
  private duration: number = 30;
  private callHistory: Array<{ method: string; args: any[] }> = [];

  /**
   * Get call history
   */
  getCallHistory() {
    return this.callHistory;
  }

  /**
   * Mock showExplanationWithContext
   */
  async showExplanationWithContext(params: any): Promise<void> {
    this.callHistory.push({ method: 'showExplanationWithContext', args: [params] });
    this.emit('explanationShown', params);
  }

  /**
   * Mock play
   */
  play() {
    this.callHistory.push({ method: 'play', args: [] });
    this.isPlaying = true;
    this.emit('play');
  }

  /**
   * Mock pause
   */
  pause() {
    this.callHistory.push({ method: 'pause', args: [] });
    this.isPlaying = false;
    this.emit('pause');
  }

  /**
   * Mock seek
   */
  seek(time: number) {
    this.callHistory.push({ method: 'seek', args: [time] });
    this.currentTime = time;
    this.emit('seek', time);
  }

  /**
   * Mock changeLanguage
   */
  async changeLanguage(language: string): Promise<void> {
    this.callHistory.push({ method: 'changeLanguage', args: [language] });
    this.emit('languageChanged', language);
  }

  /**
   * Mock changeStyle
   */
  async changeStyle(style: string): Promise<void> {
    this.callHistory.push({ method: 'changeStyle', args: [style] });
    this.emit('styleChanged', style);
  }

  /**
   * Get current state
   */
  getState() {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.currentTime,
      duration: this.duration
    };
  }
}

/**
 * Mock PromptTemplates for testing
 */
export class MockPromptTemplates {
  private callHistory: Array<{ method: string; args: any[] }> = [];

  /**
   * Get call history
   */
  getCallHistory() {
    return this.callHistory;
  }

  /**
   * Mock getModeInstructions
   */
  getModeInstructions(mode: string): string {
    this.callHistory.push({ method: 'getModeInstructions', args: [mode] });
    return `Mock ${mode} instructions`;
  }

  /**
   * Mock getStructuredExplanationTemplate
   */
  getStructuredExplanationTemplate(context: any): string {
    this.callHistory.push({ method: 'getStructuredExplanationTemplate', args: [context] });
    return 'Mock structured template';
  }

  /**
   * Mock getVoiceTemplate
   */
  getVoiceTemplate(context: any, textExplanation: string): string {
    this.callHistory.push({ method: 'getVoiceTemplate', args: [context, textExplanation] });
    return 'Mock voice template';
  }
}
