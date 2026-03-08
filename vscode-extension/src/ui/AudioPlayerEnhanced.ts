/**
 * Enhanced AudioPlayer Component
 * 
 * PHASE 3, 5, 6, 7 FIXES:
 * - Structured explanation format with correct/wrong detection
 * - Mode-specific explanation generation
 * - RAG/context system integration
 * - Improved UI rendering
 * 
 * This is the enhanced version that will replace AudioPlayer.ts
 */

import * as vscode from 'vscode';
import { GuardianAPI, VoiceExplanationResponse, ClaudeExplanationResponse } from '../services/GuardianAPI';
import { ContextBuilder, ContextBuilderParams } from '../services/ContextBuilder';
import { PromptTemplates, ExplanationContext } from '../services/PromptTemplates';

export interface EnhancedExplanationContext extends ContextBuilderParams {
    signal?: any; // For notification AI help integration
}

export class AudioPlayerEnhanced {
    private context: vscode.ExtensionContext;
    private guardianAPI: GuardianAPI;
    private contextBuilder: ContextBuilder;
    private currentPanel: vscode.WebviewPanel | null = null;
    private audioCache: Map<string, VoiceExplanationResponse> = new Map();
    private currentLanguage: 'hindi' | 'tamil' | 'telugu' | 'english' = 'english';
    private currentExplanation: VoiceExplanationResponse | null = null;
    private currentFormat: 'text-only' | 'voice-only' | 'both' = 'both';
    private currentCodeContext: any = null;
    private currentStyle: 'teacher' | 'expert' | 'simple' = 'teacher';
    private currentStructuredExplanation: ClaudeExplanationResponse | null = null;

    constructor(context: vscode.ExtensionContext, guardianAPI: GuardianAPI) {
        this.context = context;
        this.guardianAPI = guardianAPI;
        this.contextBuilder = new ContextBuilder(context, guardianAPI);
        
        // Load saved preferences
        const savedLanguage = context.globalState.get<string>('preferredLanguage');
        if (savedLanguage && this.isValidLanguage(savedLanguage)) {
            this.currentLanguage = savedLanguage as any;
        }

        const savedFormat = context.globalState.get<string>('preferredFormat');
        if (savedFormat && this.isValidFormat(savedFormat)) {
            this.currentFormat = savedFormat as any;
        }

        const savedStyle = context.globalState.get<string>('preferredStyle');
        if (savedStyle && this.isValidStyle(savedStyle)) {
            this.currentStyle = savedStyle as any;
        }
    }

    /**
     * PHASE 2 FIX: Show explanation with full context (for notification AI help)
     */
    async showExplanationWithContext(contextParams: EnhancedExplanationContext) {
        try {
            // Build comprehensive context using ContextBuilder
            const explanationContext = await this.contextBuilder.buildContext(contextParams);
            
            // Get codebase patterns for RAG
            const codebasePatterns = await this.contextBuilder.getCodebasePatterns();
            
            // Generate structured explanation using Claude
            await this.generateAndShowStructuredExplanation(explanationContext, codebasePatterns);
        } catch (error) {
            console.error('Failed to show explanation with context:', error);
            vscode.window.showErrorMessage('Failed to generate explanation. Please try again.');
        }
    }

    /**
     * PHASE 3 & 5 & 6 FIX: Generate structured explanation with mode-specific prompts and RAG context
     */
    private async generateAndShowStructuredExplanation(
        explanationContext: ExplanationContext,
        codebasePatterns?: any
    ) {
        // Create or show panel
        if (this.currentPanel) {
            this.currentPanel.reveal(vscode.ViewColumn.Beside);
        } else {
            this.currentPanel = vscode.window.createWebviewPanel(
                'codepartnerExplanation',
                'Voice Explanation',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            this.currentPanel.onDidDispose(() => {
                this.currentPanel = null;
            });

            this.currentPanel.webview.onDidReceiveMessage(
                async (message) => {
                    await this.handleWebviewMessage(message);
                },
                undefined,
                this.context.subscriptions
            );
        }

        // Show loading state
        if (this.currentPanel) {
            this.currentPanel.webview.html = this.getLoadingHTML('Generating AI explanation...');
        }

        try {
            // PHASE 3: Use structured prompt template
            let prompt: string;
            if (explanationContext.userCode && explanationContext.correctCode) {
                // Code comparison (wrong vs correct)
                prompt = PromptTemplates.getCodeComparisonTemplate(explanationContext);
            } else if (codebasePatterns) {
                // Context-aware with RAG
                prompt = PromptTemplates.getContextAwareTemplate(explanationContext, codebasePatterns);
            } else {
                // Standard structured explanation
                prompt = PromptTemplates.getStructuredExplanationTemplate(explanationContext);
            }

            // Call Claude API for structured explanation
            const claudeResponse = await this.guardianAPI.getClaudeExplanation({
                code: explanationContext.codeBlock,
                context: {
                    filePath: explanationContext.filePath,
                    functionName: explanationContext.functionName,
                    lineNumbers: explanationContext.lineNumbers ? 
                        `${explanationContext.lineNumbers.start}-${explanationContext.lineNumbers.end}` : undefined,
                    surroundingCode: explanationContext.surroundingCode,
                    language: explanationContext.language
                },
                style: explanationContext.mode,
                language: this.currentLanguage,
                customInstructions: prompt
            });

            this.currentStructuredExplanation = claudeResponse;
            this.currentCodeContext = explanationContext;

            // PHASE 5: Generate mode-specific voice explanation
            if (this.shouldShowAudio()) {
                await this.generateVoiceExplanation(claudeResponse.explanation, explanationContext);
            }

            // PHASE 7: Render structured explanation with improved UI
            if (this.currentPanel) {
                this.currentPanel.webview.html = this.getStructuredExplanationHTML(
                    claudeResponse,
                    this.currentExplanation
                );
            }

            // Save to history
            await this.contextBuilder.saveToHistory({
                explanation: claudeResponse.explanation,
                context: explanationContext,
                language: this.currentLanguage,
                style: this.currentStyle
            });

        } catch (error) {
            console.error('Failed to generate structured explanation:', error);
            if (this.currentPanel) {
                this.currentPanel.webview.html = this.getErrorHTML(
                    'Failed to generate explanation',
                    'Please check your connection and try again.'
                );
            }
        }
    }

    /**
     * PHASE 5 FIX: Generate mode-specific voice explanation
     */
    private async generateVoiceExplanation(textExplanation: string, context: ExplanationContext) {
        try {
            // Generate voice-optimized text using mode-specific template
            const voicePrompt = PromptTemplates.getVoiceTemplate(context, textExplanation);
            
            // Call Voice Explainer Lambda with voice-optimized text
            const voiceResponse = await this.guardianAPI.getVoiceExplanation(
                voicePrompt,
                this.currentLanguage,
                {
                    skill_level: 'intermediate',
                    topic: 'code explanation'
                }
            );

            this.currentExplanation = voiceResponse;
        } catch (error) {
            console.error('Failed to generate voice explanation:', error);
            // Continue without voice - text explanation is still available
        }
    }

    /**
     * Handle webview messages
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
     * Change language and regenerate
     */
    private async changeLanguage(language: string) {
        if (!this.isValidLanguage(language)) {
            vscode.window.showErrorMessage(`Invalid language: ${language}`);
            return;
        }

        this.currentLanguage = language as any;
        await this.context.globalState.update('preferredLanguage', language);

        // Regenerate explanation in new language
        if (this.currentCodeContext) {
            await this.generateAndShowStructuredExplanation(this.currentCodeContext);
        }
    }

    /**
     * Change format
     */
    private async changeFormat(format: string) {
        if (!this.isValidFormat(format)) {
            vscode.window.showErrorMessage(`Invalid format: ${format}`);
            return;
        }

        this.currentFormat = format as any;
        await this.context.globalState.update('preferredFormat', format);

        // Update display
        if (this.currentStructuredExplanation && this.currentPanel) {
            this.currentPanel.webview.html = this.getStructuredExplanationHTML(
                this.currentStructuredExplanation,
                this.currentExplanation
            );
        }
    }

    /**
     * Change style and regenerate
     */
    private async changeStyle(style: string) {
        if (!this.isValidStyle(style)) {
            vscode.window.showErrorMessage(`Invalid style: ${style}`);
            return;
        }

        this.currentStyle = style as any;
        await this.context.globalState.update('preferredStyle', style);

        // Regenerate with new style
        if (this.currentCodeContext) {
            this.currentCodeContext.mode = style as any;
            await this.generateAndShowStructuredExplanation(this.currentCodeContext);
        }
    }

    /**
     * Handle refinement (custom instructions and questions)
     */
    private async handleRefineExplanation(query: string) {
        if (!this.currentPanel || !this.currentStructuredExplanation || !this.currentCodeContext) {
            return;
        }

        try {
            // Show loading in the panel
            this.currentPanel.webview.html = this.getLoadingHTML('Regenerating explanation with your instructions...');

            // Generate refinement prompt
            const refinementPrompt = PromptTemplates.getRefinementTemplate(
                this.currentStructuredExplanation.explanation,
                query,
                this.currentCodeContext
            );

            // Call Claude API
            const refinedResponse = await this.guardianAPI.getClaudeExplanation({
                code: this.currentCodeContext.codeBlock,
                context: {
                    filePath: this.currentCodeContext.filePath,
                    functionName: this.currentCodeContext.functionName,
                    language: this.currentCodeContext.language
                },
                style: this.currentCodeContext.mode,
                language: this.currentLanguage,
                customInstructions: refinementPrompt
            });

            this.currentStructuredExplanation = refinedResponse;

            // Regenerate voice if needed
            if (this.shouldShowAudio()) {
                await this.generateVoiceExplanation(refinedResponse.explanation, this.currentCodeContext);
            }

            // Update display with new explanation
            this.currentPanel.webview.html = this.getStructuredExplanationHTML(
                refinedResponse,
                this.currentExplanation
            );

        } catch (error) {
            console.error('Failed to refine explanation:', error);
            // Restore previous explanation on error
            if (this.currentPanel && this.currentStructuredExplanation) {
                this.currentPanel.webview.html = this.getStructuredExplanationHTML(
                    this.currentStructuredExplanation,
                    this.currentExplanation
                );
            }
            vscode.window.showErrorMessage('Failed to regenerate explanation. Please try again.');
        }
    }

    /**
     * Submit feedback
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
                    feature_id: this.currentExplanation?.audio_url || 'text_only',
                    feature_type: 'enhanced_explanation',
                    timestamp: new Date().toISOString()
                }
            });

            if (this.currentPanel) {
                this.currentPanel.webview.postMessage({
                    command: 'feedbackSubmitted',
                    message: 'Thank you for your feedback!'
                });
            }
        } catch (error) {
            console.error('Failed to submit feedback:', error);
        }
    }

    /**
     * Handle audio error
     */
    private handleAudioError(error: string) {
        console.error('Audio playback error:', error);
        vscode.window.showWarningMessage(
            'Audio playback failed. You can still read the text explanation.',
            'OK'
        );
    }

    /**
     * PHASE 7 FIX: Generate structured explanation HTML with improved rendering
     */
    private getStructuredExplanationHTML(
        claudeResponse: ClaudeExplanationResponse,
        voiceResponse: VoiceExplanationResponse | null
    ): string {
        const formatted = claudeResponse.formatted_explanation;
        const hasAudio = voiceResponse && voiceResponse.audio_url && voiceResponse.audio_url.length > 0;

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>AI Code Explanation</title>
            ${this.getEnhancedStyles()}
        </head>
        <body>
            <div class="header">
                🎓 Voice Explanation
            </div>

            ${this.getLanguageSelector()}
            ${this.getStyleSelector()}
            ${this.getFormatSelector()}
            ${this.getContextSection()}

            ${this.shouldShowText() ? this.getStructuredExplanationSection(formatted, claudeResponse.explanation) : ''}
            
            ${hasAudio && !this.shouldShowText() && this.shouldShowAudio() ? this.getAudioPlayer(voiceResponse!) : ''}
            ${hasAudio && this.shouldShowText() && this.shouldShowAudio() ? this.getAudioPlayer(voiceResponse!) : ''}
            
            ${this.getChatSection()}
            ${this.getFeedbackSection()}

            ${this.getEnhancedScript(!!hasAudio, voiceResponse?.audio_url || '')}
        </body>
        </html>`;
    }

    /**
     * PHASE 7: Render structured explanation sections
     */
    private getStructuredExplanationSection(formatted: any, fullExplanation: string): string {
        return `
        <div class="explanation-container">
            ${formatted.problem ? `
            <div class="section problem-section">
                <h2>📋 Problem Description</h2>
                <div class="section-content">${this.formatMarkdown(formatted.problem)}</div>
            </div>
            ` : ''}

            ${formatted.why_issue ? `
            <div class="section why-section">
                <h2>❓ Why This Matters</h2>
                <div class="section-content">${this.formatMarkdown(formatted.why_issue)}</div>
            </div>
            ` : ''}

            ${formatted.solution ? `
            <div class="section solution-section">
                <h2>✅ Solution</h2>
                <div class="section-content">${this.formatMarkdown(formatted.solution)}</div>
            </div>
            ` : ''}

            ${formatted.code_examples && formatted.code_examples.length > 0 ? `
            <div class="section examples-section">
                <h2>💡 Code Examples</h2>
                <div class="section-content">
                    ${formatted.code_examples.map((example: string, index: number) => `
                        <div class="example-item">
                            <h4>Example ${index + 1}</h4>
                            ${this.formatMarkdown(example)}
                        </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}

            ${formatted.best_practices && formatted.best_practices.length > 0 ? `
            <div class="section practices-section">
                <h2>🎯 Best Practices</h2>
                <div class="section-content">
                    <ul>
                        ${formatted.best_practices.map((practice: string) => `
                            <li>${this.formatMarkdown(practice)}</li>
                        `).join('')}
                    </ul>
                </div>
            </div>
            ` : ''}

            ${!formatted.problem && !formatted.solution ? `
            <div class="section full-explanation">
                <h2>📖 Explanation</h2>
                <div class="section-content">${this.formatMarkdown(fullExplanation)}</div>
            </div>
            ` : ''}
        </div>
        `;
    }

    /**
     * Format markdown to HTML with proper code blocks and structure
     */
    private formatMarkdown(text: string): string {
        if (!text) return '';

        let html = text;

        // First, extract and protect code blocks from other transformations
        const codeBlocks: string[] = [];
        html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
            const index = codeBlocks.length;
            const langClass = lang ? ` class="language-${lang}"` : '';
            const langLabel = lang ? `<span class="code-lang-label">${lang}</span>` : '';
            codeBlocks.push(
                `<div class="code-block-wrapper">${langLabel}<pre><code${langClass}>${this.escapeHtml(code.trim())}</code></pre></div>`
            );
            return `%%CODEBLOCK_${index}%%`;
        });

        // Inline code
        html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

        // Bold
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

        // Italic
        html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

        // Headers
        html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

        // Numbered lists - wrap consecutive numbered items in <ol>
        html = html.replace(/((?:^\d+\.\s+.+$\n?)+)/gm, (match) => {
            const items = match.trim().split(/\n/).map(line => {
                const content = line.replace(/^\d+\.\s+/, '');
                return `<li>${content}</li>`;
            }).join('\n');
            return `<ol class="explanation-list">${items}</ol>`;
        });

        // Bullet lists - wrap consecutive bullet items in <ul>
        html = html.replace(/((?:^[-•*]\s+.+$\n?)+)/gm, (match) => {
            const items = match.trim().split(/\n/).map(line => {
                const content = line.replace(/^[-•*]\s+/, '');
                return `<li>${content}</li>`;
            }).join('\n');
            return `<ul class="explanation-list">${items}</ul>`;
        });

        // Paragraphs - split by double newlines
        const parts = html.split(/\n{2,}/);
        html = parts.map(part => {
            const trimmed = part.trim();
            if (!trimmed) return '';
            // Don't wrap elements that are already block-level
            if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') ||
                trimmed.startsWith('<ol') || trimmed.startsWith('<div') ||
                trimmed.startsWith('<pre') || trimmed.startsWith('%%CODEBLOCK')) {
                return trimmed;
            }
            return `<p>${trimmed}</p>`;
        }).join('\n');

        // Single newlines within paragraphs become <br>
        html = html.replace(/([^>\n])\n([^<\n])/g, '$1<br>$2');

        // Restore code blocks
        codeBlocks.forEach((block, index) => {
            html = html.replace(`%%CODEBLOCK_${index}%%`, block);
        });

        return html;
    }

    /**
     * Escape HTML
     */
    private escapeHtml(text: string): string {
        const map: { [key: string]: string } = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // ... (Continue with remaining helper methods in next part)

    /**
     * PHASE 7: Enhanced styles for structured explanation
     */
    private getEnhancedStyles(): string {
        return `<style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                padding: 20px;
                background: #1e1e1e;
                color: #d4d4d4;
                line-height: 1.8;
                font-size: 15px;
            }
            .header {
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 30px;
                color: #4ec9b0;
                display: flex;
                align-items: center;
                gap: 10px;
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
                cursor: pointer;
            }
            .language-selector label {
                margin-right: 15px;
                color: #d4d4d4;
            }
            .explanation-container {
                margin: 20px 0;
            }
            .section {
                margin: 25px 0;
                padding: 25px;
                background: #252526;
                border-radius: 8px;
                border-left: 4px solid #4ec9b0;
            }
            .problem-section {
                border-left-color: #569cd6;
            }
            .why-section {
                border-left-color: #dcdcaa;
            }
            .solution-section {
                border-left-color: #4ec9b0;
            }
            .examples-section {
                border-left-color: #ce9178;
            }
            .practices-section {
                border-left-color: #c586c0;
            }
            .section h2 {
                font-size: 1.5em;
                font-weight: 600;
                color: #4ec9b0;
                margin: 0 0 20px 0;
                padding-bottom: 10px;
                border-bottom: 2px solid #3c3c3c;
            }
            .section-content {
                line-height: 1.8;
                color: #e0e0e0;
            }
            .section-content h3 {
                font-size: 1.2em;
                color: #5fd4b8;
                margin: 20px 0 10px 0;
            }
            .section-content p {
                margin: 12px 0;
            }
            .section-content ul, .section-content ol {
                margin: 15px 0;
                padding-left: 30px;
            }
            .section-content li {
                margin-bottom: 10px;
                line-height: 1.8;
            }
            .section-content pre {
                background: #1a1a1a;
                padding: 15px;
                border-radius: 4px;
                overflow-x: auto;
                border-left: 3px solid #4ec9b0;
                margin: 20px 0;
            }
            .section-content code {
                font-family: 'Courier New', Consolas, Monaco, monospace;
                font-size: 14px;
            }
            .inline-code {
                background: #3c3c3c;
                padding: 2px 6px;
                border-radius: 3px;
                color: #ce9178;
                font-family: 'Courier New', Consolas, Monaco, monospace;
                font-size: 14px;
            }
            .code-block-wrapper {
                position: relative;
                margin: 16px 0;
            }
            .code-lang-label {
                position: absolute;
                top: 0;
                right: 0;
                background: #4ec9b0;
                color: #1e1e1e;
                padding: 2px 10px;
                border-radius: 0 4px 0 4px;
                font-size: 11px;
                font-weight: 600;
                text-transform: uppercase;
            }
            .section-content pre {
                background: #1a1a1a;
                padding: 18px;
                border-radius: 6px;
                overflow-x: auto;
                border-left: 3px solid #4ec9b0;
                margin: 0;
            }
            .section-content pre code {
                background: transparent;
                padding: 0;
                color: #d4d4d4;
                line-height: 1.6;
                font-size: 13px;
            }
            .section-content strong {
                font-weight: 600;
                color: #e0e0e0;
            }
            .explanation-list {
                margin: 12px 0;
                padding-left: 28px;
            }
            .explanation-list li {
                margin-bottom: 8px;
                line-height: 1.7;
                color: #e0e0e0;
            }
            .explanation-list li::marker {
                color: #4ec9b0;
            }
            .example-item {
                margin: 20px 0;
                padding: 15px;
                background: #2d2d30;
                border-radius: 4px;
            }
            .example-item h4 {
                color: #ce9178;
                margin: 0 0 10px 0;
            }
            .audio-player {
                margin: 20px 0;
                padding: 20px;
                background: #2d2d30;
                border-radius: 8px;
                border-left: 4px solid #4ec9b0;
            }
            .audio-player h3 {
                color: #4ec9b0;
                margin: 0 0 15px 0;
            }
            .control-btn {
                padding: 10px 20px;
                background: #0e639c;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                margin-right: 10px;
                font-size: 14px;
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
                cursor: pointer;
            }
            .progress-fill {
                height: 100%;
                background: #4ec9b0;
                width: 0%;
                border-radius: 4px;
                transition: width 0.1s;
            }
            .time-display {
                color: #858585;
                font-size: 13px;
                margin-top: 5px;
            }
            .chat-section {
                margin: 20px 0;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
                border-left: 4px solid #dcdcaa;
            }
            .chat-section h3 {
                color: #dcdcaa;
                margin: 0 0 10px 0;
            }
            .chat-hint {
                color: #858585;
                font-size: 13px;
                margin: 0 0 10px 0;
            }
            .chat-examples {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-bottom: 12px;
            }
            .example-btn {
                padding: 6px 14px;
                background: #3c3c3c;
                color: #d4d4d4;
                border: 1px solid #555;
                border-radius: 20px;
                cursor: pointer;
                font-size: 12px;
                transition: all 0.2s;
            }
            .example-btn:hover {
                background: #4ec9b0;
                color: #1e1e1e;
                border-color: #4ec9b0;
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
                min-height: 80px;
                line-height: 1.6;
            }
            .chat-section textarea:focus {
                outline: none;
                border-color: #4ec9b0;
            }
            .chat-btn {
                padding: 10px 20px;
                background: #dcdcaa;
                color: #1e1e1e;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                margin-top: 10px;
                font-weight: 600;
            }
            .chat-btn:hover {
                background: #e8e8b8;
            }
            .feedback-section {
                margin-top: 30px;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
            }
            .feedback-section h3 {
                color: #4ec9b0;
                margin: 0 0 15px 0;
            }
            .feedback-btn {
                padding: 8px 16px;
                margin-right: 10px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }
            .thumbs-up {
                background: #4ec9b0;
                color: white;
            }
            .thumbs-up:hover {
                background: #5fd4b8;
            }
            .thumbs-down {
                background: #f48771;
                color: white;
            }
            .thumbs-down:hover {
                background: #ff9580;
            }
            .loading-indicator {
                padding: 20px;
                background: #2d2d30;
                border-radius: 8px;
                color: #4ec9b0;
                text-align: center;
                font-size: 16px;
            }
            .loading-spinner {
                display: inline-block;
                width: 20px;
                height: 20px;
                border: 3px solid #3c3c3c;
                border-top-color: #4ec9b0;
                border-radius: 50%;
                animation: spin 1s linear infinite;
                margin-right: 10px;
            }
            @keyframes spin {
                to { transform: rotate(360deg); }
            }
            @keyframes pulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.5; }
            }
            .speed-btn {
                padding: 4px 12px;
                background: #3c3c3c;
                color: #d4d4d4;
                border: 1px solid #555;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
            }
            .speed-btn:hover {
                background: #4ec9b0;
                color: #1e1e1e;
            }
            .speed-active {
                background: #4ec9b0;
                color: #1e1e1e;
                border-color: #4ec9b0;
                font-weight: 600;
            }
            .error-message {
                padding: 20px;
                background: #f48771;
                color: white;
                border-radius: 8px;
                margin: 15px 0;
            }
            .context-section {
                margin: 20px 0;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
                border-left: 4px solid #569cd6;
            }
            .context-section h3 {
                color: #569cd6;
                margin: 0 0 15px 0;
            }
            .context-item {
                margin: 8px 0;
                color: #d4d4d4;
            }
            .context-item strong {
                color: #e0e0e0;
            }
        </style>`;
    }

    /**
     * Get loading HTML
     */
    private getLoadingHTML(message: string): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Loading...</title>
            ${this.getEnhancedStyles()}
        </head>
        <body>
            <div class="header">🎓 Voice Explanation</div>
            <div class="loading-indicator">
                <div class="loading-spinner"></div>
                ${message}
            </div>
        </body>
        </html>`;
    }

    /**
     * Get error HTML
     */
    private getErrorHTML(title: string, message: string): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Error</title>
            ${this.getEnhancedStyles()}
        </head>
        <body>
            <div class="header">🎓 Voice Explanation</div>
            <div class="error-message">
                <h3>${title}</h3>
                <p>${message}</p>
            </div>
        </body>
        </html>`;
    }

    /**
     * Get language selector HTML
     */
    private getLanguageSelector(): string {
        return `<div class="language-selector">
            <label>Language:</label>
            <select id="languageSelect" onchange="changeLanguage()">
                <option value="english" ${this.currentLanguage === 'english' ? 'selected' : ''}>English</option>
                <option value="hindi" ${this.currentLanguage === 'hindi' ? 'selected' : ''}>Hindi (हिंदी)</option>
                <option value="tamil" ${this.currentLanguage === 'tamil' ? 'selected' : ''}>Tamil (தமிழ்)</option>
                <option value="telugu" ${this.currentLanguage === 'telugu' ? 'selected' : ''}>Telugu (తెలుగు)</option>
            </select>
        </div>`;
    }

    /**
     * Get style selector HTML
     */
    private getStyleSelector(): string {
        return `<div class="language-selector">
            <label>Explanation Style:</label>
            <select id="styleSelect" onchange="changeStyle()">
                <option value="teacher" ${this.currentStyle === 'teacher' ? 'selected' : ''}>👨‍🏫 Teacher Mode (Educational)</option>
                <option value="expert" ${this.currentStyle === 'expert' ? 'selected' : ''}>🎓 Expert Mode (Technical)</option>
                <option value="simple" ${this.currentStyle === 'simple' ? 'selected' : ''}>🌟 Simple Language (ELI5)</option>
            </select>
        </div>`;
    }

    /**
     * Get format selector HTML
     */
    private getFormatSelector(): string {
        return `<div class="language-selector">
            <label>Format:</label>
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

    /**
     * Get context section HTML
     */
    private getContextSection(): string {
        if (!this.currentCodeContext) {
            return '';
        }

        const ctx = this.currentCodeContext;
        
        return `<div class="context-section">
            <h3>📂 Code Context</h3>
            ${ctx.filePath ? `<div class="context-item"><strong>File:</strong> <code>${this.escapeHtml(ctx.filePath)}</code></div>` : ''}
            ${ctx.functionName ? `<div class="context-item"><strong>Function:</strong> <code>${this.escapeHtml(ctx.functionName)}</code></div>` : ''}
            ${ctx.lineNumbers ? `<div class="context-item"><strong>Lines:</strong> ${ctx.lineNumbers.start}-${ctx.lineNumbers.end}</div>` : ''}
            ${ctx.language ? `<div class="context-item"><strong>Language:</strong> ${ctx.language}</div>` : ''}
        </div>`;
    }

    /**
     * Get audio player HTML
     */
    private getAudioPlayer(voiceResponse: VoiceExplanationResponse): string {
        return `<div class="audio-player">
            <h3>🎧 Audio Explanation</h3>
            <audio id="audioElement" src="${voiceResponse.audio_url}"></audio>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <button class="control-btn" id="playBtn" onclick="playAudio()">▶️ Play</button>
                <button class="control-btn" onclick="pauseAudio()">⏸️ Pause</button>
                <button class="control-btn" onclick="stopAudio()">⏹️ Stop</button>
                <span id="playingIndicator" style="display:none; color:#4ec9b0; font-weight:600; animation: pulse 1.5s infinite;">🔊 Playing...</span>
            </div>
            <div style="margin-top: 12px; display: flex; align-items: center; gap: 10px;">
                <label style="color: #858585; font-size: 13px;">Speed:</label>
                <button class="speed-btn" onclick="setSpeed(0.75)" id="speed-slow">Slow</button>
                <button class="speed-btn speed-active" onclick="setSpeed(1.0)" id="speed-normal">Normal</button>
                <button class="speed-btn" onclick="setSpeed(1.5)" id="speed-fast">Fast</button>
            </div>
            <div class="progress-bar" onclick="seekAudio(event)">
                <div class="progress-fill" id="progressFill"></div>
            </div>
            <div class="time-display">
                <span id="currentTime">0:00</span> / <span id="duration">${this.formatDuration(voiceResponse.duration)}</span>
            </div>
        </div>`;
    }

    /**
     * Get custom instruction input section - replaces follow-up questions
     * Users type how they want the explanation (e.g., "explain like I'm 4 years old")
     * or ask any question and the explanation regenerates
     */
    private getChatSection(): string {
        return `<div class="chat-section">
            <h3>✏️ Tell Me How You Want It Explained</h3>
            <p class="chat-hint">Type how you want the explanation or ask any question. Examples:</p>
            <div class="chat-examples">
                <button class="example-btn" onclick="setInstruction('explain as if I am a 4 year old')">🧒 Like I'm 4 years old</button>
                <button class="example-btn" onclick="setInstruction('explain with a real world analogy')">🌍 Real world analogy</button>
                <button class="example-btn" onclick="setInstruction('just show me the key points in bullet points')">📋 Key points only</button>
                <button class="example-btn" onclick="setInstruction('explain the code line by line')">📝 Line by line</button>
            </div>
            <textarea id="chatInput" placeholder="Type your instruction... e.g. 'explain like I'm a beginner' or 'what does this variable do?'"></textarea>
            <button class="chat-btn" onclick="refineExplanation()">🔄 Regenerate Explanation</button>
        </div>`;
    }

    /**
     * Get feedback section HTML
     */
    private getFeedbackSection(): string {
        return `<div class="feedback-section">
            <h3>📝 Was this explanation helpful?</h3>
            <button class="feedback-btn thumbs-up" onclick="submitFeedback('thumbs_up')">👍 Yes</button>
            <button class="feedback-btn thumbs-down" onclick="submitFeedback('thumbs_down')">👎 No</button>
        </div>`;
    }

    /**
     * Get enhanced JavaScript for webview
     */
    private getEnhancedScript(hasAudio: boolean, audioUrl: string): string {
        return `<script>
            const vscode = acquireVsCodeApi();
            ${hasAudio ? `
            const audio = document.getElementById('audioElement');
            const progressFill = document.getElementById('progressFill');
            const currentTimeDisplay = document.getElementById('currentTime');
            const playingIndicator = document.getElementById('playingIndicator');

            function playAudio() {
                audio.play();
            }

            function pauseAudio() {
                audio.pause();
            }

            function stopAudio() {
                audio.pause();
                audio.currentTime = 0;
            }

            function setSpeed(rate) {
                audio.playbackRate = rate;
                document.querySelectorAll('.speed-btn').forEach(btn => btn.classList.remove('speed-active'));
                if (rate === 0.75) document.getElementById('speed-slow').classList.add('speed-active');
                else if (rate === 1.0) document.getElementById('speed-normal').classList.add('speed-active');
                else if (rate === 1.5) document.getElementById('speed-fast').classList.add('speed-active');
            }

            audio.addEventListener('play', () => {
                if (playingIndicator) playingIndicator.style.display = 'inline';
            });

            audio.addEventListener('pause', () => {
                if (playingIndicator) playingIndicator.style.display = 'none';
            });

            audio.addEventListener('ended', () => {
                if (playingIndicator) playingIndicator.style.display = 'none';
            });

            function seekAudio(event) {
                const progressBar = event.currentTarget;
                const clickX = event.offsetX;
                const width = progressBar.offsetWidth;
                const percentage = clickX / width;
                audio.currentTime = audio.duration * percentage;
            }

            function formatTime(seconds) {
                const mins = Math.floor(seconds / 60);
                const secs = Math.floor(seconds % 60);
                return mins + ':' + (secs < 10 ? '0' : '') + secs;
            }

            audio.addEventListener('timeupdate', () => {
                const percentage = (audio.currentTime / audio.duration) * 100;
                progressFill.style.width = percentage + '%';
                currentTimeDisplay.textContent = formatTime(audio.currentTime);
            });

            audio.addEventListener('error', (e) => {
                vscode.postMessage({
                    command: 'audioError',
                    error: 'Failed to load audio'
                });
            });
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

            function refineExplanation() {
                const input = document.getElementById('chatInput');
                const query = input.value.trim();
                if (query) {
                    vscode.postMessage({
                        command: 'refineExplanation',
                        query: query
                    });
                    input.value = '';
                }
            }

            function setInstruction(text) {
                const input = document.getElementById('chatInput');
                input.value = text;
                input.focus();
            }

            function submitFeedback(rating) {
                vscode.postMessage({
                    command: 'submitFeedback',
                    rating: rating
                });
            }

            // Handle messages from extension
            window.addEventListener('message', event => {
                const message = event.data;
                switch (message.command) {
                    case 'feedbackSubmitted':
                        alert(message.message);
                        break;
                    case 'explanationRefined':
                        console.log(message.message);
                        break;
                    case 'styleChanged':
                        console.log(message.message);
                        break;
                }
            });
        </script>`;
    }

    /**
     * Format duration in seconds to MM:SS
     */
    private formatDuration(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    /**
     * Helper methods
     */
    private shouldShowText(): boolean {
        return this.currentFormat === 'both' || this.currentFormat === 'text-only';
    }

    private shouldShowAudio(): boolean {
        return this.currentFormat === 'both' || this.currentFormat === 'voice-only';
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

    /**
     * Dispose resources
     */
    dispose() {
        if (this.currentPanel) {
            this.currentPanel.dispose();
        }
    }
}
