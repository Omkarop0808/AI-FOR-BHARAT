import * as vscode from 'vscode';
import axios, { AxiosInstance, AxiosError } from 'axios';

// ============================================================================
// Type Definitions
// ============================================================================

export interface SessionData {
    sessionId: string;
    startTime: number;
    endTime?: number;
    duration_ms: number;
    productive_time_ms: number;
    debugging_time_ms: number;
    stuck_time_ms: number;
    idle_time_ms: number;
    fileChanges: number;
    signals_received: number;
    signals_accepted: number;
    risks_detected: number;
    risks_fixed: number;
    patterns?: any[];
    timeWasted?: number;
}

export interface ProductionRisk {
    risk_id: string;
    type: 'security_vulnerability' | 'performance_issue' | 'reliability_risk';
    category: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    title: string;
    description: string;
    line?: number;
    why_dangerous: string;
    fixSuggestion: string;
    codeExample?: string;
    bestPractice?: string;
    learnMore?: string;
    detected_at: string;
}

export interface ProductionRiskResponse {
    success: boolean;
    risks: ProductionRisk[];
    production_readiness_score: number;
    score_breakdown: {
        security: number;
        performance: number;
        reliability: number;
    };
    risk_count: number;
    critical_count: number;
    high_count: number;
    timestamp: string;
}

export interface ProgressiveSignal {
    signal_id: string;
    type: 'time_waste_alert' | 'code_issue';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    suggestion: string;
    timestamp: string;
    intervention_timing: number;
}

export interface SignalResponse {
    success: boolean;
    signals: ProgressiveSignal[];
    signals_count: number;
    timestamp: string;
}

export interface VoiceExplanationResponse {
    success: boolean;
    text_explanation: string;
    audio_url: string;
    language: string;
    duration: number;
    timestamp: string;
}

export interface ContextPattern {
    naming_conventions: {
        variables: string;
        functions: string;
        classes: string;
        files: string;
    };
    state_management: string;
    styling: string;
    testing: string;
    component_patterns: Array<{
        pattern_type: string;
        examples: string[];
        frequency: number;
    }>;
    architecture: {
        type: string;
        layers: string[];
    };
}

export interface ContextResponse {
    success: boolean;
    project_id: string;
    patterns: ContextPattern;
    similar_code: Array<{
        file_path: string;
        function_name: string;
        similarity_score: number;
        description: string;
    }>;
    scan_stats: {
        files_scanned: number;
        scan_duration_ms: number;
        last_updated: string;
    };
}

export interface SkillLevel {
    level: 'beginner' | 'intermediate' | 'advanced';
    score: number;
    progress_to_next: number;
    stars: number;
}

export interface SkillProgressResponse {
    success: boolean;
    user_id: string;
    skill_levels: {
        debugging: SkillLevel;
        architecture: SkillLevel;
        best_practices: SkillLevel;
    };
    milestones: Array<{
        milestone_id: string;
        title: string;
        description: string;
        achieved: boolean;
        achieved_at?: string;
    }>;
    next_challenges: Array<{
        challenge_id: string;
        title: string;
        description: string;
        difficulty: 'easy' | 'medium' | 'hard';
        estimated_time: string;
    }>;
    learning_path: {
        current_focus: string;
        recommended_topics: string[];
        resources: Array<{
            title: string;
            url: string;
            type: 'article' | 'video' | 'course';
        }>;
    };
    guidance_level: 'basic_syntax' | 'intermediate_patterns' | 'advanced_architecture';
}

export interface RetrospectiveResponse {
    success: boolean;
    retrospective: {
        summary: {
            duration: string;
            productivity_score: number;
            focus_score: number;
            efficiency_score: number;
        };
        time_allocation: {
            productive: number;
            debugging: number;
            stuck: number;
            idle: number;
        };
        achievements: Array<{
            title: string;
            description: string;
            icon: string;
        }>;
        improvement_areas: Array<{
            area: string;
            description: string;
            priority: 'high' | 'medium' | 'low';
        }>;
        recommendations: Array<{
            title: string;
            description: string;
            resources: string[];
        }>;
        habit_patterns: Array<{
            pattern: string;
            frequency: string;
            impact: 'positive' | 'negative' | 'neutral';
        }>;
        growth_metrics: {
            debugging_speed: {
                current: number;
                previous: number;
                trend: 'improving' | 'declining' | 'stable';
                stars: number;
            };
            code_quality: {
                current: number;
                previous: number;
                trend: string;
                stars: number;
            };
        };
    };
}

export interface FeedbackRequest {
    user_id: string;
    session_id: string;
    feedback_type: 'signal' | 'risk_alert' | 'explanation' | 'retrospective' | 'session';
    rating: 'positive' | 'negative' | 'neutral';
    quick_feedback: 'thumbs_up' | 'thumbs_down';
    detailed_feedback?: string;
    context: {
        feature_id: string;
        feature_type: string;
        timestamp: string;
    };
}

export interface FeedbackResponse {
    success: boolean;
    feedback_id: string;
    message: string;
    timestamp: string;
}

export interface ClaudeExplanationRequest {
    code: string;
    context: {
        filePath?: string;
        functionName?: string;
        lineNumbers?: string;
        surroundingCode?: string;
        language?: string;
    };
    style: 'teacher' | 'expert' | 'simple';
    language: 'english' | 'hindi' | 'tamil' | 'telugu';
    customInstructions?: string;
}

export interface ClaudeExplanationResponse {
    success: boolean;
    explanation: string;
    formatted_explanation: {
        problem: string;
        why_issue: string;
        solution: string;
        code_examples: string[];
        best_practices: string[];
    };
    timestamp: string;
}

// ============================================================================
// Guardian API Client Class
// ============================================================================

export class GuardianAPI {
    private client: AxiosInstance;
    private apiEndpoint: string;
    private context: vscode.ExtensionContext;
    private authToken: string | null = null;
    private tokenExpiry: number = 0;
    private readonly MAX_RETRIES = 3;
    private readonly INITIAL_RETRY_DELAY = 1000; // 1 second
    private loadingIndicators: Map<string, vscode.Disposable> = new Map();

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        const config = vscode.workspace.getConfiguration('codepartner');
        this.apiEndpoint = config.get('apiEndpoint') || 'https://gh27761582.execute-api.ap-south-1.amazonaws.com/dev';

        // Initialize axios client
        this.client = axios.create({
            baseURL: this.apiEndpoint,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json'
            }
        });

        // Add request interceptor for authentication
        this.client.interceptors.request.use(
            async (config) => {
                // Add auth token if available
                const token = await this.getAuthToken();
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error) => {
                return Promise.reject(error);
            }
        );

        // Add response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => response,
            async (error) => {
                // Handle token expiration
                if (error.response?.status === 401) {
                    await this.refreshAuthToken();
                    // Retry the request with new token
                    return this.client.request(error.config);
                }
                return Promise.reject(error);
            }
        );
    }

    // ========================================================================
    // Authentication Methods (Sub-task 17.1)
    // ========================================================================

    /**
     * Get authentication token, refresh if expired
     */
    private async getAuthToken(): Promise<string | null> {
        // Check if token exists and is not expired
        if (this.authToken && Date.now() < this.tokenExpiry) {
            return this.authToken;
        }

        // Try to get token from storage
        const storedToken = this.context.globalState.get<string>('authToken');
        const storedExpiry = this.context.globalState.get<number>('tokenExpiry', 0);

        if (storedToken && Date.now() < storedExpiry) {
            this.authToken = storedToken;
            this.tokenExpiry = storedExpiry;
            return this.authToken;
        }

        // Token expired or doesn't exist, refresh it
        await this.refreshAuthToken();
        return this.authToken;
    }

    /**
     * Refresh authentication token
     */
    private async refreshAuthToken(): Promise<void> {
        try {
            // For now, generate a simple token
            // In production, this would call Cognito for JWT token
            const userId = this.getUserId();
            this.authToken = `token_${userId}_${Date.now()}`;
            this.tokenExpiry = Date.now() + (3600 * 1000); // 1 hour

            // Store token
            await this.context.globalState.update('authToken', this.authToken);
            await this.context.globalState.update('tokenExpiry', this.tokenExpiry);
        } catch (error) {
            console.error('Failed to refresh auth token:', error);
            vscode.window.showErrorMessage('Authentication failed. Please re-authenticate.');
        }
    }

    /**
     * Handle token expiration
     */
    private async handleTokenExpiration(): Promise<void> {
        await this.refreshAuthToken();
    }

    // ========================================================================
    // API Methods for Lambda Functions (Sub-task 17.2)
    // ========================================================================

    /**
     * Analyze code for time-waste patterns (Signal Detector Lambda)
     */
    async analyzeCode(
        code: string,
        language: string,
        context: {
            skill_level: string;
            description: string;
            file_path: string;
            function_name: string;
        },
        timeSpent: number
    ): Promise<SignalResponse> {
        const operationId = 'analyzeCode';
        this.showLoadingIndicator(operationId, 'Analyzing code patterns...');

        try {
            const response = await this.retryRequest<SignalResponse>(async () => {
                const result = await this.client.post('/analyze', {
                    user_id: this.getUserId(),
                    session_id: this.getSessionId(),
                    code,
                    language,
                    time_spent: timeSpent,
                    context
                });
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to analyze code');
            throw error;
        }
    }

    /**
     * Predict production risks (Production Predictor Lambda)
     */
    async predictRisks(
        code: string,
        language: string,
        filePath: string,
        context?: {
            project_type?: string;
            framework?: string;
        }
    ): Promise<ProductionRiskResponse> {
        const operationId = 'predictRisks';
        this.showLoadingIndicator(operationId, 'Analyzing production risks...');

        try {
            const response = await this.retryRequest<ProductionRiskResponse>(async () => {
                const result = await this.client.post('/predict', {
                    user_id: this.getUserId(),
                    session_id: this.getSessionId(),
                    code,
                    language,
                    file_path: filePath,
                    context: context || {}
                });
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to predict production risks');
            throw error;
        }
    }

    /**
     * Get voice explanation (Voice Explainer Lambda)
     */
    async getVoiceExplanation(
        text: string,
        language: 'hindi' | 'tamil' | 'telugu' | 'english',
        context?: {
            skill_level?: string;
            topic?: string;
        }
    ): Promise<VoiceExplanationResponse> {
        const operationId = 'getVoiceExplanation';
        this.showLoadingIndicator(operationId, 'Generating explanation...');

        try {
            const response = await this.retryRequest<VoiceExplanationResponse>(async () => {
                const result = await this.client.post('/explain', {
                    user_id: this.getUserId(),
                    session_id: this.getSessionId(),
                    text,
                    language,
                    context: context || {}
                });
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to get voice explanation');
            throw error;
        }
    }

    /**
     * Get codebase context (Context Analyzer Lambda)
     */
    async getContext(projectId: string): Promise<ContextResponse> {
        const operationId = 'getContext';
        this.showLoadingIndicator(operationId, 'Analyzing codebase patterns...');

        try {
            const response = await this.retryRequest<ContextResponse>(async () => {
                const result = await this.client.get(`/context/${projectId}`);
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to get codebase context');
            throw error;
        }
    }

    /**
     * Get session retrospective (Session Analyzer Lambda)
     */
    async getSessionRetrospective(sessionData: SessionData): Promise<RetrospectiveResponse> {
        const operationId = 'getSessionRetrospective';
        this.showLoadingIndicator(operationId, 'Generating session retrospective...');

        try {
            const response = await this.retryRequest<RetrospectiveResponse>(async () => {
                const result = await this.client.post('/session/retrospective', {
                    user_id: this.getUserId(),
                    session_id: sessionData.sessionId,
                    session_data: {
                        start_time: new Date(sessionData.startTime).toISOString(),
                        end_time: sessionData.endTime ? new Date(sessionData.endTime).toISOString() : new Date().toISOString(),
                        duration_ms: sessionData.duration_ms,
                        productive_time_ms: sessionData.productive_time_ms,
                        debugging_time_ms: sessionData.debugging_time_ms,
                        stuck_time_ms: sessionData.stuck_time_ms,
                        idle_time_ms: sessionData.idle_time_ms,
                        file_changes: sessionData.fileChanges,
                        signals_received: sessionData.signals_received,
                        signals_accepted: sessionData.signals_accepted,
                        risks_detected: sessionData.risks_detected,
                        risks_fixed: sessionData.risks_fixed
                    }
                });
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to get session retrospective');
            throw error;
        }
    }

    /**
     * Get skill progress (Adaptive Mentor Lambda)
     */
    async getSkillProgress(userId?: string): Promise<SkillProgressResponse> {
        const operationId = 'getSkillProgress';
        this.showLoadingIndicator(operationId, 'Loading skill progress...');

        try {
            const targetUserId = userId || this.getUserId();
            const response = await this.retryRequest<SkillProgressResponse>(async () => {
                const result = await this.client.get(`/progress/${targetUserId}`);
                return result.data;
            });

            this.hideLoadingIndicator(operationId);
            return response;
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to get skill progress');
            throw error;
        }
    }

    /**
     * Submit feedback (Feedback Lambda)
     */
    async submitFeedback(feedback: FeedbackRequest): Promise<FeedbackResponse> {
        try {
            const response = await this.retryRequest<FeedbackResponse>(async () => {
                const result = await this.client.post('/feedback', feedback);
                return result.data;
            });

            return response;
        } catch (error) {
            this.handleApiError(error, 'Failed to submit feedback');
            throw error;
        }
    }

    /**
     * Get Claude AI explanation for code (AWS Bedrock with Claude Sonnet 3)
     * This method can call Claude API directly or via backend Lambda
     */
    async getClaudeExplanation(request: ClaudeExplanationRequest): Promise<ClaudeExplanationResponse> {
        const operationId = 'getClaudeExplanation';
        this.showLoadingIndicator(operationId, 'Generating AI explanation...');

        try {
            // Construct the prompt based on style and language
            const prompt = this.constructClaudePrompt(request);

            // Try to call via backend Lambda first (preferred for production)
            try {
                const response = await this.retryRequest<ClaudeExplanationResponse>(async () => {
                    const result = await this.client.post('/claude/explain', {
                        user_id: this.getUserId(),
                        session_id: this.getSessionId(),
                        prompt,
                        code: request.code,
                        context: request.context,
                        style: request.style,
                        language: request.language,
                        custom_instructions: request.customInstructions
                    });
                    return result.data;
                });

                this.hideLoadingIndicator(operationId);
                return response;
            } catch (lambdaError) {
                // If Lambda fails, fall back to direct AWS Bedrock call
                console.log('Lambda call failed, falling back to direct Bedrock API');
                const directResponse = await this.callBedrockDirectly(prompt, request);
                this.hideLoadingIndicator(operationId);
                return directResponse;
            }
        } catch (error) {
            this.hideLoadingIndicator(operationId);
            this.handleApiError(error, 'Failed to get AI explanation');
            throw error;
        }
    }

    /**
     * Construct Claude prompt based on request parameters
     */
    private constructClaudePrompt(request: ClaudeExplanationRequest): string {
        const { code, context, style, language, customInstructions } = request;

        // Base context information
        let contextInfo = '';
        if (context.filePath) {
            contextInfo += `File: ${context.filePath}\n`;
        }
        if (context.functionName) {
            contextInfo += `Function: ${context.functionName}\n`;
        }
        if (context.lineNumbers) {
            contextInfo += `Lines: ${context.lineNumbers}\n`;
        }
        if (context.language) {
            contextInfo += `Language: ${context.language}\n`;
        }

        // Style-specific instructions
        let styleInstructions = '';
        switch (style) {
            case 'teacher':
                styleInstructions = `Explain this code in a clear, educational manner suitable for learning. 
Use beginner-friendly language, provide examples, and break down complex concepts step by step. 
Act as a patient teacher who wants the student to truly understand the code.`;
                break;
            case 'expert':
                styleInstructions = `Provide a technical, concise explanation assuming advanced knowledge. 
Focus on architectural decisions, performance implications, and best practices. 
Use precise technical terminology and skip basic explanations.`;
                break;
            case 'simple':
                styleInstructions = `Explain this code in the simplest possible terms (ELI5 style). 
Use minimal jargon, everyday analogies, and short sentences. 
Make it accessible to someone with no programming background.`;
                break;
        }

        // Language-specific instructions
        let languageInstructions = '';
        if (language !== 'english') {
            languageInstructions = `\n\nIMPORTANT: Provide the explanation in ${language.toUpperCase()} language. 
Maintain technical accuracy while using natural ${language} phrasing.`;
        }

        // Construct the full prompt
        const prompt = `You are an expert code explainer helping a developer understand their code.

${contextInfo}

Code to explain:
\`\`\`
${code}
\`\`\`

${context.surroundingCode ? `Surrounding context:\n\`\`\`\n${context.surroundingCode}\n\`\`\`\n` : ''}

${styleInstructions}

${languageInstructions}

${customInstructions ? `\nAdditional instructions: ${customInstructions}\n` : ''}

Please provide a comprehensive explanation with the following structure:

1. **Problem Description**: What is this code doing? What problem does it solve?
2. **Why It's Important**: Why does this code matter? What would happen without it?
3. **Solution Approach**: How does this code solve the problem? What's the logic?
4. **Code Examples**: Provide 1-2 concrete examples of how this code works with sample inputs/outputs
5. **Best Practices**: What are the best practices related to this code? Any improvements or considerations?

Make sure to reference specific parts of the code (variable names, function names, line numbers) to make the explanation context-aware and concrete.`;

        return prompt;
    }

    /**
     * Call AWS Bedrock API directly (fallback method)
     */
    private async callBedrockDirectly(
        prompt: string,
        request: ClaudeExplanationRequest
    ): Promise<ClaudeExplanationResponse> {
        try {
            // Get Bedrock configuration from environment
            const bedrockToken = process.env.AWS_BEARER_TOKEN_BEDROCK;
            const bedrockModelId = process.env.BEDROCK_MODEL_ID || 
                'arn:aws:bedrock:ap-south-1:825979908576:inference-profile/apac.anthropic.claude-3-sonnet-20240229-v1:0';
            const bedrockRegion = process.env.BEDROCK_REGION || 'ap-south-1';

            if (!bedrockToken) {
                throw new Error('AWS_BEARER_TOKEN_BEDROCK not configured');
            }

            // Construct Bedrock API endpoint
            const bedrockEndpoint = `https://bedrock-runtime.${bedrockRegion}.amazonaws.com/model/${encodeURIComponent(bedrockModelId)}/invoke`;

            // Prepare the request body for Claude 3
            const requestBody = {
                anthropic_version: "bedrock-2023-05-31",
                max_tokens: 4096,
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ],
                temperature: 0.7,
                top_p: 0.9
            };

            // Make the API call to Bedrock
            const response = await axios.post(bedrockEndpoint, requestBody, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${bedrockToken}`,
                    'Accept': 'application/json'
                },
                timeout: 30000
            });

            // Extract the explanation from Claude's response
            const claudeResponse = response.data;
            const explanation = claudeResponse.content?.[0]?.text || '';

            // Parse the explanation into structured format
            const formattedExplanation = this.parseClaudeExplanation(explanation);

            return {
                success: true,
                explanation,
                formatted_explanation: formattedExplanation,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Direct Bedrock API call failed:', error);
            
            // Return a fallback explanation
            return {
                success: false,
                explanation: 'Unable to generate AI explanation at this time. Please try again later.',
                formatted_explanation: {
                    problem: 'AI service temporarily unavailable',
                    why_issue: 'The explanation service could not be reached',
                    solution: 'Please try again in a few moments',
                    code_examples: [],
                    best_practices: []
                },
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Parse Claude's explanation into structured format
     */
    private parseClaudeExplanation(explanation: string): {
        problem: string;
        why_issue: string;
        solution: string;
        code_examples: string[];
        best_practices: string[];
    } {
        // Try to extract sections from the explanation
        const sections = {
            problem: '',
            why_issue: '',
            solution: '',
            code_examples: [] as string[],
            best_practices: [] as string[]
        };

        try {
            // Extract Problem Description
            const problemMatch = explanation.match(/\*\*Problem Description\*\*:?\s*([\s\S]*?)(?=\*\*|$)/i);
            if (problemMatch) {
                sections.problem = problemMatch[1].trim();
            }

            // Extract Why It's Important
            const whyMatch = explanation.match(/\*\*Why It's Important\*\*:?\s*([\s\S]*?)(?=\*\*|$)/i);
            if (whyMatch) {
                sections.why_issue = whyMatch[1].trim();
            }

            // Extract Solution Approach
            const solutionMatch = explanation.match(/\*\*Solution Approach\*\*:?\s*([\s\S]*?)(?=\*\*|$)/i);
            if (solutionMatch) {
                sections.solution = solutionMatch[1].trim();
            }

            // Extract Code Examples
            const examplesMatch = explanation.match(/\*\*Code Examples\*\*:?\s*([\s\S]*?)(?=\*\*|$)/i);
            if (examplesMatch) {
                const examplesText = examplesMatch[1].trim();
                // Split by numbered items or bullet points
                const examples = examplesText.split(/\n\d+\.|•|-/).filter(e => e.trim());
                sections.code_examples = examples.map(e => e.trim());
            }

            // Extract Best Practices
            const practicesMatch = explanation.match(/\*\*Best Practices\*\*:?\s*([\s\S]*?)(?=\*\*|$)/i);
            if (practicesMatch) {
                const practicesText = practicesMatch[1].trim();
                // Split by numbered items or bullet points
                const practices = practicesText.split(/\n\d+\.|•|-/).filter(p => p.trim());
                sections.best_practices = practices.map(p => p.trim());
            }

            // If no structured sections found, use the whole explanation as problem
            if (!sections.problem && !sections.why_issue && !sections.solution) {
                sections.problem = explanation;
            }
        } catch (parseError) {
            console.error('Error parsing Claude explanation:', parseError);
            sections.problem = explanation;
        }

        return sections;
    }

    // ========================================================================
    // Retry Logic with Exponential Backoff (Sub-task 17.3)
    // ========================================================================

    /**
     * Retry request with exponential backoff
     */
    private async retryRequest<T>(
        requestFn: () => Promise<T>,
        retryCount: number = 0
    ): Promise<T> {
        try {
            return await requestFn();
        } catch (error) {
            const axiosError = error as AxiosError;

            // Don't retry on client errors (4xx except 429)
            if (axiosError.response?.status && axiosError.response.status >= 400 && axiosError.response.status < 500) {
                if (axiosError.response.status !== 429) {
                    throw error;
                }
            }

            // Retry on network errors, 5xx errors, or rate limiting (429)
            if (retryCount < this.MAX_RETRIES) {
                const delay = this.calculateBackoffDelay(retryCount, axiosError.response?.status === 429);
                console.log(`Retrying request (attempt ${retryCount + 1}/${this.MAX_RETRIES}) after ${delay}ms`);
                
                await this.sleep(delay);
                return this.retryRequest(requestFn, retryCount + 1);
            }

            throw error;
        }
    }

    /**
     * Calculate exponential backoff delay
     */
    private calculateBackoffDelay(retryCount: number, isRateLimited: boolean): number {
        // For rate limiting, use longer delays
        const baseDelay = isRateLimited ? 5000 : this.INITIAL_RETRY_DELAY;
        
        // Exponential backoff: delay * 2^retryCount
        const exponentialDelay = baseDelay * Math.pow(2, retryCount);
        
        // Add jitter to prevent thundering herd
        const jitter = Math.random() * 1000;
        
        return exponentialDelay + jitter;
    }

    /**
     * Sleep utility
     */
    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // ========================================================================
    // Error Handling (Sub-task 17.4)
    // ========================================================================

    /**
     * Handle API errors with user-friendly messages
     */
    private handleApiError(error: any, context: string): void {
        const axiosError = error as AxiosError;
        let userMessage = context;

        if (axiosError.response) {
            // Server responded with error
            const status = axiosError.response.status;
            const data = axiosError.response.data as any;

            switch (status) {
                case 400:
                    userMessage = `Invalid request: ${data?.message || 'Please check your input'}`;
                    break;
                case 401:
                    userMessage = 'Authentication failed. Please re-authenticate.';
                    break;
                case 403:
                    userMessage = 'Access denied. Please check your permissions.';
                    break;
                case 404:
                    userMessage = 'Resource not found. The requested endpoint may not exist.';
                    break;
                case 429:
                    userMessage = 'Too many requests. Please wait a moment and try again.';
                    break;
                case 500:
                case 502:
                case 503:
                case 504:
                    userMessage = 'Server error. Please try again later.';
                    break;
                default:
                    userMessage = `${context}: ${data?.message || 'Unknown error'}`;
            }

            // Log detailed error for debugging
            console.error(`API Error [${status}]:`, {
                context,
                status,
                data,
                url: axiosError.config?.url
            });
        } else if (axiosError.request) {
            // Request made but no response
            userMessage = 'Network error: Unable to reach the server. Please check your internet connection.';
            console.error('Network Error:', {
                context,
                request: axiosError.request
            });
        } else {
            // Something else happened
            userMessage = `${context}: ${axiosError.message}`;
            console.error('Request Error:', {
                context,
                message: axiosError.message
            });
        }

        // Display user-friendly error message
        vscode.window.showErrorMessage(userMessage);
    }

    // ========================================================================
    // Loading Indicators (Sub-task 17.5)
    // ========================================================================

    /**
     * Show loading indicator
     */
    private showLoadingIndicator(operationId: string, message: string): void {
        // Create progress notification
        vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: message,
                cancellable: false
            },
            async (progress) => {
                // Store the progress for this operation
                return new Promise<void>((resolve) => {
                    const disposable = {
                        dispose: () => resolve()
                    };
                    this.loadingIndicators.set(operationId, disposable);
                });
            }
        );
    }

    /**
     * Hide loading indicator
     */
    private hideLoadingIndicator(operationId: string): void {
        const indicator = this.loadingIndicators.get(operationId);
        if (indicator) {
            indicator.dispose();
            this.loadingIndicators.delete(operationId);
        }
    }

    /**
     * Show progress for long-running operations
     */
    async withProgress<T>(
        title: string,
        task: (progress: vscode.Progress<{ message?: string; increment?: number }>) => Promise<T>
    ): Promise<T> {
        return vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title,
                cancellable: false
            },
            task
        );
    }

    /**
     * Handle timeout gracefully
     */
    private async withTimeout<T>(promise: Promise<T>, timeoutMs: number, operationName: string): Promise<T> {
        const timeoutPromise = new Promise<T>((_, reject) => {
            setTimeout(() => {
                reject(new Error(`Operation timed out: ${operationName}`));
            }, timeoutMs);
        });

        try {
            return await Promise.race([promise, timeoutPromise]);
        } catch (error) {
            if (error instanceof Error && error.message.includes('timed out')) {
                vscode.window.showWarningMessage(
                    `${operationName} is taking longer than expected. Please wait or try again later.`
                );
            }
            throw error;
        }
    }

    // ========================================================================
    // Utility Methods
    // ========================================================================

    /**
     * Get or create user ID
     */
    private getUserId(): string {
        let userId = this.context.globalState.get<string>('userId');
        
        if (!userId) {
            userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            this.context.globalState.update('userId', userId);
        }

        return userId;
    }

    /**
     * Get current session ID
     */
    private getSessionId(): string {
        let sessionId = this.context.workspaceState.get<string>('currentSessionId');
        
        if (!sessionId) {
            sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            this.context.workspaceState.update('currentSessionId', sessionId);
        }

        return sessionId;
    }

    /**
     * Test API connectivity
     */
    async testConnection(): Promise<boolean> {
        try {
            const response = await this.client.get('/health');
            return response.status === 200;
        } catch (error) {
            console.error('API connection test failed:', error);
            return false;
        }
    }

    /**
     * Clear authentication
     */
    async clearAuth(): Promise<void> {
        this.authToken = null;
        this.tokenExpiry = 0;
        await this.context.globalState.update('authToken', undefined);
        await this.context.globalState.update('tokenExpiry', undefined);
    }
    
    /**
     * Analyze session for time-waste patterns (used by TimeTracker)
     */
    async analyzeSession(sessionData: SessionData): Promise<ProgressiveSignal[]> {
        try {
            const response = await this.client.post('/analyze', {
                user_id: this.getUserId(),
                session_id: sessionData.sessionId,
                code: '', // No specific code, analyzing session patterns
                language: 'session',
                time_spent: sessionData.duration_ms / 1000, // Convert to seconds
                context: {
                    skill_level: 'intermediate', // TODO: Get from user profile
                    description: 'Session analysis',
                    file_path: '',
                    function_name: '',
                    session_data: {
                        productive_time_ms: sessionData.productive_time_ms,
                        debugging_time_ms: sessionData.debugging_time_ms,
                        stuck_time_ms: sessionData.stuck_time_ms,
                        idle_time_ms: sessionData.idle_time_ms,
                        file_changes: sessionData.fileChanges
                    }
                }
            });
            
            return response.data.signals || [];
        } catch (error) {
            console.error('Failed to analyze session:', error);
            return [];
        }
    }
    
    /**
     * Check production risks (used by FileMonitor)
     */
    async checkProductionRisks(code: string, language: string): Promise<ProductionRiskResponse> {
        try {
            const response = await this.predictRisks(code, language, '');
            return response;
        } catch (error) {
            console.error('Failed to check production risks:', error);
            return {
                success: false,
                risks: [],
                production_readiness_score: 100,
                score_breakdown: {
                    security: 100,
                    performance: 100,
                    reliability: 100
                },
                risk_count: 0,
                critical_count: 0,
                high_count: 0,
                timestamp: new Date().toISOString()
            };
        }
    }
    
    /**
     * Get retrospective (used by extension.ts)
     */
    async getRetrospective(sessionData: SessionData): Promise<any> {
        try {
            const response = await this.getSessionRetrospective(sessionData);
            return response.retrospective;
        } catch (error) {
            console.error('Failed to get retrospective:', error);
            throw error;
        }
    }
}
