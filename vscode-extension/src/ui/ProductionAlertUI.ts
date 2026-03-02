import * as vscode from 'vscode';
import { ProductionRisk, ProductionRiskResponse, GuardianAPI } from '../services/GuardianAPI';

export class ProductionAlertUI {
    private context: vscode.ExtensionContext;
    private diagnosticCollection: vscode.DiagnosticCollection;
    private guardianAPI: GuardianAPI;

    constructor(context: vscode.ExtensionContext, guardianAPI: GuardianAPI) {
        this.context = context;
        this.guardianAPI = guardianAPI;
        this.diagnosticCollection = vscode.languages.createDiagnosticCollection('codepartner');
        context.subscriptions.push(this.diagnosticCollection);
    }

    /**
     * Show production risks to the user with readiness score
     */
    async showRisks(response: ProductionRiskResponse) {
        const risks = response.risks;
        
        if (risks.length === 0) {
            return;
        }

        // Count by severity
        const critical = risks.filter(r => r.severity === 'critical').length;
        const high = risks.filter(r => r.severity === 'high').length;
        const medium = risks.filter(r => r.severity === 'medium').length;

        // Show summary notification
        const message = this.getRiskSummaryMessage(critical, high, medium, response.production_readiness_score);
        const action = await vscode.window.showWarningMessage(
            message,
            'View Details',
            'Dismiss'
        );

        if (action === 'View Details') {
            this.showDetailedRisks(risks, response);
        }

        // Also add diagnostics to the editor
        this.addDiagnostics(risks);
    }

    /**
     * Get risk summary message with production readiness score
     */
    private getRiskSummaryMessage(critical: number, high: number, medium: number, score: number): string {
        const parts: string[] = [];

        if (critical > 0) {
            parts.push(`${critical} CRITICAL`);
        }
        if (high > 0) {
            parts.push(`${high} HIGH`);
        }
        if (medium > 0) {
            parts.push(`${medium} MEDIUM`);
        }

        const scoreIndicator = score < 70 ? '⚠️' : score > 90 ? '✅' : '📊';
        return `${scoreIndicator} Production Readiness: ${score}/100 | Risks: ${parts.join(', ')}`;
    }

    /**
     * Show detailed risks in a webview with production readiness score
     */
    private showDetailedRisks(risks: ProductionRisk[], response: ProductionRiskResponse) {
        const panel = vscode.window.createWebviewPanel(
            'productionRisks',
            'Production Risk Analysis',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true
            }
        );

        panel.webview.html = this.getRisksHTML(risks, response);

        // Handle messages from webview
        panel.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'viewFix':
                        this.showFixDetails(risks[message.index]);
                        break;
                    case 'ignoreRisk':
                        this.ignoreRisk(risks[message.index]);
                        break;
                    case 'learnMore':
                        this.showLearningResources(risks[message.index]);
                        break;
                    case 'submitFeedback':
                        this.handleFeedback(message);
                        break;
                }
            },
            undefined,
            this.context.subscriptions
        );
    }

    /**
     * Add diagnostics to the editor
     */
    private addDiagnostics(risks: ProductionRisk[]) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }

        const diagnostics: vscode.Diagnostic[] = risks.map(risk => {
            const line = (risk.line || 1) - 1; // Convert to 0-based
            const range = new vscode.Range(line, 0, line, 1000);
            
            const severity = this.getSeverityLevel(risk.severity);
            const diagnostic = new vscode.Diagnostic(
                range,
                `${risk.type}: ${risk.description}`,
                severity
            );

            diagnostic.source = 'CodePartner';
            diagnostic.code = risk.type;

            return diagnostic;
        });

        this.diagnosticCollection.set(editor.document.uri, diagnostics);
    }

    /**
     * Get VS Code severity level
     */
    private getSeverityLevel(severity: string): vscode.DiagnosticSeverity {
        switch (severity) {
            case 'critical':
            case 'high':
                return vscode.DiagnosticSeverity.Error;
            case 'medium':
                return vscode.DiagnosticSeverity.Warning;
            default:
                return vscode.DiagnosticSeverity.Information;
        }
    }

    /**
     * Show fix details
     */
    private async showFixDetails(risk: ProductionRisk) {
        const panel = vscode.window.createWebviewPanel(
            'fixDetails',
            `Fix: ${risk.type}`,
            vscode.ViewColumn.Beside,
            { enableScripts: true }
        );

        panel.webview.html = this.getFixHTML(risk);

        // Handle messages from webview
        panel.webview.onDidReceiveMessage(
            message => {
                if (message.command === 'submitFeedback') {
                    this.handleFeedback(message);
                }
            },
            undefined,
            this.context.subscriptions
        );
    }

    /**
     * Ignore a risk
     */
    private ignoreRisk(risk: ProductionRisk) {
        vscode.window.showInformationMessage(`Risk ignored: ${risk.type}`);
        // TODO: Store ignored risks
    }

    /**
     * Show learning resources
     */
    private async showLearningResources(risk: ProductionRisk) {
            try {
                // Ask user to choose between YouTube and Google search
                const choice = await vscode.window.showQuickPick(
                    [
                        {
                            label: '$(play) YouTube Tutorials',
                            description: 'Watch video tutorials and guides',
                            value: 'youtube'
                        },
                        {
                            label: '$(book) Google Documentation',
                            description: 'Search for documentation and articles',
                            value: 'google'
                        }
                    ],
                    {
                        placeHolder: `Learn more about ${risk.category}`,
                        title: 'Choose Learning Resource'
                    }
                );

                if (!choice) {
                    return; // User cancelled
                }

                if (choice.value === 'youtube') {
                    // Construct YouTube search query: "{category} {type} tutorial fix best practices"
                    const searchQuery = `${risk.category} ${risk.type} tutorial fix best practices`;
                    const encodedQuery = encodeURIComponent(searchQuery);
                    const youtubeUrl = `https://www.youtube.com/results?search_query=${encodedQuery}`;

                    // Show confirmation message
                    vscode.window.showInformationMessage(
                        `Opening YouTube tutorials for ${risk.category}...`
                    );

                    // Open browser with YouTube search
                    await vscode.env.openExternal(vscode.Uri.parse(youtubeUrl));
                } else {
                    // Construct Google search query: "{category} {description} best practices documentation fix"
                    const searchQuery = `${risk.category} ${risk.description} best practices documentation fix`;
                    const encodedQuery = encodeURIComponent(searchQuery);
                    const googleUrl = `https://www.google.com/search?q=${encodedQuery}`;

                    // Show confirmation message
                    vscode.window.showInformationMessage(
                        `Opening Google documentation for ${risk.category}...`
                    );

                    // Open browser with Google search
                    await vscode.env.openExternal(vscode.Uri.parse(googleUrl));
                }

            } catch (error) {
                // Handle errors if browser fails to open
                vscode.window.showErrorMessage(
                    `Failed to open learning resources: ${error instanceof Error ? error.message : 'Unknown error'}`
                );
            }
        }

    /**
     * Generate HTML for risks panel with production readiness score
     */
    private getRisksHTML(risks: ProductionRisk[], response: ProductionRiskResponse): string {
        const score = response.production_readiness_score;
        const scoreColor = score < 70 ? '#f14c4c' : score > 90 ? '#4ec9b0' : '#ffd700';
        const scoreIcon = score < 70 ? '⚠️' : score > 90 ? '✅' : '📊';
        
        const risksHTML = risks.map((risk, index) => {
            const severityColor = this.getSeverityColor(risk.severity);
            const severityIcon = this.getSeverityIcon(risk.severity);

            return `
                <div class="risk-card" style="border-left-color: ${severityColor}">
                    <div class="risk-header">
                        <span class="severity-badge" style="background: ${severityColor}">
                            ${severityIcon} ${risk.severity.toUpperCase()}
                        </span>
                        <span class="risk-type">${risk.type}</span>
                    </div>
                    <div class="risk-description">${risk.description}</div>
                    ${risk.line ? `<div class="risk-line">Line: ${risk.line}</div>` : ''}
                    <div class="risk-actions">
                        <button class="action-btn primary" onclick="viewFix(${index})">
                            View Fix
                        </button>
                        <button class="action-btn secondary" onclick="learnMore(${index})">
                            Learn More
                        </button>
                        <button class="action-btn tertiary" onclick="ignoreRisk(${index})">
                            Ignore
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Production Risk Analysis</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                    padding: 20px;
                    background: #1e1e1e;
                    color: #d4d4d4;
                }
                .header {
                    font-size: 24px;
                    font-weight: bold;
                    margin-bottom: 20px;
                    color: #f48771;
                }
                .score-section {
                    margin: 20px 0;
                    padding: 25px;
                    background: #252526;
                    border-radius: 8px;
                    border-left: 4px solid ${scoreColor};
                }
                .score-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 20px;
                }
                .score-title {
                    font-size: 18px;
                    font-weight: bold;
                    color: #d4d4d4;
                }
                .score-value {
                    font-size: 48px;
                    font-weight: bold;
                    color: ${scoreColor};
                }
                .score-breakdown {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 15px;
                    margin-top: 15px;
                }
                .score-category {
                    padding: 15px;
                    background: #1e1e1e;
                    border-radius: 6px;
                    text-align: center;
                }
                .category-label {
                    font-size: 12px;
                    color: #858585;
                    text-transform: uppercase;
                    margin-bottom: 8px;
                }
                .category-score {
                    font-size: 24px;
                    font-weight: bold;
                    color: #4ec9b0;
                }
                .risk-card {
                    margin: 15px 0;
                    padding: 20px;
                    background: #252526;
                    border-left: 4px solid;
                    border-radius: 4px;
                }
                .risk-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 10px;
                }
                .severity-badge {
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: bold;
                    color: white;
                }
                .risk-type {
                    font-weight: 600;
                    color: #4ec9b0;
                }
                .risk-description {
                    margin: 10px 0;
                    line-height: 1.6;
                }
                .risk-line {
                    font-size: 12px;
                    color: #858585;
                    margin: 5px 0;
                }
                .risk-actions {
                    margin-top: 15px;
                    display: flex;
                    gap: 10px;
                }
                .action-btn {
                    padding: 8px 16px;
                    font-size: 13px;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-weight: 500;
                }
                .action-btn.primary {
                    background: #0e639c;
                    color: white;
                }
                .action-btn.primary:hover {
                    background: #1177bb;
                }
                .action-btn.secondary {
                    background: #3c3c3c;
                    color: #d4d4d4;
                }
                .action-btn.secondary:hover {
                    background: #505050;
                }
                .action-btn.tertiary {
                    background: transparent;
                    color: #858585;
                    border: 1px solid #3c3c3c;
                }
                .action-btn.tertiary:hover {
                    background: #2d2d30;
                }
                .feedback-section {
                    margin-top: 30px;
                    padding: 20px;
                    background: #252526;
                    border-radius: 8px;
                    text-align: center;
                }
                .feedback-title {
                    font-size: 16px;
                    margin-bottom: 15px;
                    color: #d4d4d4;
                }
                .feedback-buttons {
                    display: flex;
                    gap: 15px;
                    justify-content: center;
                }
                .feedback-btn {
                    padding: 10px 20px;
                    font-size: 14px;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s;
                }
                .feedback-btn.thumbs-up {
                    background: #4ec9b0;
                    color: white;
                }
                .feedback-btn.thumbs-up:hover {
                    background: #5dd9c0;
                }
                .feedback-btn.thumbs-down {
                    background: #f14c4c;
                    color: white;
                }
                .feedback-btn.thumbs-down:hover {
                    background: #ff5c5c;
                }
                .feedback-thank-you {
                    display: none;
                    margin-top: 15px;
                    color: #4ec9b0;
                    font-weight: 500;
                }
            </style>
        </head>
        <body>
            <div class="header">🚨 Production Risk Analysis</div>
            
            <div class="score-section">
                <div class="score-header">
                    <div class="score-title">${scoreIcon} Production Readiness Score</div>
                    <div class="score-value">${score}/100</div>
                </div>
                <div class="score-breakdown">
                    <div class="score-category">
                        <div class="category-label">Security</div>
                        <div class="category-score">${response.score_breakdown.security}</div>
                    </div>
                    <div class="score-category">
                        <div class="category-label">Performance</div>
                        <div class="category-score">${response.score_breakdown.performance}</div>
                    </div>
                    <div class="score-category">
                        <div class="category-label">Reliability</div>
                        <div class="category-score">${response.score_breakdown.reliability}</div>
                    </div>
                </div>
            </div>

            ${risksHTML}

            <div class="feedback-section">
                <div class="feedback-title">Was this risk analysis helpful?</div>
                <div class="feedback-buttons">
                    <button class="feedback-btn thumbs-up" onclick="sendFeedback('thumbs_up')">
                        👍 Yes, helpful
                    </button>
                    <button class="feedback-btn thumbs-down" onclick="sendFeedback('thumbs_down')">
                        👎 Not helpful
                    </button>
                </div>
                <div class="feedback-thank-you" id="thankYou">
                    ✨ Thank you for your feedback!
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();

                function viewFix(index) {
                    vscode.postMessage({
                        command: 'viewFix',
                        index: index
                    });
                }

                function learnMore(index) {
                    vscode.postMessage({
                        command: 'learnMore',
                        index: index
                    });
                }

                function ignoreRisk(index) {
                    vscode.postMessage({
                        command: 'ignoreRisk',
                        index: index
                    });
                }

                function sendFeedback(rating) {
                    vscode.postMessage({
                        command: 'submitFeedback',
                        feedbackType: 'risk_alert',
                        rating: rating
                    });

                    // Hide buttons and show thank you message
                    document.querySelector('.feedback-buttons').style.display = 'none';
                    document.getElementById('thankYou').style.display = 'block';
                }
            </script>
        </body>
        </html>`;
    }

    /**
     * Generate HTML for fix details
     */
    private getFixHTML(risk: ProductionRisk): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Fix Details</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                    padding: 20px;
                    background: #1e1e1e;
                    color: #d4d4d4;
                    line-height: 1.6;
                }
                .header {
                    font-size: 24px;
                    font-weight: bold;
                    margin-bottom: 20px;
                    color: #4ec9b0;
                }
                .section {
                    margin: 20px 0;
                    padding: 20px;
                    background: #252526;
                    border-radius: 8px;
                    border-left: 4px solid #4ec9b0;
                }
                .section-title {
                    font-weight: bold;
                    font-size: 18px;
                    color: #4ec9b0;
                    margin-bottom: 15px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .section-content {
                    white-space: pre-wrap;
                    line-height: 1.8;
                }
                .code-block {
                    background: #1e1e1e;
                    padding: 20px;
                    border-radius: 6px;
                    font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
                    font-size: 13px;
                    overflow-x: auto;
                    margin: 15px 0;
                    border: 1px solid #3c3c3c;
                    line-height: 1.6;
                    color: #d4d4d4;
                }
                .code-block pre {
                    margin: 0;
                    white-space: pre;
                    word-wrap: normal;
                }
                .danger-section {
                    border-left-color: #f14c4c;
                }
                .solution-section {
                    border-left-color: #4ec9b0;
                }
                .tips-section {
                    border-left-color: #ffd700;
                }
                .learn-more {
                    margin-top: 20px;
                    padding: 15px;
                    background: #2d2d30;
                    border-radius: 6px;
                    text-align: center;
                }
                .learn-more a {
                    color: #4ec9b0;
                    text-decoration: none;
                    font-weight: 500;
                }
                .learn-more a:hover {
                    text-decoration: underline;
                }
                .line-indicator {
                    display: inline-block;
                    background: #f14c4c;
                    color: white;
                    padding: 4px 12px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: bold;
                    margin-bottom: 15px;
                }
                .feedback-section {
                    margin-top: 30px;
                    padding: 20px;
                    background: #252526;
                    border-radius: 8px;
                    text-align: center;
                }
                .feedback-title {
                    font-size: 16px;
                    margin-bottom: 15px;
                    color: #d4d4d4;
                }
                .feedback-buttons {
                    display: flex;
                    gap: 15px;
                    justify-content: center;
                }
                .feedback-btn {
                    padding: 10px 20px;
                    font-size: 14px;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: 500;
                    transition: all 0.2s;
                }
                .feedback-btn.thumbs-up {
                    background: #4ec9b0;
                    color: white;
                }
                .feedback-btn.thumbs-up:hover {
                    background: #5dd9c0;
                }
                .feedback-btn.thumbs-down {
                    background: #f14c4c;
                    color: white;
                }
                .feedback-btn.thumbs-down:hover {
                    background: #ff5c5c;
                }
                .feedback-thank-you {
                    display: none;
                    margin-top: 15px;
                    color: #4ec9b0;
                    font-weight: 500;
                }
            </style>
        </head>
        <body>
            <div class="header">🔧 How to Fix: ${risk.type}</div>

            ${risk.line ? `<div class="line-indicator">📍 Line ${risk.line}</div>` : ''}

            <div class="section danger-section">
                <div class="section-title">⚠️ Problem</div>
                <div class="section-content">${risk.description}</div>
            </div>

            ${risk.why_dangerous ? `
                <div class="section danger-section">
                    <div class="section-title">🚨 Why This is Dangerous</div>
                    <div class="section-content">${risk.why_dangerous}</div>
                </div>
            ` : ''}

            <div class="section solution-section">
                <div class="section-title">✅ Solution</div>
                <div class="section-content">${risk.fixSuggestion}</div>
            </div>

            ${risk.codeExample ? `
                <div class="section solution-section">
                    <div class="section-title">💻 Code Example</div>
                    <div class="code-block"><pre>${this.escapeHTML(risk.codeExample)}</pre></div>
                </div>
            ` : ''}

            ${risk.bestPractice ? `
                <div class="section tips-section">
                    <div class="section-title">💡 Best Practices</div>
                    <div class="section-content">${risk.bestPractice}</div>
                </div>
            ` : ''}

            ${risk.learnMore ? `
                <div class="learn-more">
                    <a href="${risk.learnMore}" target="_blank">
                        📚 Learn More (Opens in browser)
                    </a>
                </div>
            ` : ''}

            <div class="feedback-section">
                <div class="feedback-title">Was this fix helpful?</div>
                <div class="feedback-buttons">
                    <button class="feedback-btn thumbs-up" onclick="sendFeedback('thumbs_up')">
                        👍 Yes, helpful
                    </button>
                    <button class="feedback-btn thumbs-down" onclick="sendFeedback('thumbs_down')">
                        👎 Not helpful
                    </button>
                </div>
                <div class="feedback-thank-you" id="thankYou">
                    ✨ Thank you for your feedback!
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();

                function sendFeedback(rating) {
                    vscode.postMessage({
                        command: 'submitFeedback',
                        feedbackType: 'risk_alert',
                        rating: rating,
                        riskId: '${risk.risk_id}'
                    });

                    // Hide buttons and show thank you message
                    document.querySelector('.feedback-buttons').style.display = 'none';
                    document.getElementById('thankYou').style.display = 'block';
                }
            </script>
        </body>
        </html>`;
    }

    /**
     * Get severity color
     * Critical: Red, High: Orange, Medium: Yellow, Low: Blue
     */
    private getSeverityColor(severity: string): string {
        switch (severity) {
            case 'critical':
                return '#f14c4c'; // Red
            case 'high':
                return '#ff8c00'; // Orange
            case 'medium':
                return '#ffd700'; // Yellow
            case 'low':
                return '#4a9eff'; // Blue
            default:
                return '#858585';
        }
    }

    /**
     * Get severity icon
     */
    private getSeverityIcon(severity: string): string {
        switch (severity) {
            case 'critical':
                return '🔴';
            case 'high':
                return '🟠';
            case 'medium':
                return '🟡';
            case 'low':
                return '🔵';
            default:
                return '⚪';
        }
    }

    /**
     * Escape HTML
     */
    private escapeHTML(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Handle feedback submission
     * Requirements: 21.1, 21.2, 21.12
     */
    private async handleFeedback(message: any) {
        try {
            await this.guardianAPI.submitFeedback({
                user_id: this.getUserId(),
                session_id: this.getSessionId(),
                feedback_type: 'risk_alert',
                rating: message.rating === 'thumbs_up' ? 'positive' : 'negative',
                quick_feedback: message.rating,
                detailed_feedback: message.detailedFeedback,
                context: {
                    feature_id: message.riskId || 'risk_alert',
                    feature_type: 'production_risk_alert',
                    timestamp: new Date().toISOString()
                }
            });

            // Show thank you message
            vscode.window.showInformationMessage('✨ Thank you for your feedback!');
        } catch (error) {
            console.error('Failed to submit feedback:', error);
            // Don't show error to user - feedback is optional
        }
    }

    /**
     * Get user ID from workspace state
     */
    private getUserId(): string {
        return this.context.workspaceState.get('userId') || 'anonymous';
    }

    /**
     * Get session ID from workspace state
     */
    private getSessionId(): string {
        return this.context.workspaceState.get('sessionId') || 'no-session';
    }

    /**
     * Clear all diagnostics
     */
    clear() {
        this.diagnosticCollection.clear();
    }
}
