import * as vscode from 'vscode';
import { GuardianAPI } from '../services/GuardianAPI';

interface HelpSession {
    id: string;
    timestamp: Date;
    context: {
        filename: string;
        language: string;
        functionName: string;
        codeSnippet: string;
        errors: string[];
    };
    analysis: {
        whatYouWereDoing: string;
        approachCorrect: boolean;
        approachFeedback: string;
        nextStep: string;
        codeSuggestion: string;
        alternativeApproach: string;
    } | null;
    feedback?: 'up' | 'down';
}

export class GetHelpPanel {
    private panel: vscode.WebviewPanel | undefined;
    private sessions: HelpSession[] = [];
    private guardianAPI: GuardianAPI;
    private static instance: GetHelpPanel | undefined;

    constructor(private context: vscode.ExtensionContext, guardianAPI: GuardianAPI) {
        this.guardianAPI = guardianAPI;
    }

    static getInstance(context: vscode.ExtensionContext, guardianAPI: GuardianAPI): GetHelpPanel {
        if (!GetHelpPanel.instance) {
            GetHelpPanel.instance = new GetHelpPanel(context, guardianAPI);
        }
        return GetHelpPanel.instance;
    }

    async triggerGetHelp() {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor. Open a file first.');
            return;
        }

        // Capture real-time context
        const document = editor.document;
        const position = editor.selection.active;
        const filename = document.fileName.split(/[\\/]/).pop() || 'unknown';
        const language = document.languageId;

        // Get surrounding code (50 lines around cursor)
        const startLine = Math.max(0, position.line - 25);
        const endLine = Math.min(document.lineCount - 1, position.line + 25);
        const codeRange = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
        const codeSnippet = document.getText(codeRange);

        // Detect function name
        let functionName = 'unknown';
        try {
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider', document.uri
            );
            if (symbols) {
                const findContaining = (syms: vscode.DocumentSymbol[]): string => {
                    for (const sym of syms) {
                        if (sym.range.contains(position)) {
                            // Check children first for more specific matches
                            const child = findContaining(sym.children);
                            if (child !== 'unknown') return child;
                            // Then check this symbol
                            if (sym.kind === vscode.SymbolKind.Function || sym.kind === vscode.SymbolKind.Method) {
                                return sym.name;
                            }
                        }
                    }
                    return 'unknown';
                };
                functionName = findContaining(symbols);
            }
        } catch { /* fallback below */ }

        if (functionName === 'unknown') {
            // Regex fallback
            const textBefore = document.getText(new vscode.Range(Math.max(0, position.line - 20), 0, position.line, position.character));
            const funcMatch = textBefore.match(/(?:function|def|fn|func)\s+(\w+)|(\w+)\s*(?:=|:)\s*(?:async\s+)?(?:\([^)]*\)\s*=>|\([^)]*\)\s*\{)|(\w+)\s*\([^)]*\)\s*\{/);
            if (funcMatch) {
                functionName = funcMatch[1] || funcMatch[2] || funcMatch[3] || 'unknown';
            }
        }

        // Get diagnostics (errors/warnings)
        const diagnostics = vscode.languages.getDiagnostics(document.uri);
        const nearbyErrors = diagnostics
            .filter(d => Math.abs(d.range.start.line - position.line) < 10)
            .map(d => `[${d.severity === 0 ? 'Error' : 'Warning'}] Line ${d.range.start.line + 1}: ${d.message}`);

        const session: HelpSession = {
            id: Date.now().toString(),
            timestamp: new Date(),
            context: { filename, language, functionName, codeSnippet, errors: nearbyErrors },
            analysis: null,
        };

        // Show panel immediately with loading state
        this.showPanel(session);

        // Call AI for analysis
        try {
            const customPrompt = `The developer is working in ${language} on ${filename}.
They are inside the function/block: ${functionName}
Here is their current code context:
\`\`\`${language}
${codeSnippet}
\`\`\`
${nearbyErrors.length > 0 ? `Visible errors/warnings:\n${nearbyErrors.join('\n')}` : 'No visible errors.'}

Analyze what they are trying to do, identify where they are stuck or what they need next, and provide a JSON response with exactly these fields:
{
  "whatYouWereDoing": "1-2 sentence description of what the developer is working on",
  "approachCorrect": true or false,
  "approachFeedback": "feedback on their current approach",
  "nextStep": "specific next step they should take",
  "codeSuggestion": "corrected or completed code snippet if needed (just the code, no markdown fences)",
  "alternativeApproach": "one alternative approach if relevant, or empty string"
}
Return ONLY the JSON, no other text.`;

            const config = vscode.workspace.getConfiguration('codepartner');
            const explanationLanguage = config.get<'english' | 'hindi' | 'tamil' | 'telugu'>('explanationLanguage', 'english');

            const response = await this.guardianAPI.getClaudeExplanation({
                code: codeSnippet,
                context: {
                    filePath: filename,
                    functionName: functionName,
                    language: language,
                },
                style: 'expert',
                language: explanationLanguage,
                customInstructions: customPrompt,
            });

            // Parse AI response
            let analysis;
            try {
                const responseText = response.explanation || '';
                const jsonMatch = responseText.match(/\{[\s\S]*\}/);
                analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
            } catch {
                analysis = {
                    whatYouWereDoing: (response.explanation || '').substring(0, 200),
                    approachCorrect: true,
                    approachFeedback: 'Could not parse structured response.',
                    nextStep: response.explanation || 'No response available.',
                    codeSuggestion: '',
                    alternativeApproach: '',
                };
            }

            session.analysis = analysis;
            this.sessions.unshift(session);
            if (this.sessions.length > 5) this.sessions.pop();
            this.updatePanel(session);

            // Sync to dashboard if token configured
            this.syncToDashboard('get_help', {
                filename,
                language,
                functionName,
                question: `Get Help in ${functionName}`,
                aiResponse: analysis?.whatYouWereDoing || '',
            });

        } catch (error: any) {
            session.analysis = {
                whatYouWereDoing: 'Unable to analyze - AI service unavailable',
                approachCorrect: true,
                approachFeedback: 'AI service is currently unavailable. Please try again.',
                nextStep: 'Check your API connection in settings.',
                codeSuggestion: '',
                alternativeApproach: '',
            };
            this.updatePanel(session);
        }
    }

    private syncToDashboard(type: string, data: any) {
        const config = vscode.workspace.getConfiguration('codepartner');
        const userToken = config.get<string>('userToken', '');
        if (!userToken) return;

        // Fire and forget - sync to dashboard
        const apiEndpoint = config.get<string>('apiEndpoint', '');
        const axios = require('axios');
        axios.post(`${apiEndpoint}/api/activity`, {
            userToken,
            type,
            data,
            timestamp: new Date().toISOString(),
        }).catch(() => { /* silent fail for sync */ });
    }

    private showPanel(session: HelpSession) {
        if (!this.panel) {
            this.panel = vscode.window.createWebviewPanel(
                'codepartnerGetHelp',
                'CodePartner: Get Help',
                vscode.ViewColumn.Two,
                { enableScripts: true, retainContextWhenHidden: true }
            );
            this.panel.onDidDispose(() => { this.panel = undefined; });
            this.panel.webview.onDidReceiveMessage(msg => this.handleMessage(msg));
        }
        this.panel.reveal(vscode.ViewColumn.Two);
        this.panel.webview.html = this.getLoadingHtml(session);
    }

    private updatePanel(session: HelpSession) {
        if (this.panel) {
            this.panel.webview.html = this.getResultHtml(session);
        }
    }

    private handleMessage(msg: any) {
        switch (msg.command) {
            case 'insertCode': {
                const editor = vscode.window.activeTextEditor;
                if (editor && msg.code) {
                    editor.edit(editBuilder => {
                        editBuilder.insert(editor.selection.active, msg.code);
                    });
                }
                break;
            }
            case 'thumbsUp':
            case 'thumbsDown': {
                const s = this.sessions.find(s => s.id === msg.sessionId);
                if (s) s.feedback = msg.command === 'thumbsUp' ? 'up' : 'down';
                break;
            }
            case 'followUp':
                // Handle follow-up question
                this.handleFollowUp(msg.question, msg.sessionId);
                break;
        }
    }

    private async handleFollowUp(question: string, sessionId: string) {
        const session = this.sessions.find(s => s.id === sessionId);
        if (!session) return;

        try {
            const customPrompt = `Previous context: The developer was working on ${session.context.filename} (${session.context.language}), specifically ${session.analysis?.whatYouWereDoing || 'unknown task'}.

Their follow-up question: ${question}

Provide a helpful, concise answer.`;

            const config = vscode.workspace.getConfiguration('codepartner');
            const explanationLanguage = config.get<'english' | 'hindi' | 'tamil' | 'telugu'>('explanationLanguage', 'english');

            const response = await this.guardianAPI.getClaudeExplanation({
                code: session.context.codeSnippet,
                context: {
                    filePath: session.context.filename,
                    functionName: session.context.functionName,
                    language: session.context.language,
                },
                style: 'expert',
                language: explanationLanguage,
                customInstructions: customPrompt,
            });

            // Update panel with follow-up answer
            if (this.panel) {
                this.panel.webview.postMessage({
                    command: 'followUpAnswer',
                    answer: response.explanation || 'No response available.',
                });
            }
        } catch {
            if (this.panel) {
                this.panel.webview.postMessage({
                    command: 'followUpAnswer',
                    answer: 'Unable to get answer. Please try again.',
                });
            }
        }
    }

    private getLoadingHtml(session: HelpSession): string {
        return `<!DOCTYPE html>
<html><head><style>
body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 16px; }
.header { border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 12px; margin-bottom: 16px; }
.context { background: var(--vscode-textBlockQuote-background); border-radius: 6px; padding: 12px; margin-bottom: 16px; }
.context-label { font-size: 11px; color: var(--vscode-descriptionForeground); text-transform: uppercase; letter-spacing: 0.5px; }
.context-value { font-size: 13px; margin-top: 4px; }
.loading { text-align: center; padding: 40px; }
.spinner { width: 32px; height: 32px; border: 3px solid var(--vscode-panel-border); border-top-color: var(--vscode-focusBorder); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
@keyframes spin { to { transform: rotate(360deg); } }
</style></head><body>
<div class="header">
  <h2 style="margin:0;">Get Help</h2>
  <p style="color:var(--vscode-descriptionForeground);font-size:12px;margin:4px 0 0;">Analyzing your code context...</p>
</div>
<div class="context">
  <div class="context-label">File</div>
  <div class="context-value">${this.escapeHtml(session.context.filename)} (${this.escapeHtml(session.context.language)})</div>
</div>
<div class="context">
  <div class="context-label">Function</div>
  <div class="context-value">${this.escapeHtml(session.context.functionName)}</div>
</div>
${session.context.errors.length > 0 ? `<div class="context">
  <div class="context-label">Errors/Warnings</div>
  <div class="context-value">${session.context.errors.map(e => `<div>${this.escapeHtml(e)}</div>`).join('')}</div>
</div>` : ''}
<div class="loading">
  <div class="spinner"></div>
  <p>AI is analyzing your code...</p>
</div>
</body></html>`;
    }

    private getResultHtml(session: HelpSession): string {
        const a = session.analysis;
        if (!a) return this.getLoadingHtml(session);

        const prevSessions = this.sessions.slice(1).map((s) => `
            <div style="padding:8px;background:var(--vscode-textBlockQuote-background);border-radius:4px;margin-bottom:4px;font-size:12px;">
                <span style="color:var(--vscode-descriptionForeground);">${this.escapeHtml(s.timestamp.toLocaleTimeString())}</span> -
                ${this.escapeHtml(s.context.filename)} (${this.escapeHtml(s.context.functionName)})
            </div>
        `).join('');

        return `<!DOCTYPE html>
<html><head><style>
body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 16px; }
.section { margin-bottom: 20px; }
.section-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: var(--vscode-descriptionForeground); margin-bottom: 8px; }
.section-content { background: var(--vscode-textBlockQuote-background); border-radius: 6px; padding: 12px; line-height: 1.5; }
.approach-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600; }
.approach-correct { background: #2ea04333; color: #3fb950; }
.approach-needs-work { background: #d2992233; color: #d29922; }
pre { background: var(--vscode-textCodeBlock-background); padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 13px; }
.btn { padding: 6px 12px; border: 1px solid var(--vscode-button-border, transparent); border-radius: 4px; cursor: pointer; font-size: 12px; }
.btn-primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
.btn-primary:hover { background: var(--vscode-button-hoverBackground); }
.btn-secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
.feedback-btn { background: none; border: 1px solid var(--vscode-panel-border); padding: 4px 10px; border-radius: 4px; cursor: pointer; font-size: 16px; }
.feedback-btn:hover { background: var(--vscode-list-hoverBackground); }
.feedback-btn.active { border-color: var(--vscode-focusBorder); }
.follow-up { display: flex; gap: 8px; margin-top: 12px; }
.follow-up input { flex: 1; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; padding: 6px 10px; font-size: 13px; }
#followUpAnswer { margin-top: 8px; white-space: pre-wrap; }
.prev-sessions { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--vscode-panel-border); }
</style></head><body>
<div class="section">
  <div class="section-title">What you were doing</div>
  <div class="section-content">${this.escapeHtml(a.whatYouWereDoing)}</div>
</div>

<div class="section">
  <div class="section-title">Is your approach correct?</div>
  <div class="section-content">
    <span class="approach-badge ${a.approachCorrect ? 'approach-correct' : 'approach-needs-work'}">
      ${a.approachCorrect ? 'Yes - Good approach' : 'Needs adjustment'}
    </span>
    <p style="margin-top:8px;">${this.escapeHtml(a.approachFeedback)}</p>
  </div>
</div>

<div class="section">
  <div class="section-title">Suggested next step</div>
  <div class="section-content">${this.escapeHtml(a.nextStep)}</div>
</div>

${a.codeSuggestion ? `<div class="section">
  <div class="section-title">Code suggestion</div>
  <pre><code>${this.escapeHtml(a.codeSuggestion)}</code></pre>
  <button class="btn btn-primary" style="margin-top:8px;" onclick="insertCode()">Insert at cursor</button>
</div>` : ''}

${a.alternativeApproach ? `<div class="section">
  <div class="section-title">Alternative approach</div>
  <div class="section-content">${this.escapeHtml(a.alternativeApproach)}</div>
</div>` : ''}

<div class="section">
  <div class="section-title">Was this helpful?</div>
  <div>
    <button class="feedback-btn" onclick="feedback('up')" id="thumbUp">&#128077;</button>
    <button class="feedback-btn" onclick="feedback('down')" id="thumbDown">&#128078;</button>
  </div>
</div>

<div class="section">
  <div class="section-title">Ask a follow-up</div>
  <div class="follow-up">
    <input type="text" id="followUpInput" placeholder="Ask a follow-up question..." onkeypress="if(event.key==='Enter')askFollowUp()" />
    <button class="btn btn-primary" onclick="askFollowUp()">Ask</button>
  </div>
  <div id="followUpAnswer"></div>
</div>

${this.sessions.length > 1 ? `<div class="prev-sessions">
  <div class="section-title">Previous sessions</div>
  ${prevSessions}
</div>` : ''}

<script>
  const vscode = acquireVsCodeApi();
  function insertCode() {
    vscode.postMessage({ command: 'insertCode', code: ${JSON.stringify(a.codeSuggestion || '')} });
  }
  function feedback(type) {
    vscode.postMessage({ command: type === 'up' ? 'thumbsUp' : 'thumbsDown', sessionId: '${session.id}' });
    document.getElementById('thumbUp').classList.toggle('active', type === 'up');
    document.getElementById('thumbDown').classList.toggle('active', type === 'down');
  }
  function askFollowUp() {
    const input = document.getElementById('followUpInput');
    const q = input.value.trim();
    if (!q) return;
    vscode.postMessage({ command: 'followUp', question: q, sessionId: '${session.id}' });
    document.getElementById('followUpAnswer').innerHTML = '<p style="color:var(--vscode-descriptionForeground);">Thinking...</p>';
    input.value = '';
  }
  window.addEventListener('message', event => {
    const msg = event.data;
    if (msg.command === 'followUpAnswer') {
      document.getElementById('followUpAnswer').innerHTML = '<div class="section-content" style="margin-top:8px;">' + msg.answer + '</div>';
    }
  });
</script>
</body></html>`;
    }

    private escapeHtml(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}
