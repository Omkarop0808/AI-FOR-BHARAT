import * as vscode from 'vscode';
import { GuardianAPI, VoiceExplanationResponse } from '../services/GuardianAPI';

/**
 * AudioPlayer Component
 * 
 * Displays text explanations immediately alongside audio playback.
 * Supports multiple languages (Hindi, English, Tamil, Telugu) with
 * language selection dropdown and feedback collection.
 * 
 * Requirements: 4.1-4.13, 21.1-21.2, 21.12
 */
export class AudioPlayer {
    private context: vscode.ExtensionContext;
    private guardianAPI: GuardianAPI;
    private currentPanel: vscode.WebviewPanel | null = null;
    private audioCache: Map<string, VoiceExplanationResponse> = new Map();
    private currentLanguage: 'hindi' | 'tamil' | 'telugu' | 'english' = 'english';
    private currentExplanation: VoiceExplanationResponse | null = null;
    private currentFormat: 'text-only' | 'voice-only' | 'both' = 'both';
    private currentCodeContext: any = null;
    private currentStyle: 'teacher' | 'expert' | 'simple' = 'teacher';

    constructor(context: vscode.ExtensionContext, guardianAPI: GuardianAPI) {
        this.context = context;
        this.guardianAPI = guardianAPI;
        
        // Load saved language preference
        const savedLanguage = context.globalState.get<string>('preferredLanguage');
        if (savedLanguage && this.isValidLanguage(savedLanguage)) {
            this.currentLanguage = savedLanguage as any;
        }

        // Load saved format preference
        const savedFormat = context.globalState.get<string>('preferredFormat');
        if (savedFormat && this.isValidFormat(savedFormat)) {
            this.currentFormat = savedFormat as any;
        }

        // Load saved style preference
        const savedStyle = context.globalState.get<string>('preferredStyle');
        if (savedStyle && this.isValidStyle(savedStyle)) {
            this.currentStyle = savedStyle as any;
        }
    }

    /**
     * Show explanation with text and audio player
     * Requirements: 4.8, 4.9, 4.11
     */
    async showExplanation(
        text: string, 
        topic?: string, 
        skillLevel?: string,
        codeContext?: {
            selectedCode?: string;
            filePath?: string;
            functionName?: string;
            lineNumbers?: { start: number; end: number };
        },
        style?: 'teacher' | 'expert' | 'simple'
    ) {
        // Create or show existing panel
        if (this.currentPanel) {
            this.currentPanel.reveal(vscode.ViewColumn.Beside);
        } else {
            this.currentPanel = vscode.window.createWebviewPanel(
                'audioPlayer',
                'CodePartner - Voice Explanation',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            // Handle panel disposal
            this.currentPanel.onDidDispose(() => {
                this.currentPanel = null;
            });

            // Handle messages from webview
            this.currentPanel.webview.onDidReceiveMessage(
                async (message) => {
                    await this.handleWebviewMessage(message);
                },
                undefined,
                this.context.subscriptions
            );
        }

        // Show loading state with text explanation
        this.currentPanel.webview.html = this.getLoadingHTML(text);

        // Store the current style (default to 'teacher' if not provided)
        if (style) {
            this.currentStyle = style;
        }

        // Request explanation from backend (async, non-blocking)
        try {
            // Build context object with code context parameters
            const contextData: any = {
                skill_level: skillLevel || 'intermediate',
                topic: topic || 'general',
                style: this.currentStyle  // Add style to context
            };

            // Add code context parameters if provided
            if (codeContext) {
                if (codeContext.selectedCode) {
                    contextData.selected_code = codeContext.selectedCode;
                }
                if (codeContext.filePath) {
                    contextData.file_path = codeContext.filePath;
                }
                if (codeContext.functionName) {
                    contextData.function_name = codeContext.functionName;
                }
                if (codeContext.lineNumbers) {
                    contextData.line_numbers = codeContext.lineNumbers;
                }
            }

            const cacheKey = `${text}_${this.currentLanguage}_${this.currentStyle}_${JSON.stringify(codeContext || {})}`;
            let explanation = this.audioCache.get(cacheKey);

            if (!explanation) {
                explanation = await this.guardianAPI.getVoiceExplanation(
                    text,
                    this.currentLanguage,
                    contextData
                );
                
                // Cache the explanation
                this.audioCache.set(cacheKey, explanation);
            }

            this.currentExplanation = explanation;
            this.currentCodeContext = codeContext;

            // Update webview with full explanation and audio player
            if (this.currentPanel) {
                this.currentPanel.webview.html = this.getPlayerHTML(explanation);
            }
        } catch (error) {
            // Show error but keep text explanation visible
            console.error('Failed to load audio explanation:', error);
            if (this.currentPanel) {
                this.currentPanel.webview.html = this.getErrorHTML(
                    text,
                    'Audio unavailable, but you can read the explanation above'
                );
            }
        }
    }

    /**
     * Handle messages from webview
     */
    private async handleWebviewMessage(message: any) {
        switch (message.command) {
            case 'changeLanguage':
                await this.changeLanguage(message.language);
                break;

            case 'submitFeedback':
                await this.submitFeedback(message.rating, message.detailedFeedback);
                break;

            case 'audioError':
                this.handleAudioError(message.error);
                break;

            case 'refineExplanation':
                await this.handleRefineExplanation(message.query);
                break;

            case 'changeFormat':
                await this.changeFormat(message.format);
                break;

            case 'changeStyle':
                await this.changeStyle(message.style);
                break;
        }
    }

    /**
     * Change language and reload explanation
     * Requirements: 4.2, 4.7
     */
    private async changeLanguage(language: string) {
        if (!this.isValidLanguage(language)) {
            vscode.window.showErrorMessage(`Invalid language: ${language}`);
            return;
        }

        // Stop current audio if playing
        if (this.currentPanel) {
            this.currentPanel.webview.postMessage({
                command: 'stopAudio'
            });
        }

        this.currentLanguage = language as any;
        
        // Save language preference
        await this.context.globalState.update('preferredLanguage', language);

        // Show loading message for language change
        const languageNames: { [key: string]: string } = {
            'english': 'English',
            'hindi': 'हिंदी',
            'tamil': 'தமிழ்',
            'telugu': 'తెలుగు'
        };
        const languageName = languageNames[language] || language;
        
        if (this.currentPanel) {
            this.currentPanel.webview.html = this.getLoadingHTML(
                `Regenerating explanation in ${languageName}...\n\nPlease wait while we generate the audio in your selected language.`
            );
        }

        // Reload explanation in new language (will regenerate audio)
        if (this.currentExplanation) {
            const originalText = this.currentExplanation.text_explanation;
            await this.showExplanation(originalText, undefined, undefined, this.currentCodeContext);
        }
    }

    /**
     * Change format and update display
     * Requirements: 2.16
     */
    private async changeFormat(format: string) {
        if (!this.isValidFormat(format)) {
            vscode.window.showErrorMessage(`Invalid format: ${format}`);
            return;
        }

        this.currentFormat = format as any;
        
        // Save format preference
        await this.context.globalState.update('preferredFormat', format);

        // Update display with new format
        if (this.currentExplanation && this.currentPanel) {
            this.currentPanel.webview.html = this.getPlayerHTML(this.currentExplanation);
        }
    }

    /**
     * Change explanation style and regenerate explanation
     */
    private async changeStyle(style: string) {
        if (!this.isValidStyle(style)) {
            vscode.window.showErrorMessage(`Invalid style: ${style}`);
            return;
        }

        this.currentStyle = style as any;
        
        // Save style preference
        await this.context.globalState.update('preferredStyle', style);

        // Regenerate explanation with new style if we have current explanation
        if (this.currentExplanation && this.currentPanel) {
            // Show loading state
            this.currentPanel.webview.postMessage({
                command: 'styleChanged',
                message: `Regenerating explanation in ${style} mode...`
            });

            try {
                // Build context with new style
                const contextData: any = {
                    skill_level: 'intermediate',
                    topic: 'code explanation',
                    style: this.currentStyle
                };

                // Add code context if available
                if (this.currentCodeContext) {
                    if (this.currentCodeContext.selectedCode) {
                        contextData.selected_code = this.currentCodeContext.selectedCode;
                    }
                    if (this.currentCodeContext.filePath) {
                        contextData.file_path = this.currentCodeContext.filePath;
                    }
                    if (this.currentCodeContext.functionName) {
                        contextData.function_name = this.currentCodeContext.functionName;
                    }
                    if (this.currentCodeContext.lineNumbers) {
                        contextData.line_numbers = this.currentCodeContext.lineNumbers;
                    }
                }

                // Regenerate explanation with new style
                const regeneratedExplanation = await this.guardianAPI.getVoiceExplanation(
                    this.currentExplanation.text_explanation,
                    this.currentLanguage,
                    contextData
                );

                this.currentExplanation = regeneratedExplanation;

                // Update display
                this.currentPanel.webview.html = this.getPlayerHTML(regeneratedExplanation);
            } catch (error) {
                console.error('Failed to regenerate explanation with new style:', error);
                vscode.window.showErrorMessage('Failed to change explanation style. Please try again.');
            }
        }
    }

    /**
     * Submit feedback
     * Requirements: 21.1, 21.2, 21.12
     */
    private async submitFeedback(rating: 'thumbs_up' | 'thumbs_down', detailedFeedback?: string) {
        try {
            await this.guardianAPI.submitFeedback({
                user_id: this.getUserId(),
                session_id: this.getSessionId(),
                feedback_type: 'explanation',
                rating: rating === 'thumbs_up' ? 'positive' : 'negative',
                quick_feedback: rating,
                detailed_feedback: detailedFeedback,
                context: {
                    feature_id: this.currentExplanation?.audio_url || 'unknown',
                    feature_type: 'voice_explanation',
                    timestamp: new Date().toISOString()
                }
            });

            // Show thank you message
            if (this.currentPanel) {
                this.currentPanel.webview.postMessage({
                    command: 'feedbackSubmitted',
                    message: 'Thank you for your feedback!'
                });
            }
        } catch (error) {
            console.error('Failed to submit feedback:', error);
            vscode.window.showErrorMessage('Failed to submit feedback. Please try again.');
        }
    }

    /**
     * Handle audio playback errors
     * Requirements: 4.6, 4.12
     */
    private handleAudioError(error: string) {
        console.error('Audio playback error:', error);
        
        // Show error message but keep text explanation visible
        vscode.window.showWarningMessage(
            'Audio playback failed. You can still read the text explanation.',
            'OK'
        );
    }

    /**
     * Handle refine explanation request from chat
     * Requirements: 2.17, 2.18
     */
    private async handleRefineExplanation(query: string) {
        if (!this.currentPanel || !this.currentExplanation) {
            return;
        }

        try {
            // Show loading state
            this.currentPanel.webview.postMessage({
                command: 'explanationRefined',
                message: 'Refining explanation...'
            });

            // Build context for Claude API call
            const contextData: any = {
                skill_level: 'intermediate',
                topic: 'code explanation',
                original_explanation: this.currentExplanation.text_explanation,
                user_query: query,
                style: this.currentStyle  // Include current style in refinement
            };

            // Add code context if available
            if (this.currentCodeContext) {
                if (this.currentCodeContext.selectedCode) {
                    contextData.selected_code = this.currentCodeContext.selectedCode;
                }
                if (this.currentCodeContext.filePath) {
                    contextData.file_path = this.currentCodeContext.filePath;
                }
                if (this.currentCodeContext.functionName) {
                    contextData.function_name = this.currentCodeContext.functionName;
                }
                if (this.currentCodeContext.lineNumbers) {
                    contextData.line_numbers = this.currentCodeContext.lineNumbers;
                }
            }

            // Construct refined prompt that includes original context + user query
            const refinedPrompt = `${this.currentExplanation.text_explanation}\n\nUser follow-up question: ${query}`;

            // Call Voice Explainer Lambda with refined context
            // This will use Claude API on the backend to generate refined explanation
            const refinedExplanation = await this.guardianAPI.getVoiceExplanation(
                refinedPrompt,
                this.currentLanguage,
                contextData
            );

            // Update current explanation
            this.currentExplanation = refinedExplanation;

            // Update webview with refined explanation
            if (this.currentPanel) {
                this.currentPanel.webview.html = this.getPlayerHTML(refinedExplanation);
                
                // Notify user that explanation was updated
                this.currentPanel.webview.postMessage({
                    command: 'explanationRefined',
                    message: 'Explanation updated based on your question!'
                });
            }
        } catch (error) {
            console.error('Failed to refine explanation:', error);
            
            // Show error message to user
            vscode.window.showErrorMessage(
                'Failed to refine explanation. Please try again or check your connection.'
            );
            
            if (this.currentPanel) {
                this.currentPanel.webview.postMessage({
                    command: 'explanationRefined',
                    message: 'Failed to refine explanation. Please try again.'
                });
            }
        }
    }

    /**
     * Generate loading HTML with text explanation
     * Requirements: 4.8, 4.9, 4.11
     */
    private getLoadingHTML(text: string): string {
        return this.generateHTML({
            text_explanation: text,
            audio_url: '',
            language: this.currentLanguage,
            duration: 0,
            timestamp: new Date().toISOString(),
            success: true
        }, true);
    }

    /**
     * Generate error HTML with text fallback
     * Requirements: 4.6, 4.12
     */
    private getErrorHTML(text: string, errorMessage: string): string {
        return this.generateHTML({
            text_explanation: text,
            audio_url: '',
            language: this.currentLanguage,
            duration: 0,
            timestamp: new Date().toISOString(),
            success: false
        }, false, errorMessage);
    }

    /**
     * Generate player HTML
     * Requirements: 4.1-4.13
     */
    private getPlayerHTML(explanation: VoiceExplanationResponse): string {
        return this.generateHTML(explanation, false);
    }

    private isValidLanguage(lang: string): boolean {
        return ['hindi', 'tamil', 'telugu', 'english'].includes(lang);
    }

    private isValidFormat(format: string): boolean {
        return ['text-only', 'voice-only', 'both'].includes(format);
    }

    private isValidStyle(style: string): boolean {
        return ['teacher', 'expert', 'simple'].includes(style);
    }

    private getUserId(): string {
        return this.context.globalState.get<string>('userId') || 'unknown';
    }

    private getSessionId(): string {
        return this.context.workspaceState.get<string>('currentSessionId') || 'unknown';
    }

    private generateHTML(
        explanation: VoiceExplanationResponse,
        isLoading: boolean = false,
        errorMessage?: string
    ): string {
        const hasAudio = explanation.audio_url && explanation.audio_url.length > 0;
        
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Voice Explanation</title>
            ${this.getStyles()}
        </head>
        <body>
            <div class="header">
                🎧 Voice Explanation
            </div>

            ${this.getLanguageSelector()}
            ${this.getStyleSelector()}
            ${this.getFormatSelector()}
            ${this.getContextSection()}
            ${this.shouldShowText() ? this.getTextExplanation(explanation.text_explanation) : ''}
            ${isLoading ? this.getLoadingIndicator() : ''}
            ${errorMessage ? this.getErrorMessage(errorMessage) : ''}
            ${hasAudio && !isLoading && this.shouldShowAudio() ? this.getAudioPlayer(explanation) : ''}
            ${this.getChatSection()}
            ${this.getFeedbackSection()}

            ${this.getScript(!!hasAudio, explanation.audio_url || '')}
        </body>
        </html>`;
    }

    private getStyles(): string {
        return `<style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                padding: 20px;
                background: #1e1e1e;
                color: #d4d4d4;
                line-height: 1.8;  /* Increased from 1.6 for better readability (Bug 7 fix) */
                font-size: 15px;  /* Added for better readability (Bug 7 fix) */
            }
            .header {
                font-size: 24px;
                font-weight: bold;
                margin-bottom: 20px;
                color: #4ec9b0;
            }
            .language-selector {
                margin-bottom: 20px;
                padding: 15px;
                background: #252526;
                border-radius: 8px;
            }
            .language-selector select {
                padding: 8px 12px;
                background: #3c3c3c;
                color: #d4d4d4;
                border: 1px solid #555;
                border-radius: 4px;
                font-size: 14px;
            }
            .text-explanation {
                margin: 20px 0;
                padding: 25px;  /* Increased from 20px for better spacing (Bug 7 fix) */
                background: #252526;
                border-left: 4px solid #4ec9b0;
                border-radius: 4px;
                line-height: 1.8;  /* Increased from 1.6 (Bug 7 fix) */
                font-size: 15px;  /* Added for better readability (Bug 7 fix) */
            }
            .text-explanation h1,
            .text-explanation h2,
            .text-explanation h3 {
                font-weight: 600;
                line-height: 1.3;
                color: #5fd4b8;  /* Brighter color for better contrast (Bug 7 fix) */
                margin-top: 25px;  /* Increased from default for better spacing (Bug 7 fix) */
                margin-bottom: 15px;  /* Increased from default for better spacing (Bug 7 fix) */
            }
            .text-explanation h1 {
                font-size: 1.8em;
                border-bottom: 2px solid #4ec9b0;
                padding-bottom: 8px;
            }
            .text-explanation h2 {
                font-size: 1.5em;
                border-bottom: 1px solid #3c3c3c;  /* Added section divider (Bug 7 fix) */
                padding-bottom: 6px;
            }
            .text-explanation h3 {
                font-size: 1.3em;
            }
            .text-explanation ul,
            .text-explanation ol {
                margin: 15px 0;
                padding-left: 30px;
            }
            .text-explanation li {
                margin-bottom: 10px;  /* Increased from 8px for better spacing (Bug 7 fix) */
                line-height: 1.8;  /* Increased from 1.6 (Bug 7 fix) */
            }
            .text-explanation pre {
                background: #1a1a1a;  /* Darker background for better distinction (Bug 7 fix) */
                padding: 15px;
                border-radius: 4px;
                overflow-x: auto;
                border-left: 3px solid #4ec9b0;
                margin: 20px 0;  /* Increased from 15px 0 for better spacing (Bug 7 fix) */
            }
            .text-explanation code {
                font-family: 'Courier New', Consolas, Monaco, monospace;
                font-size: 14px;  /* Changed from 0.9em to fixed size (Bug 7 fix) */
            }
            .text-explanation pre code {
                background: transparent;
                padding: 0;
            }
            .text-explanation strong {
                font-weight: 600;
                color: #e0e0e0;  /* Better contrast (Bug 7 fix) */
            }
            .text-explanation em {
                font-style: italic;
            }
            .text-explanation p {
                margin: 12px 0;  /* Added for better paragraph spacing (Bug 7 fix) */
                color: #e0e0e0;  /* Improved contrast from #d4d4d4 (Bug 7 fix) */
            }
            .audio-player {
                margin: 20px 0;
                padding: 20px;
                background: #2d2d30;
                border-radius: 8px;
            }
            .control-btn {
                padding: 10px 20px;
                background: #0e639c;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                margin-right: 10px;
            }
            .control-btn:hover {
                background: #1177bb;
            }
            .progress-bar {
                width: 100%;
                height: 8px;
                background: #3c3c3c;
                border-radius: 4px;
                margin: 15px 0;
            }
            .progress-fill {
                height: 100%;
                background: #4ec9b0;
                width: 0%;
            }
            .feedback-section {
                margin-top: 30px;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
            }
            .feedback-btn {
                padding: 8px 16px;
                margin-right: 10px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
            }
            .thumbs-up {
                background: #4ec9b0;
                color: white;
            }
            .thumbs-down {
                background: #f48771;
                color: white;
            }
            .loading-indicator {
                padding: 15px;
                background: #2d2d30;
                border-radius: 4px;
                color: #4ec9b0;
            }
            .error-message {
                padding: 15px;
                background: #f48771;
                color: white;
                border-radius: 4px;
                margin: 15px 0;
            }
            .chat-section {
                margin: 20px 0;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
            }
            .chat-section textarea {
                width: 100%;
                padding: 12px;
                background: #3c3c3c;
                color: #d4d4d4;
                border: 1px solid #555;
                border-radius: 4px;
                font-family: inherit;
                font-size: 14px;
                resize: vertical;
                line-height: 1.6;
            }
            .chat-section textarea:focus {
                outline: none;
                border-color: #4ec9b0;
            }
        </style>`;
    }

    private getLanguageSelector(): string {
        return `<div class="language-selector">
            <label>Language: </label>
            <select id="languageSelect" onchange="changeLanguage()">
                <option value="english" ${this.currentLanguage === 'english' ? 'selected' : ''}>English</option>
                <option value="hindi" ${this.currentLanguage === 'hindi' ? 'selected' : ''}>Hindi (हिंदी)</option>
                <option value="tamil" ${this.currentLanguage === 'tamil' ? 'selected' : ''}>Tamil (தமிழ்)</option>
                <option value="telugu" ${this.currentLanguage === 'telugu' ? 'selected' : ''}>Telugu (తెలుగు)</option>
            </select>
        </div>`;
    }

    private getStyleSelector(): string {
        return `<div class="language-selector">
            <label>Explanation Style: </label>
            <select id="styleSelect" onchange="changeStyle()">
                <option value="teacher" ${this.currentStyle === 'teacher' ? 'selected' : ''}>👨‍🏫 Teacher Mode (Educational, beginner-friendly)</option>
                <option value="expert" ${this.currentStyle === 'expert' ? 'selected' : ''}>🎓 Expert Mode (Technical, concise)</option>
                <option value="simple" ${this.currentStyle === 'simple' ? 'selected' : ''}>🌟 Simple Language (ELI5 style)</option>
            </select>
        </div>`;
    }

    private getFormatSelector(): string {
        return `<div class="language-selector">
            <label>Format: </label>
            <label style="margin-left: 10px;">
                <input type="radio" name="format" value="both" ${this.currentFormat === 'both' ? 'checked' : ''} onchange="changeFormat('both')">
                Both Text & Voice
            </label>
            <label style="margin-left: 10px;">
                <input type="radio" name="format" value="text-only" ${this.currentFormat === 'text-only' ? 'checked' : ''} onchange="changeFormat('text-only')">
                Text Only
            </label>
            <label style="margin-left: 10px;">
                <input type="radio" name="format" value="voice-only" ${this.currentFormat === 'voice-only' ? 'checked' : ''} onchange="changeFormat('voice-only')">
                Voice Only
            </label>
        </div>`;
    }

    private shouldShowText(): boolean {
        return this.currentFormat === 'both' || this.currentFormat === 'text-only';
    }

    private shouldShowAudio(): boolean {
        return this.currentFormat === 'both' || this.currentFormat === 'voice-only';
    }

    private getTextExplanation(text: string): string {
        return `<div class="text-explanation">
            <h3>📝 Explanation</h3>
            ${this.formatTextExplanation(text)}
        </div>`;
    }

    /**
     * Get context section display (Bug 2 fix)
     */
    private getContextSection(): string {
        if (!this.currentCodeContext) {
            return '';
        }

        const { selectedCode, filePath, functionName, lineNumbers } = this.currentCodeContext;
        
        if (!selectedCode && !filePath && !functionName) {
            return '';
        }

        return `<div class="text-explanation" style="border-left-color: #569cd6;">
            <h3>📂 Code Context</h3>
            ${filePath ? `<p><strong>File:</strong> <code style="background: #3c3c3c; padding: 2px 6px; border-radius: 3px;">${this.escapeHtml(filePath)}</code></p>` : ''}
            ${functionName ? `<p><strong>Function:</strong> <code style="background: #3c3c3c; padding: 2px 6px; border-radius: 3px;">${this.escapeHtml(functionName)}</code></p>` : ''}
            ${lineNumbers ? `<p><strong>Lines:</strong> ${lineNumbers.start}-${lineNumbers.end}</p>` : ''}
            ${selectedCode ? `<p style="margin-top: 15px;"><strong>Selected Code:</strong></p><pre style="background: #1e1e1e; padding: 15px; border-radius: 4px; overflow-x: auto; border-left: 3px solid #569cd6;"><code>${this.escapeHtml(selectedCode)}</code></pre>` : ''}
        </div>`;
    }

    private formatTextExplanation(text: string): string {
        // Parse and format text with proper structure for educational content
        // Supports: headings, bullet points, code blocks, sections
        
        let formatted = text;
        
        // Remove duplicate phrases (Issue 8 fix)
        formatted = this.removeDuplicatePhrases(formatted);
        
        // Convert markdown-style headings to HTML
        // ### Heading -> <h3>Heading</h3>
        formatted = formatted.replace(/^### (.+)$/gm, '<h3 style="color: #4ec9b0; margin-top: 20px; margin-bottom: 10px;">$1</h3>');
        formatted = formatted.replace(/^## (.+)$/gm, '<h2 style="color: #4ec9b0; margin-top: 25px; margin-bottom: 12px;">$1</h2>');
        formatted = formatted.replace(/^# (.+)$/gm, '<h1 style="color: #4ec9b0; margin-top: 30px; margin-bottom: 15px;">$1</h1>');
        
        // Convert markdown-style code blocks to HTML with syntax highlighting
        formatted = formatted.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            return `<pre style="background: #1e1e1e; padding: 15px; border-radius: 4px; overflow-x: auto; border-left: 3px solid #4ec9b0; margin: 10px 0;"><code>${this.escapeHtml(code.trim())}</code></pre>`;
        });
        
        // Convert inline code to HTML
        formatted = formatted.replace(/`([^`]+)`/g, '<code style="background: #3c3c3c; padding: 2px 6px; border-radius: 3px; font-family: \'Courier New\', monospace;">$1</code>');
        
        // Convert markdown-style bullet points to HTML
        // - Item -> <li>Item</li>
        formatted = formatted.replace(/^- (.+)$/gm, '<li style="margin-left: 20px; margin-bottom: 5px;">$1</li>');
        formatted = formatted.replace(/^• (.+)$/gm, '<li style="margin-left: 20px; margin-bottom: 5px;">$1</li>');
        formatted = formatted.replace(/^\* (.+)$/gm, '<li style="margin-left: 20px; margin-bottom: 5px;">$1</li>');
        
        // Wrap consecutive <li> elements in <ul>
        formatted = formatted.replace(/(<li[^>]*>.*?<\/li>\s*)+/gs, (match) => {
            return `<ul style="list-style-type: disc; margin: 10px 0; padding-left: 20px;">${match}</ul>`;
        });
        
        // Convert numbered lists to HTML
        // 1. Item -> <li>Item</li>
        formatted = formatted.replace(/^\d+\.\s+(.+)$/gm, '<li style="margin-left: 20px; margin-bottom: 5px;">$1</li>');
        
        // Wrap consecutive numbered <li> elements in <ol>
        formatted = formatted.replace(/(<li[^>]*>.*?<\/li>\s*)+/gs, (match) => {
            // Check if this is already wrapped in <ul>
            if (match.includes('<ul')) {
                return match;
            }
            return `<ol style="list-style-type: decimal; margin: 10px 0; padding-left: 20px;">${match}</ol>`;
        });
        
        // Convert bold text **text** to HTML
        formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong style="color: #dcdcaa;">$1</strong>');
        
        // Convert italic text *text* to HTML
        formatted = formatted.replace(/\*(.+?)\*/g, '<em style="color: #ce9178;">$1</em>');
        
        // Convert line breaks to <br> (but not inside <pre> or <code> blocks)
        formatted = formatted.replace(/\n(?![^<]*<\/(?:pre|code)>)/g, '<br>');
        
        // Add section styling for common educational sections
        formatted = this.highlightEducationalSections(formatted);
        
        return formatted;
    }

    /**
     * Remove duplicate phrases from explanation text (Issue 8 fix)
     * Removes repeated phrases like "Hey! Let me explain this issue:"
     */
    private removeDuplicatePhrases(text: string): string {
        // Common repeated phrases to remove
        const repeatedPhrases = [
            'Hey! Let me explain this issue:',
            'Let me explain this issue:',
            'Hey! Let me explain:',
            'Let me explain:',
            'Here\'s the explanation:',
            'I\'ll explain this:'
        ];

        // Remove duplicate occurrences of common phrases
        repeatedPhrases.forEach(phrase => {
            // Create regex to match the phrase (case-insensitive)
            const regex = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
            const matches = text.match(regex);

            // If phrase appears more than once, keep only the first occurrence
            if (matches && matches.length > 1) {
                // Replace all occurrences after the first with empty string
                let firstFound = false;
                text = text.replace(regex, (match) => {
                    if (!firstFound) {
                        firstFound = true;
                        return match; // Keep first occurrence
                    }
                    return ''; // Remove subsequent occurrences
                });
            }
        });

        // Remove duplicate paragraphs (exact matches)
        const paragraphs = text.split(/\n\n+/);
        const uniqueParagraphs: string[] = [];
        const seenParagraphs = new Set<string>();

        paragraphs.forEach(para => {
            const trimmed = para.trim();
            if (trimmed && !seenParagraphs.has(trimmed)) {
                uniqueParagraphs.push(para);
                seenParagraphs.add(trimmed);
            } else if (trimmed) {
                // Duplicate paragraph found, skip it
                console.log('Removed duplicate paragraph:', trimmed.substring(0, 50) + '...');
            }
        });

        text = uniqueParagraphs.join('\n\n');

        // Remove excessive whitespace
        text = text.replace(/\n{3,}/g, '\n\n'); // Max 2 consecutive newlines
        text = text.replace(/[ \t]+/g, ' '); // Multiple spaces to single space
        text = text.trim();

        return text;
    }


    /**
     * Highlight common educational sections with visual styling
     */
    private highlightEducationalSections(text: string): string {
        const sections = [
            { pattern: /(Problem Description|Problem|Issue Description)/gi, icon: '🔍', color: '#f48771' },
            { pattern: /(Why It's An Issue|Why This Matters|Impact)/gi, icon: '⚠️', color: '#dcdcaa' },
            { pattern: /(Solution|Fix|How to Fix|Resolution)/gi, icon: '✅', color: '#4ec9b0' },
            { pattern: /(Code Example|Example|Sample Code)/gi, icon: '💻', color: '#569cd6' },
            { pattern: /(Best Practice|Best Practices|Recommendation|Tips)/gi, icon: '💡', color: '#c586c0' }
        ];
        
        let formatted = text;
        
        for (const section of sections) {
            formatted = formatted.replace(
                new RegExp(`<h[123][^>]*>(${section.pattern.source})<\/h[123]>`, 'gi'),
                (match, heading) => {
                    return match.replace(
                        heading,
                        `${section.icon} <span style="color: ${section.color};">${heading}</span>`
                    );
                }
            );
        }
        
        return formatted;
    }

    /**
     * Escape HTML special characters to prevent XSS
     */
    private escapeHtml(text: string): string {
        const map: { [key: string]: string } = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, (char) => map[char]);
    }

    private getLoadingIndicator(): string {
        return `<div class="loading-indicator">
            ⏳ Loading audio...
        </div>`;
    }

    private getErrorMessage(message: string): string {
        return `<div class="error-message">
            ⚠️ ${message}
        </div>`;
    }

    private getAudioPlayer(explanation: VoiceExplanationResponse): string {
        return `<div class="audio-player">
            <h3>🔊 Audio Playback</h3>
            <audio id="audioElement" src="${explanation.audio_url}"></audio>
            <div>
                <button class="control-btn" onclick="playAudio()">▶️ Play</button>
                <button class="control-btn" onclick="pauseAudio()">⏸️ Pause</button>
                <button class="control-btn" onclick="replayAudio()">🔄 Replay</button>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" id="progressFill"></div>
            </div>
            <div id="timeDisplay">0:00 / ${this.formatDuration(explanation.duration)}</div>
        </div>`;
    }

    private getChatSection(): string {
        return `<div class="chat-section">
            <h3>💬 Refine Explanation</h3>
            <p style="color: #858585; font-size: 14px; margin-bottom: 10px;">
                Ask follow-up questions or request different explanations (e.g., "explain with examples", "make it simpler", "show me the fix")
            </p>
            <textarea 
                id="chatInput" 
                placeholder="Type your question or refinement request..."
                rows="3"
            ></textarea>
            <button class="control-btn" onclick="refineExplanation()" style="margin-top: 10px;">
                🔄 Refine Explanation
            </button>
            <div id="chatMessage" style="margin-top: 10px; color: #4ec9b0;"></div>
        </div>`;
    }

    private getFeedbackSection(): string {
        return `<div class="feedback-section">
            <h3>💬 Was this helpful?</h3>
            <button class="feedback-btn thumbs-up" onclick="submitFeedback('thumbs_up')">👍 Yes</button>
            <button class="feedback-btn thumbs-down" onclick="submitFeedback('thumbs_down')">👎 No</button>
            <div id="feedbackMessage" style="margin-top: 10px; color: #4ec9b0;"></div>
        </div>`;
    }

    private formatDuration(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    private getScript(hasAudio: boolean, audioUrl: string): string {
        return `<script>
            const vscode = acquireVsCodeApi();
            ${hasAudio ? `
            const audio = document.getElementById('audioElement');
            const progressFill = document.getElementById('progressFill');
            const timeDisplay = document.getElementById('timeDisplay');

            function playAudio() {
                audio.play().catch(err => {
                    vscode.postMessage({ command: 'audioError', error: err.message });
                });
            }

            function pauseAudio() {
                audio.pause();
            }

            function replayAudio() {
                audio.currentTime = 0;
                audio.play();
            }

            audio.addEventListener('timeupdate', () => {
                const progress = (audio.currentTime / audio.duration) * 100;
                progressFill.style.width = progress + '%';
                
                const current = formatTime(audio.currentTime);
                const total = formatTime(audio.duration);
                timeDisplay.textContent = current + ' / ' + total;
            });

            audio.addEventListener('error', (e) => {
                vscode.postMessage({ command: 'audioError', error: 'Failed to load audio' });
            });

            function formatTime(seconds) {
                const mins = Math.floor(seconds / 60);
                const secs = Math.floor(seconds % 60);
                return mins + ':' + secs.toString().padStart(2, '0');
            }
            ` : ''}

            function changeLanguage() {
                const select = document.getElementById('languageSelect');
                vscode.postMessage({
                    command: 'changeLanguage',
                    language: select.value
                });
            }

            function changeStyle() {
                const select = document.getElementById('styleSelect');
                vscode.postMessage({
                    command: 'changeStyle',
                    style: select.value
                });
            }

            function changeFormat(format) {
                vscode.postMessage({
                    command: 'changeFormat',
                    format: format
                });
            }

            function submitFeedback(rating) {
                vscode.postMessage({
                    command: 'submitFeedback',
                    rating: rating
                });
                document.getElementById('feedbackMessage').textContent = 'Thank you for your feedback!';
            }

            function refineExplanation() {
                const chatInput = document.getElementById('chatInput');
                const query = chatInput.value.trim();
                
                if (!query) {
                    document.getElementById('chatMessage').textContent = 'Please enter a question or refinement request.';
                    return;
                }
                
                // Show loading message
                document.getElementById('chatMessage').textContent = 'Refining explanation...';
                
                // Send message to extension
                vscode.postMessage({
                    command: 'refineExplanation',
                    query: query
                });
                
                // Clear input
                chatInput.value = '';
            }

            window.addEventListener('message', event => {
                const message = event.data;
                if (message.command === 'feedbackSubmitted') {
                    document.getElementById('feedbackMessage').textContent = message.message;
                } else if (message.command === 'explanationRefined') {
                    document.getElementById('chatMessage').textContent = message.message || 'Explanation updated!';
                } else if (message.command === 'stopAudio') {
                    // Stop audio playback when language is changed
                    ${hasAudio ? `
                    if (audio) {
                        audio.pause();
                        audio.currentTime = 0;
                    }
                    ` : ''}
                }
            });
        </script>`;
    }
}
