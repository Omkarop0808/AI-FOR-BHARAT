import * as vscode from 'vscode';
import { FileMonitor } from './services/FileMonitor';
import { TimeTracker } from './services/TimeTracker';
import { GuardianAPI } from './services/GuardianAPI';
import { SignalUI } from './ui/SignalUI';
import { ProductionAlertUI } from './ui/ProductionAlertUI';
import { AudioPlayer } from './ui/AudioPlayer';
import { AudioPlayerEnhanced } from './ui/AudioPlayerEnhanced';
import { GetHelpPanel } from './ui/GetHelpPanel';
import { SessionManager } from './services/SessionManager';

let fileMonitor: FileMonitor;
let timeTracker: TimeTracker;
let guardianAPI: GuardianAPI;
let signalUI: SignalUI;
let productionAlertUI: ProductionAlertUI;
let audioPlayer: AudioPlayer;
let audioPlayerEnhanced: AudioPlayerEnhanced;
let getHelpPanel: GetHelpPanel;
let sessionManager: SessionManager;
let metricsStatusBarItem: vscode.StatusBarItem;
let metricsUpdateInterval: NodeJS.Timeout | null = null;

export function activate(context: vscode.ExtensionContext) {
    console.log('CodePartner Guardian is now active!');

    // Initialize services
    guardianAPI = new GuardianAPI(context);
    audioPlayer = new AudioPlayer(context, guardianAPI);
    audioPlayerEnhanced = new AudioPlayerEnhanced(context, guardianAPI);
    signalUI = new SignalUI(context, audioPlayerEnhanced, guardianAPI);
    productionAlertUI = new ProductionAlertUI(context, guardianAPI);
    timeTracker = new TimeTracker(context, guardianAPI, signalUI);
    fileMonitor = new FileMonitor(context, guardianAPI, productionAlertUI, timeTracker);
    
    // Initialize SessionManager - this will create the Start Session button
    sessionManager = new SessionManager(context, timeTracker, fileMonitor, guardianAPI);

    // Initialize GetHelpPanel
    getHelpPanel = GetHelpPanel.getInstance(context, guardianAPI);
    
    // Create separate status bar item for session metrics (duration display)
    metricsStatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 99);
    metricsStatusBarItem.command = 'codepartner.showMetrics';
    context.subscriptions.push(metricsStatusBarItem);

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.startSession', () => {
            sessionManager.startSession();
            startMetricsUpdate();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.endSession', () => {
            sessionManager.endSession();
            stopMetricsUpdate();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.pauseSession', () => {
            sessionManager.pauseSession();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.resumeSession', () => {
            sessionManager.resumeSession();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.showRetrospective', () => {
            showRetrospective();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.showLastRetrospective', () => {
            sessionManager.showLastRetrospective();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.checkProduction', () => {
            checkProductionRisks();
        })
    );
    
    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.showMetrics', () => {
            showMetricsPanel();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.testAudioPlayer', () => {
            testAudioPlayer();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.explainSelectedCode', () => {
            explainSelectedCode();
        })
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('codepartner.getHelp', () => {
            getHelpPanel.triggerGetHelp();
        })
    );

    // DO NOT auto-start session - user must click "Start Session" button
    // Show welcome message without auto-starting
    vscode.window.showInformationMessage(
        'CodePartner Guardian activated! Click "Start Session" in the status bar to begin.',
    );
}

function startMetricsUpdate() {
    // Start real-time metrics update
    updateMetricsStatusBar();
    metricsUpdateInterval = setInterval(() => {
        updateMetricsStatusBar();
    }, 1000); // Update every second
}

function stopMetricsUpdate() {
    // Stop metrics update
    if (metricsUpdateInterval) {
        clearInterval(metricsUpdateInterval);
        metricsUpdateInterval = null;
    }
    metricsStatusBarItem.hide();
}

function updateMetricsStatusBar() {
    if (!sessionManager.isActive()) {
        metricsStatusBarItem.hide();
        return;
    }
    
    const duration = timeTracker.getFormattedSessionDuration();
    const state = timeTracker.getCurrentState();
    
    // State icons
    const stateIcons: Record<string, string> = {
        'productive': '$(edit)',
        'debugging': '$(bug)',
        'stuck': '$(warning)',
        'idle': '$(clock)'
    };
    
    const icon = stateIcons[state] || '$(pulse)';
    metricsStatusBarItem.text = `${icon} ${duration}`;
    metricsStatusBarItem.tooltip = `Session Duration: ${duration}\nCurrent State: ${state}\nClick for detailed metrics`;
    metricsStatusBarItem.show();
}

async function testAudioPlayer() {
    const testExplanation = `Hey! Let me explain this code issue:

**Code with Bug:**

\`\`\`javascript
function calculateDiscount(price, discountPercent) {
    const discount = price * discountPercent;
    return price - discount;
}

// Usage
const finalPrice = calculateDiscount(1000, 20);
console.log(finalPrice); // Expected: 800, Actual: -19000
\`\`\`

**Problem:**

This function has a critical bug! When you pass \`discountPercent\` as \`20\` (meaning 20%), the function treats it as 2000% instead of 20%. This happens because the code doesn't convert the percentage to a decimal.

Think of it like this: If you're buying a ₹1000 item with a 20% discount, you expect to pay ₹800. But this function calculates: 1000 - (1000 × 20) = -19000. That's not just wrong—it's giving you a negative price!

**Why This Happens:**

The bug occurs because:
1. The function expects \`discountPercent\` as a decimal (0.20 for 20%)
2. But users naturally pass it as a whole number (20 for 20%)
3. No validation or conversion happens
4. The math becomes: 1000 - (1000 × 20) = -19000

**Solution:**

Add a simple conversion to handle percentage values correctly:

\`\`\`javascript
function calculateDiscount(price, discountPercent) {
    // Convert percentage to decimal (20 -> 0.20)
    const discountDecimal = discountPercent / 100;
    const discount = price * discountDecimal;
    return price - discount;
}

// Usage
const finalPrice = calculateDiscount(1000, 20);
console.log(finalPrice); // Correct: 800
\`\`\`

**Best Practices:**

1. **Validate Input:** Always check if inputs are in the expected range (0-100 for percentages)
2. **Clear Parameter Names:** Use \`discountPercent\` to indicate it's a percentage, not a decimal
3. **Add Comments:** Document what format parameters should be in
4. **Write Tests:** Create test cases for common values (0%, 50%, 100%)
5. **Handle Edge Cases:** What if discount is negative? Or greater than 100%?

**Real-World Impact:**

In production, this bug could:
- Cause incorrect billing (customers charged wrong amounts)
- Break e-commerce checkout flows
- Lead to financial losses for the business
- Damage customer trust and reputation

Always test your math functions with realistic values before deploying!`;

    await audioPlayer.showExplanation(testExplanation, 'test', 'intermediate');
}

function showMetricsPanel() {
    const metrics = timeTracker.getProductivityMetrics();
    
    if (!metrics) {
        vscode.window.showWarningMessage('No active session. Start a session to see metrics!');
        return;
    }
    
    const panel = vscode.window.createWebviewPanel(
        'metrics',
        'Session Metrics',
        vscode.ViewColumn.Two,
        { enableScripts: true }
    );
    
    panel.webview.html = generateMetricsHTML(metrics);
}

async function showRetrospective() {
    const sessionData = timeTracker.getSessionData();
    
    if (!sessionData) {
        vscode.window.showWarningMessage('No session data available. Start a session first!');
        return;
    }

    try {
        const retrospective = await guardianAPI.getRetrospective(sessionData);
        
        // Show retrospective in webview
        const panel = vscode.window.createWebviewPanel(
            'retrospective',
            'Session Retrospective',
            vscode.ViewColumn.One,
            { enableScripts: true }
        );

        panel.webview.html = generateRetrospectiveHTML(retrospective, sessionData);
    } catch (error) {
        vscode.window.showErrorMessage(`Failed to load retrospective: ${error}`);
        
        // Show local retrospective if API fails
        const panel = vscode.window.createWebviewPanel(
            'retrospective',
            'Session Retrospective',
            vscode.ViewColumn.One,
            { enableScripts: true }
        );
        
        // Generate local retrospective from session data
        const localRetrospective = generateLocalRetrospective(sessionData);
        panel.webview.html = generateRetrospectiveHTML(localRetrospective, sessionData);
    }
}

function generateLocalRetrospective(sessionData: any): any {
    const duration_ms = sessionData.duration || 0;
    const duration_hours = Math.floor(duration_ms / (1000 * 60 * 60));
    const duration_minutes = Math.floor((duration_ms / (1000 * 60)) % 60);
    const duration_str = `${duration_hours}h ${duration_minutes}m`;
    
    const productivity = 100 - Math.min(100, (sessionData.timeWasted / Math.max(1, duration_ms)) * 100);
    const productivity_str = `${Math.round(productivity)}%`;
    
    const achievements = [];
    if (sessionData.fileChanges > 10) {
        achievements.push(`🚀 High productivity: ${sessionData.fileChanges} files modified`);
    }
    if (productivity > 80) {
        achievements.push('⚡ Excellent focus: 80%+ productivity');
    }
    if (sessionData.timeWasted < duration_ms * 0.1) {
        achievements.push('🎯 Minimal time waste: Less than 10%');
    }
    
    if (achievements.length === 0) {
        achievements.push('✅ Session completed successfully');
    }
    
    const recommendations = [];
    if (productivity < 60) {
        recommendations.push('💡 Consider taking breaks to maintain focus');
    }
    if (sessionData.fileChanges < 5 && duration_hours > 1) {
        recommendations.push('🔍 Spending time on complex problems? Consider breaking them down');
    }
    if (sessionData.timeWasted > duration_ms * 0.3) {
        recommendations.push('⏰ High time waste detected. Review your workflow patterns');
    }
    
    if (recommendations.length === 0) {
        recommendations.push('🎉 Great session! Keep up the good work');
    }
    
    return {
        duration: duration_str,
        productivity: productivity_str,
        fileChanges: sessionData.fileChanges,
        timeWasted: `${Math.floor(sessionData.timeWasted / 1000 / 60)}m`,
        achievements,
        recommendations
    };
}

async function checkProductionRisks() {
    const editor = vscode.window.activeTextEditor;
    
    if (!editor) {
        vscode.window.showWarningMessage('No active editor');
        return;
    }

    const code = editor.document.getText();
    const language = editor.document.languageId;
    
    vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Checking production risks...",
        cancellable: false
    }, async () => {
        try {
            const response = await guardianAPI.checkProductionRisks(code, language);
            
            if (response.risks.length === 0) {
                vscode.window.showInformationMessage('✅ No production risks detected!');
            } else {
                productionAlertUI.showRisks(response);
            }
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to check risks: ${error}`);
        }
    });
}

function generateRetrospectiveHTML(data: any, sessionData?: any): string {
    return `<!DOCTYPE html>
    <html>
    <head>
        <style>
            body { 
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                padding: 20px;
                background: #1e1e1e;
                color: #d4d4d4;
            }
            .header { 
                font-size: 28px; 
                font-weight: bold;
                margin-bottom: 30px;
                color: #4ec9b0;
            }
            .section { 
                margin: 25px 0; 
                padding: 20px; 
                background: #252526; 
                border-radius: 8px;
                border-left: 4px solid #4ec9b0;
            }
            .section-title {
                font-size: 20px;
                font-weight: bold;
                margin-bottom: 20px;
                color: #4ec9b0;
            }
            .metrics-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin: 20px 0;
            }
            .metric { 
                text-align: center;
                padding: 20px;
                background: #2d2d30;
                border-radius: 8px;
            }
            .metric-value { 
                font-size: 36px; 
                font-weight: bold; 
                color: #4ec9b0;
                display: block;
                margin-bottom: 8px;
            }
            .metric-label { 
                font-size: 14px; 
                color: #858585;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .achievement { 
                padding: 15px; 
                margin: 10px 0; 
                background: #2d2d30; 
                border-left: 3px solid #4ec9b0;
                border-radius: 4px;
                font-size: 15px;
            }
            .recommendation { 
                padding: 15px; 
                margin: 10px 0; 
                background: #2d2d30; 
                border-left: 3px solid #ce9178;
                border-radius: 4px;
                font-size: 15px;
            }
            .empty-state {
                text-align: center;
                padding: 40px;
                color: #858585;
                font-style: italic;
            }
        </style>
    </head>
    <body>
        <div class="header">📊 Session Retrospective</div>
        
        <div class="section">
            <div class="section-title">Session Summary</div>
            <div class="metrics-grid">
                <div class="metric">
                    <span class="metric-value">${data.duration || '0h 0m'}</span>
                    <span class="metric-label">Total Time</span>
                </div>
                <div class="metric">
                    <span class="metric-value">${data.productivity || '0%'}</span>
                    <span class="metric-label">Productivity</span>
                </div>
                <div class="metric">
                    <span class="metric-value">${data.fileChanges || 0}</span>
                    <span class="metric-label">Files Changed</span>
                </div>
                <div class="metric">
                    <span class="metric-value">${data.timeWasted || '0m'}</span>
                    <span class="metric-label">Time Wasted</span>
                </div>
            </div>
        </div>

        <div class="section">
            <div class="section-title">🎯 Key Achievements</div>
            ${(data.achievements && data.achievements.length > 0) 
                ? data.achievements.map((a: string) => `<div class="achievement">${a}</div>`).join('')
                : '<div class="empty-state">No achievements recorded yet. Keep coding!</div>'
            }
        </div>

        <div class="section">
            <div class="section-title">💡 Recommendations</div>
            ${(data.recommendations && data.recommendations.length > 0)
                ? data.recommendations.map((r: string) => `<div class="recommendation">${r}</div>`).join('')
                : '<div class="empty-state">No recommendations at this time.</div>'
            }
        </div>

        ${sessionData && sessionData.patterns && sessionData.patterns.length > 0 ? `
            <div class="section">
                <div class="section-title">🔍 Detected Patterns</div>
                ${sessionData.patterns.map((p: any) => `
                    <div class="achievement">
                        <strong>${p.type}:</strong> ${p.description}
                        ${p.count ? ` (${p.count} times)` : ''}
                        ${p.duration ? ` (${Math.floor(p.duration / 1000 / 60)} minutes)` : ''}
                    </div>
                `).join('')}
            </div>
        ` : ''}
    </body>
    </html>`;
}

function generateMetricsHTML(metrics: any): string {
    const formatTime = (ms: number) => {
        const hours = Math.floor(ms / (1000 * 60 * 60));
        const minutes = Math.floor((ms / (1000 * 60)) % 60);
        const seconds = Math.floor((ms / 1000) % 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${seconds}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds}s`;
        } else {
            return `${seconds}s`;
        }
    };
    
    return `<!DOCTYPE html>
    <html>
    <head>
        <style>
            body { 
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
                padding: 20px;
                background: #1e1e1e;
                color: #d4d4d4;
            }
            .header { 
                font-size: 28px; 
                font-weight: bold;
                margin-bottom: 30px;
                color: #4ec9b0;
            }
            .metrics-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin: 20px 0;
            }
            .metric { 
                text-align: center;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
                border-left: 4px solid #4ec9b0;
            }
            .metric-value { 
                font-size: 36px; 
                font-weight: bold; 
                color: #4ec9b0;
                display: block;
                margin-bottom: 8px;
            }
            .metric-label { 
                font-size: 14px; 
                color: #858585;
                text-transform: uppercase;
                letter-spacing: 1px;
            }
            .state-indicator {
                display: inline-block;
                padding: 8px 16px;
                border-radius: 20px;
                font-weight: bold;
                margin: 10px 0;
            }
            .state-productive { background: #4ec9b0; color: #1e1e1e; }
            .state-debugging { background: #ce9178; color: #1e1e1e; }
            .state-stuck { background: #f48771; color: #1e1e1e; }
            .state-idle { background: #858585; color: #1e1e1e; }
            .progress-bar {
                width: 100%;
                height: 30px;
                background: #2d2d30;
                border-radius: 15px;
                overflow: hidden;
                margin: 10px 0;
                display: flex;
            }
            .progress-segment {
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                font-weight: bold;
                color: #1e1e1e;
            }
            .productive-bar { background: #4ec9b0; }
            .debugging-bar { background: #ce9178; }
            .stuck-bar { background: #f48771; }
            .idle-bar { background: #858585; }
            .section {
                margin: 25px 0;
                padding: 20px;
                background: #252526;
                border-radius: 8px;
            }
            .section-title {
                font-size: 20px;
                font-weight: bold;
                margin-bottom: 15px;
                color: #4ec9b0;
            }
        </style>
    </head>
    <body>
        <div class="header">📊 Real-Time Session Metrics</div>
        
        <div class="section">
            <div class="section-title">Current State</div>
            <div class="state-indicator state-${metrics.currentState}">
                ${metrics.currentState.toUpperCase()}
            </div>
        </div>
        
        <div class="metrics-grid">
            <div class="metric">
                <span class="metric-value">${formatTime(metrics.totalTime)}</span>
                <span class="metric-label">Total Time</span>
            </div>
            <div class="metric">
                <span class="metric-value">${metrics.productivity}%</span>
                <span class="metric-label">Productivity</span>
            </div>
            <div class="metric">
                <span class="metric-value">${metrics.fileCount}</span>
                <span class="metric-label">Files Worked</span>
            </div>
            <div class="metric">
                <span class="metric-value">${metrics.interventions}</span>
                <span class="metric-label">Interventions</span>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">Time Allocation</div>
            <div class="progress-bar">
                ${metrics.productivePercentage > 0 ? `
                    <div class="progress-segment productive-bar" style="width: ${metrics.productivePercentage}%">
                        ${metrics.productivePercentage}%
                    </div>
                ` : ''}
                ${metrics.debuggingPercentage > 0 ? `
                    <div class="progress-segment debugging-bar" style="width: ${metrics.debuggingPercentage}%">
                        ${metrics.debuggingPercentage}%
                    </div>
                ` : ''}
                ${metrics.stuckPercentage > 0 ? `
                    <div class="progress-segment stuck-bar" style="width: ${metrics.stuckPercentage}%">
                        ${metrics.stuckPercentage}%
                    </div>
                ` : ''}
                ${metrics.idlePercentage > 0 ? `
                    <div class="progress-segment idle-bar" style="width: ${metrics.idlePercentage}%">
                        ${metrics.idlePercentage}%
                    </div>
                ` : ''}
            </div>
            <div style="margin-top: 15px;">
                <div>🟢 Productive: ${formatTime(metrics.productiveTime)} (${metrics.productivePercentage}%)</div>
                <div>🟠 Debugging: ${formatTime(metrics.debuggingTime)} (${metrics.debuggingPercentage}%)</div>
                <div>🔴 Stuck: ${formatTime(metrics.stuckTime)} (${metrics.stuckPercentage}%)</div>
                <div>⚪ Idle: ${formatTime(metrics.idleTime)} (${metrics.idlePercentage}%)</div>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">Session Stats</div>
            <div>Total Activities: ${metrics.activityCount}</div>
            <div>Learning Moments: ${metrics.learningMoments}</div>
        </div>
    </body>
    </html>`;
}

async function explainSelectedCode() {
    const editor = vscode.window.activeTextEditor;

    if (!editor) {
        vscode.window.showWarningMessage('No active editor. Please open a file and select code to explain.');
        return;
    }

    const selection = editor.selection;
    let selectedText = editor.document.getText(selection);

    // If no selection, try to get the current function/block
    if (!selectedText || selectedText.trim().length === 0) {
        try {
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider', editor.document.uri
            );
            if (symbols) {
                const position = editor.selection.active;
                const containingFunction = findContainingFunction(symbols, position);
                if (containingFunction) {
                    selectedText = editor.document.getText(containingFunction.range);
                }
            }
        } catch {
            // Symbol provider not available, fall through to warning
        }

        if (!selectedText || selectedText.trim().length === 0) {
            vscode.window.showWarningMessage('No code selected. Please select code or place your cursor inside a function to get an explanation.');
            return;
        }
    }

    // Use enhanced AudioPlayer with full context
    await audioPlayerEnhanced.showExplanationWithContext({
        codeBlock: selectedText,
        editor: editor,
        mode: 'teacher' // default mode
    });
}

/**
 * Find the innermost function/method containing the given position
 */
function findContainingFunction(symbols: vscode.DocumentSymbol[], position: vscode.Position): vscode.DocumentSymbol | null {
    for (const sym of symbols) {
        if (sym.range.contains(position)) {
            // Check children first for more specific matches
            const child = findContainingFunction(sym.children, position);
            if (child) {
                return child;
            }
            // Then check this symbol
            if (sym.kind === vscode.SymbolKind.Function || sym.kind === vscode.SymbolKind.Method) {
                return sym;
            }
        }
    }
    return null;
}

export async function deactivate() {
    if (sessionManager && sessionManager.isActive()) {
        await sessionManager.handleWindowClose();
    }
    if (signalUI) {
        signalUI.dispose();
    }
    stopMetricsUpdate();
}
