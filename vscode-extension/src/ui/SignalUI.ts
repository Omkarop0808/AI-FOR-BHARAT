import * as vscode from 'vscode';
import { ProgressiveSignal } from '../services/GuardianAPI';
import { AudioPlayerEnhanced } from './AudioPlayerEnhanced';
import { GuardianAPI } from '../services/GuardianAPI';

/**
 * SignalUI - Progressive signal notification component
 * Requirements: 7.1, 7.2, 7.7, 7.8, 21.1, 21.2, 21.11, 21.12
 */
export class SignalUI {
    private context: vscode.ExtensionContext;
    private audioPlayer: AudioPlayerEnhanced;
    private guardianAPI: GuardianAPI;
    private currentSignal: ProgressiveSignal | null = null;
    private snoozedSignals: Map<string, NodeJS.Timeout> = new Map();

    constructor(context: vscode.ExtensionContext, audioPlayer: AudioPlayerEnhanced, guardianAPI: GuardianAPI) {
        this.context = context;
        this.audioPlayer = audioPlayer;
        this.guardianAPI = guardianAPI;
    }

    /**
     * Show a progressive signal to the user
     * Requirements: 7.1, 7.2, 7.8
     */
    async showSignal(signal: ProgressiveSignal) {
        this.currentSignal = signal;

        // Get severity icon
        const icon = this.getSeverityIcon(signal.severity);

        // Show notification with actions (non-intrusive)
        const action = await vscode.window.showInformationMessage(
            `${icon} ${signal.message}`,
            'Click for Help',
            'Dismiss',
            'Remind Later'
        );

        // Track user response for analytics
        this.trackUserResponse(signal, action || 'ignored');

        if (action === 'Click for Help') {
            await this.handleClickForHelp(signal);
        } else if (action === 'Dismiss') {
            await this.handleDismiss(signal);
        } else if (action === 'Remind Later') {
            await this.handleRemindLater(signal);
        }
    }

    /**
     * Show stuck detection signal with AI help option
     * Requirements: 2.21, 2.22, 2.23
     */
    async showStuckDetectionSignal(signal: ProgressiveSignal, stuckPattern: { type: string; details: any }) {
        this.currentSignal = signal;

        // Get severity icon
        const icon = this.getSeverityIcon(signal.severity);

        // Show notification with stuck-specific actions
        const action = await vscode.window.showWarningMessage(
            `${icon} ${signal.message}`,
            'Get AI Help',
            'I\'m Fine',
            'Remind Later'
        );

        // Track user response for analytics
        this.trackUserResponse(signal, action || 'ignored');

        if (action === 'Get AI Help') {
            await this.handleGetAIHelp(signal, stuckPattern);
        } else if (action === 'I\'m Fine') {
            await this.handleDismiss(signal);
        } else if (action === 'Remind Later') {
            await this.handleRemindLater(signal);
        }
    }

    /**
     * Handle "Get AI Help" action for stuck detection
     * Shows contextual behavior analysis + targeted help based on what user was doing
     * Requirements: 2.22, 2.23, 2.24, 2.25
     */
    private async handleGetAIHelp(signal: ProgressiveSignal, stuckPattern: { type: string; details: any }) {
        try {
            // Get the active editor and selected code
            const editor = vscode.window.activeTextEditor;

            if (!editor) {
                vscode.window.showErrorMessage('No active editor found. Please open a file to get help.');
                return;
            }

            // Get selected code or current function
            const selection = editor.selection;
            const selectedCode = editor.document.getText(selection);

            // Get surrounding code (50 lines above/below for better context)
            const contextStart = Math.max(0, selection.start.line - 50);
            const contextEnd = Math.min(editor.document.lineCount - 1, selection.end.line + 50);
            const surroundingCode = editor.document.getText(
                new vscode.Range(contextStart, 0, contextEnd, editor.document.lineAt(contextEnd).text.length)
            );

            // Get user preferences for explanation style
            const config = vscode.workspace.getConfiguration('codepartner');
            const explanationStyle = config.get<'teacher' | 'expert' | 'simple'>('explanationStyle', 'teacher');

            // Construct behavior-aware question based on stuck pattern
            let behaviorContext = '';
            switch (stuckPattern.type) {
                case 'repetitive_edits':
                    behaviorContext = `BEHAVIOR ANALYSIS: The developer has been editing the same area of code ${stuckPattern.details.repetitiveEdits} times over ${stuckPattern.details.duration}. This suggests they might be:
- Trying to fix a syntax error they can't find
- Unsure about the correct approach
- Struggling with a specific function/variable

Analyze the code below and:
1. Identify what they're likely trying to do
2. Point out any syntax errors or logical issues
3. Show the corrected version
4. Explain WHY their approach might not be working`;
                    break;
                case 'minimal_progress':
                    behaviorContext = `BEHAVIOR ANALYSIS: The developer has been staring at this code for ${stuckPattern.details.duration} with very few edits (${stuckPattern.details.activityCount} actions). They seem confused or stuck understanding the code.

Analyze the code below and:
1. Explain what this code does in simple terms
2. Break down complex parts step by step
3. Suggest where to start making changes
4. Provide a clear action plan to move forward`;
                    break;
                case 'debugging_loop':
                    behaviorContext = `BEHAVIOR ANALYSIS: The developer has run the debugger ${stuckPattern.details.cycles} times trying to find a bug. They're in a debugging loop.

Analyze the code below and:
1. Look for common bugs (off-by-one errors, null references, wrong types, async issues)
2. Suggest specific debugging strategies for this code
3. Point out the most likely source of the bug
4. Show how to add targeted debug logging`;
                    break;
                case 'context_switching':
                    behaviorContext = `BEHAVIOR ANALYSIS: The developer has switched between ${stuckPattern.details.fileChanges} files in ${stuckPattern.details.duration}. They seem overwhelmed by the codebase.

Analyze the code below and:
1. Explain how this code connects to the broader application
2. Identify the key files/functions this code depends on
3. Suggest a focused approach - what to work on first
4. Provide a simplified mental model of the code flow`;
                    break;
                default:
                    behaviorContext = `The developer appears to be stuck on this code. Analyze it and provide targeted help.`;
                    break;
            }

            // Call enhanced audio player with behavior-aware context
            await this.audioPlayer.showExplanationWithContext({
                question: behaviorContext,
                userAnswer: selectedCode,
                correctAnswer: signal.suggestion,
                codeBlock: selectedCode || surroundingCode,
                editor: editor,
                mode: explanationStyle,
                signal: signal
            });

            // Record that user accepted help
            this.trackUserResponse(signal, 'ai_help_accepted');

        } catch (error) {
            console.error('Failed to get AI help:', error);
            vscode.window.showErrorMessage('Failed to get AI help. Please try again.');
        }
    }

    /**
     * Get severity icon
     */
    private getSeverityIcon(severity: string): string {
        switch (severity.toLowerCase()) {
            case 'critical':
                return '🔴';
            case 'high':
                return '🟠';
            case 'medium':
                return '🟡';
            case 'low':
                return '🔵';
            default:
                return '🔄';
        }
    }

    /**
     * Handle "Click for Help" action
     * Requirements: 7.2
     */
    private async handleClickForHelp(signal: ProgressiveSignal) {
        const panel = vscode.window.createWebviewPanel(
            'signalHelp',
            'CodePartner - Signal Details',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = this.getHelpHTML(signal);

        // Handle messages from webview
        panel.webview.onDidReceiveMessage(
            async message => {
                switch (message.command) {
                    case 'getVoiceExplanation':
                        await this.playVoiceExplanation(signal);
                        break;
                    case 'dismiss':
                        panel.dispose();
                        break;
                    case 'submitFeedback':
                        await this.submitFeedback(signal, message.rating, message.detailedFeedback);
                        // Show thank you message
                        panel.webview.postMessage({ command: 'feedbackReceived' });
                        break;
                }
            },
            undefined,
            this.context.subscriptions
        );
    }

    /**
     * Handle "Dismiss" action
     * Requirements: 7.2
     */
    private async handleDismiss(signal: ProgressiveSignal) {
        // Signal is dismissed, no further action needed
        this.currentSignal = null;
    }

    /**
     * Handle "Remind Later" action (snooze for 10 minutes)
     * Requirements: 7.2
     */
    private async handleRemindLater(signal: ProgressiveSignal) {
        const signalId = signal.signal_id;
        
        // Clear existing snooze timer if any
        if (this.snoozedSignals.has(signalId)) {
            clearTimeout(this.snoozedSignals.get(signalId)!);
        }

        // Set new snooze timer (10 minutes)
        const timer = setTimeout(() => {
            this.showSignal(signal);
            this.snoozedSignals.delete(signalId);
        }, 10 * 60 * 1000);

        this.snoozedSignals.set(signalId, timer);
        
        vscode.window.showInformationMessage('Signal snoozed for 10 minutes');
    }

    /**
     * Track user response for analytics
     * Requirements: 7.2
     */
    private trackUserResponse(signal: ProgressiveSignal, action: string) {
        // Log the response for analytics
        console.log(`Signal ${signal.signal_id} - User action: ${action}`);
        
        // Store in context for future analysis
        const responses = this.context.globalState.get<any[]>('signalResponses', []);
        responses.push({
            signal_id: signal.signal_id,
            action: action,
            timestamp: new Date().toISOString()
        });
        this.context.globalState.update('signalResponses', responses);
    }

    /**
     * Play voice explanation
     */
    private async playVoiceExplanation(signal: ProgressiveSignal) {
        const editor = vscode.window.activeTextEditor;
        
        if (!editor) {
            vscode.window.showWarningMessage('No active editor found.');
            return;
        }

        // Get surrounding code for context
        const selection = editor.selection;
        const contextStart = Math.max(0, selection.start.line - 50);
        const contextEnd = Math.min(editor.document.lineCount - 1, selection.end.line + 50);
        const surroundingCode = editor.document.getText(
            new vscode.Range(contextStart, 0, contextEnd, editor.document.lineAt(contextEnd).text.length)
        );

        // Use the AudioPlayerEnhanced to show explanation with full context
        await this.audioPlayer.showExplanationWithContext({
            question: signal.message,
            userAnswer: '',
            correctAnswer: signal.suggestion,
            codeBlock: surroundingCode,
            editor: editor,
            mode: 'teacher',
            signal: signal
        });
    }

    /**
     * Submit feedback for signal
     * Requirements: 21.1, 21.2, 21.11, 21.12
     */
    private async submitFeedback(signal: ProgressiveSignal, rating: 'thumbs_up' | 'thumbs_down', detailedFeedback?: string) {
        try {
            await this.guardianAPI.submitFeedback({
                user_id: this.getUserId(),
                session_id: this.getSessionId(),
                feedback_type: 'signal',
                rating: rating === 'thumbs_up' ? 'positive' : 'negative',
                quick_feedback: rating,
                detailed_feedback: detailedFeedback,
                context: {
                    feature_id: signal.signal_id,
                    feature_type: signal.type,
                    timestamp: new Date().toISOString()
                }
            });

            console.log('Feedback submitted successfully');
        } catch (error) {
            console.error('Failed to submit feedback:', error);
            vscode.window.showErrorMessage('Failed to submit feedback. Please try again.');
        }
    }

    /**
     * Get user ID from context
     */
    private getUserId(): string {
        return this.context.globalState.get<string>('userId', 'anonymous');
    }

    /**
     * Get session ID from context
     */
    private getSessionId(): string {
        return this.context.globalState.get<string>('currentSessionId', 'no-session');
    }

    /**
     * Generate HTML for help panel
     * Requirements: 7.7 (consistent design with VS Code theme colors)
     */
    private getHelpHTML(signal: ProgressiveSignal): string {
        const severityColor = this.getSeverityColor(signal.severity);
        const icon = this.getSeverityIcon(signal.severity);

        // Generate actionable fixes based on signal type
        const actionableFixes = this.getActionableFixes(signal);

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Signal Details</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    padding: 20px;
                    background: var(--vscode-editor-background);
                    color: var(--vscode-editor-foreground);
                    line-height: 1.6;
                }
                .header {
                    font-size: 24px;
                    font-weight: bold;
                    margin-bottom: 20px;
                    color: var(--vscode-textLink-foreground);
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .alert-icon {
                    font-size: 48px;
                    margin-bottom: 20px;
                }
                .severity-badge {
                    display: inline-block;
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: bold;
                    background: ${severityColor};
                    color: white;
                    text-transform: uppercase;
                }
                .message {
                    font-size: 18px;
                    margin: 20px 0;
                    padding: 15px;
                    background: var(--vscode-editor-inactiveSelectionBackground);
                    border-left: 4px solid ${severityColor};
                    border-radius: 4px;
                    animation: slideIn 0.3s ease-out;
                }
                .suggestion {
                    margin: 20px 0;
                    padding: 15px;
                    background: var(--vscode-textBlockQuote-background);
                    border-radius: 4px;
                    animation: slideIn 0.4s ease-out;
                }
                .suggestion-title {
                    font-weight: bold;
                    color: var(--vscode-textLink-foreground);
                    margin-bottom: 10px;
                }
                .fixes-section {
                    margin: 20px 0;
                    padding: 20px;
                    background: var(--vscode-textBlockQuote-background);
                    border-radius: 4px;
                    border-left: 4px solid var(--vscode-textLink-foreground);
                    animation: slideIn 0.45s ease-out;
                }
                .fixes-section h3 {
                    margin-top: 0;
                    color: var(--vscode-textLink-foreground);
                    font-size: 18px;
                }
                .fixes-section ol {
                    margin: 15px 0;
                    padding-left: 25px;
                }
                .fixes-section li {
                    margin-bottom: 12px;
                    line-height: 1.6;
                }
                .fixes-section li strong {
                    color: var(--vscode-textLink-foreground);
                }
                .fixes-section code {
                    background: var(--vscode-editor-background);
                    padding: 2px 6px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                    font-size: 0.9em;
                }
                .actions {
                    margin-top: 30px;
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                    animation: slideIn 0.5s ease-out;
                }
                button {
                    padding: 10px 20px;
                    font-size: 14px;
                    border: 1px solid var(--vscode-button-border);
                    border-radius: 4px;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s ease;
                }
                .primary-btn {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                }
                .primary-btn:hover {
                    background: var(--vscode-button-hoverBackground);
                }
                .secondary-btn {
                    background: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                }
                .secondary-btn:hover {
                    background: var(--vscode-button-secondaryHoverBackground);
                }
                .feedback-section {
                    margin-top: 40px;
                    padding: 20px;
                    background: var(--vscode-editor-inactiveSelectionBackground);
                    border-radius: 4px;
                    animation: slideIn 0.6s ease-out;
                }
                .feedback-section h3 {
                    margin-top: 0;
                    color: var(--vscode-textLink-foreground);
                }
                .feedback-buttons {
                    display: flex;
                    gap: 10px;
                    margin: 15px 0;
                }
                .feedback-btn {
                    padding: 8px 16px;
                    font-size: 16px;
                    border: 1px solid var(--vscode-button-border);
                    border-radius: 4px;
                    cursor: pointer;
                    background: var(--vscode-button-secondaryBackground);
                    color: var(--vscode-button-secondaryForeground);
                    transition: all 0.2s ease;
                }
                .feedback-btn:hover {
                    background: var(--vscode-button-secondaryHoverBackground);
                    transform: scale(1.05);
                }
                .feedback-message {
                    margin-top: 10px;
                    color: var(--vscode-textLink-foreground);
                    font-weight: bold;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                }
                .feedback-message.show {
                    opacity: 1;
                }
                @keyframes slideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
            </style>
        </head>
        <body>
            <div class="alert-icon">${icon}</div>
            <div class="header">
                <span>Signal Details</span>
                <span class="severity-badge">${signal.severity}</span>
            </div>
            
            <div class="message">
                ${this.escapeHtml(signal.message)}
            </div>

            <div class="suggestion">
                <div class="suggestion-title">💡 Suggested Action</div>
                <div>${this.escapeHtml(signal.suggestion)}</div>
            </div>

            <div class="fixes-section">
                <h3>🔧 Actionable Fixes</h3>
                ${actionableFixes}
            </div>

            <div class="actions">
                <button class="primary-btn" onclick="getVoiceExplanation()">
                    🔊 Hear Voice Explanation
                </button>
                <button class="secondary-btn" onclick="dismiss()">
                    Dismiss
                </button>
            </div>

            <div class="feedback-section">
                <h3>💬 Was this signal helpful?</h3>
                <div class="feedback-buttons">
                    <button class="feedback-btn" onclick="submitFeedback('thumbs_up')">
                        👍 Yes, helpful
                    </button>
                    <button class="feedback-btn" onclick="submitFeedback('thumbs_down')">
                        👎 Not helpful
                    </button>
                </div>
                <div id="feedbackMessage" class="feedback-message"></div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();

                function getVoiceExplanation() {
                    vscode.postMessage({
                        command: 'getVoiceExplanation'
                    });
                }

                function dismiss() {
                    vscode.postMessage({
                        command: 'dismiss'
                    });
                }

                function submitFeedback(rating) {
                    vscode.postMessage({
                        command: 'submitFeedback',
                        rating: rating
                    });
                }

                // Listen for feedback confirmation
                window.addEventListener('message', event => {
                    const message = event.data;
                    if (message.command === 'feedbackReceived') {
                        const feedbackMsg = document.getElementById('feedbackMessage');
                        feedbackMsg.textContent = '✓ Thank you for your feedback!';
                        feedbackMsg.classList.add('show');
                        
                        // Disable feedback buttons
                        document.querySelectorAll('.feedback-btn').forEach(btn => {
                            btn.disabled = true;
                            btn.style.opacity = '0.5';
                            btn.style.cursor = 'not-allowed';
                        });
                    }
                });
            </script>
        </body>
        </html>`;
    }

    /**
     * Get severity color for styling
     * Requirements: 7.7
     */
    private getSeverityColor(severity: string): string {
        switch (severity.toLowerCase()) {
            case 'critical':
                return '#f14c4c'; // Red
            case 'high':
                return '#ff8c00'; // Orange
            case 'medium':
                return '#cca700'; // Yellow
            case 'low':
                return '#4ec9b0'; // Blue
            default:
                return '#858585'; // Gray
        }
    }

    /**
     * Escape HTML to prevent XSS
     */
    private escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Generate actionable fixes based on signal type and message
     */
    private getActionableFixes(signal: ProgressiveSignal): string {
        // Extract pattern type from signal message or use default fixes
        let fixes: string[] = [];

        if (signal.message.toLowerCase().includes('stuck') || signal.message.toLowerCase().includes('same file')) {
            fixes = [
                '<strong>Break down the problem:</strong> Identify the smallest part that\'s not working and focus on that first.',
                '<strong>Add debug logging:</strong> Use <code>console.log()</code> or your language\'s equivalent to see what values variables have.',
                '<strong>Check documentation:</strong> Review the API docs or library documentation for the functions you\'re using.',
                '<strong>Search for similar issues:</strong> Look on Stack Overflow or GitHub issues for similar problems.',
                '<strong>Take a break:</strong> Step away for 5-10 minutes. Fresh eyes often spot issues immediately.'
            ];
        } else if (signal.message.toLowerCase().includes('repetitive') || signal.message.toLowerCase().includes('same changes')) {
            fixes = [
                '<strong>Identify the pattern:</strong> What are you changing repeatedly? There might be a better approach.',
                '<strong>Use version control:</strong> Commit your current state, then try a different approach without fear.',
                '<strong>Refactor first:</strong> Clean up the code structure before adding new features.',
                '<strong>Write a test:</strong> Create a test case that fails, then fix the code to make it pass.',
                '<strong>Ask for help:</strong> Explain the problem to a colleague or use the voice explanation feature.'
            ];
        } else if (signal.message.toLowerCase().includes('debugging') || signal.message.toLowerCase().includes('error')) {
            fixes = [
                '<strong>Read the error message:</strong> Error messages often tell you exactly what\'s wrong and where.',
                '<strong>Use a debugger:</strong> Set breakpoints and step through the code line by line.',
                '<strong>Check recent changes:</strong> What did you change right before the error appeared?',
                '<strong>Isolate the problem:</strong> Comment out code sections to find which part causes the error.',
                '<strong>Verify assumptions:</strong> Check that variables contain what you think they contain.'
            ];
        } else if (signal.message.toLowerCase().includes('idle') || signal.message.toLowerCase().includes('inactive')) {
            fixes = [
                '<strong>Set a clear goal:</strong> Define what you want to accomplish in the next 30 minutes.',
                '<strong>Start with something small:</strong> Pick the easiest task to build momentum.',
                '<strong>Review your plan:</strong> Make sure you understand what needs to be done.',
                '<strong>Eliminate distractions:</strong> Close unnecessary tabs and applications.',
                '<strong>Use the Pomodoro technique:</strong> Work for 25 minutes, then take a 5-minute break.'
            ];
        } else {
            // Default fixes for general time-waste patterns
            fixes = [
                '<strong>Review your approach:</strong> Is there a simpler way to solve this problem?',
                '<strong>Check for typos:</strong> Simple typos can cause hours of debugging.',
                '<strong>Verify your environment:</strong> Make sure dependencies are installed and up to date.',
                '<strong>Use AI assistance:</strong> Click "Hear Voice Explanation" for detailed guidance.',
                '<strong>Document your progress:</strong> Write down what you\'ve tried and what didn\'t work.'
            ];
        }

        // Format fixes as ordered list
        const fixesHTML = fixes.map((fix, index) => `<li>${fix}</li>`).join('\n');
        return `<ol>${fixesHTML}</ol>`;
    }


    /**
     * Dispose of resources
     */
    dispose() {
        // Clear all snooze timers
        this.snoozedSignals.forEach(timer => clearTimeout(timer));
        this.snoozedSignals.clear();
    }
}
