import * as vscode from 'vscode';
import { TimeTracker } from './TimeTracker';
import { FileMonitor } from './FileMonitor';
import { GuardianAPI } from './GuardianAPI';

export type SessionState = 'inactive' | 'active' | 'paused' | 'ended';

export class SessionManager {
    private sessionState: SessionState = 'inactive';
    private sessionId: string | null = null;
    private statusBarItem: vscode.StatusBarItem;
    private pauseButtonItem: vscode.StatusBarItem;
    private context: vscode.ExtensionContext;
    private timeTracker: TimeTracker;
    private fileMonitor: FileMonitor;
    private guardianAPI: GuardianAPI;
    private lastRetrospective: any = null;

    constructor(
        context: vscode.ExtensionContext,
        timeTracker: TimeTracker,
        fileMonitor: FileMonitor,
        guardianAPI: GuardianAPI
    ) {
        this.context = context;
        this.timeTracker = timeTracker;
        this.fileMonitor = fileMonitor;
        this.guardianAPI = guardianAPI;

        // Create main status bar item
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Left,
            100
        );
        this.statusBarItem.show();
        context.subscriptions.push(this.statusBarItem);

        // Create pause button status bar item (shown only when session is active)
        this.pauseButtonItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Left,
            99 // Lower priority than main button
        );
        this.pauseButtonItem.text = '$(debug-pause) Pause';
        this.pauseButtonItem.command = 'codepartner.pauseSession';
        this.pauseButtonItem.tooltip = 'Pause session tracking';
        context.subscriptions.push(this.pauseButtonItem);

        this.updateStatusBar();
        
        // Check for unsaved session data from previous session
        this.checkForUnsavedSessionData();
    }

    /**
     * Update status bar based on current session state
     */
    private updateStatusBar() {
        switch (this.sessionState) {
            case 'inactive':
                this.statusBarItem.text = '$(play) Start Session';
                this.statusBarItem.command = 'codepartner.startSession';
                this.statusBarItem.tooltip = 'Click to start coding session';
                this.statusBarItem.backgroundColor = undefined;
                this.pauseButtonItem.hide();
                break;
            case 'active':
                this.statusBarItem.text = '$(stop) End Session';
                this.statusBarItem.command = 'codepartner.endSession';
                this.statusBarItem.tooltip = 'Click to end session and view retrospective';
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
                this.pauseButtonItem.show();
                break;
            case 'paused':
                this.statusBarItem.text = '$(debug-continue) Resume Session';
                this.statusBarItem.command = 'codepartner.resumeSession';
                this.statusBarItem.tooltip = 'Click to resume session';
                this.statusBarItem.backgroundColor = undefined;
                this.pauseButtonItem.hide();
                break;
            case 'ended':
                this.statusBarItem.text = '$(play) Start Session';
                this.statusBarItem.command = 'codepartner.startSession';
                this.statusBarItem.tooltip = 'Click to start coding session';
                this.statusBarItem.backgroundColor = undefined;
                this.pauseButtonItem.hide();
                break;
        }
    }

    /**
     * Start a new session
     */
    async startSession() {
        if (this.sessionState !== 'inactive' && this.sessionState !== 'ended') {
            vscode.window.showWarningMessage('A session is already active');
            return;
        }

        this.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.sessionState = 'active';
        this.updateStatusBar();

        // Start tracking
        this.timeTracker.startSession();
        this.fileMonitor.start();

        vscode.window.showInformationMessage('Session started! CodePartner is now tracking your progress.');
    }

    /**
     * End the current session
     * Requirements: 22.4, 22.5, 22.12
     */
    async endSession() {
        if (this.sessionState !== 'active') {
            return;
        }

        // Confirm if significant work was done (Requirement 22.12)
        const sessionDuration = this.timeTracker.getSessionDuration();
        if (sessionDuration > 600000) { // 10 minutes
            const confirm = await vscode.window.showWarningMessage(
                'End this session? Your retrospective will be generated.',
                'End Session',
                'Cancel'
            );
            if (confirm !== 'End Session') {
                return;
            }
        }

        // Stop tracking (Requirement 22.5)
        this.timeTracker.endSession();
        this.fileMonitor.stop();

        // Send session data and generate retrospective (Requirement 22.5)
        try {
            const sessionData = this.timeTracker.getSessionData();
            
            if (sessionData) {
                // Show progress message
                vscode.window.showInformationMessage('Generating session retrospective...');
                
                try {
                    // Send session data to backend and get retrospective
                    const retrospective = await this.guardianAPI.getSessionRetrospective(sessionData);
                    
                    // Store retrospective for later retrieval
                    this.lastRetrospective = retrospective;
                    await this.context.workspaceState.update('lastRetrospective', retrospective);
                    
                    // Display retrospective in a webview
                    await this.showRetrospective(retrospective);
                } catch (apiError) {
                    console.error('API failed to generate retrospective:', apiError);
                    
                    // Generate fallback retrospective from local session data
                    const fallbackRetrospective = this.generateFallbackRetrospective(sessionData);
                    
                    // Store fallback retrospective
                    this.lastRetrospective = fallbackRetrospective;
                    await this.context.workspaceState.update('lastRetrospective', fallbackRetrospective);
                    
                    // Display fallback retrospective
                    await this.showRetrospective(fallbackRetrospective);
                    
                    vscode.window.showWarningMessage('Using local retrospective (API unavailable)');
                }
            }
        } catch (error) {
            console.error('Failed to generate retrospective:', error);
            vscode.window.showErrorMessage('Failed to generate session retrospective. Session data has been saved.');
        }

        this.sessionState = 'ended';
        this.sessionId = null;
        this.updateStatusBar();

        vscode.window.showInformationMessage('Session ended.');
    }

    /**
     * Display session retrospective in a webview panel
     */
    private async showRetrospective(retrospective: any) {
        if (!retrospective) {
            vscode.window.showErrorMessage('No retrospective data available');
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'sessionRetrospective',
            'Session Retrospective',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        panel.webview.html = this.getRetrospectiveHtml(retrospective);
        
        // Bring panel to focus
        panel.reveal(vscode.ViewColumn.One);
    }

    /**
     * Generate fallback retrospective from session data when API fails
     */
    private generateFallbackRetrospective(sessionData: any): any {
        const duration_ms = sessionData.duration || 0;
        const duration_hours = Math.floor(duration_ms / (1000 * 60 * 60));
        const duration_minutes = Math.floor((duration_ms / (1000 * 60)) % 60);
        const duration_str = `${duration_hours}h ${duration_minutes}m`;
        
        // Calculate productivity metrics
        const productiveTime = sessionData.productiveTime || 0;
        const debuggingTime = sessionData.debuggingTime || 0;
        const stuckTime = sessionData.stuckTime || 0;
        const idleTime = sessionData.idleTime || 0;
        
        const totalActiveTime = productiveTime + debuggingTime + stuckTime;
        const productivityScore = totalActiveTime > 0 
            ? Math.round((productiveTime / totalActiveTime) * 100) 
            : 0;
        const focusScore = duration_ms > 0 
            ? Math.round(((duration_ms - idleTime) / duration_ms) * 100) 
            : 0;
        const efficiencyScore = totalActiveTime > 0 
            ? Math.round(((productiveTime + debuggingTime) / totalActiveTime) * 100) 
            : 0;
        
        // Calculate time allocation percentages
        const productivePercent = duration_ms > 0 ? Math.round((productiveTime / duration_ms) * 100) : 0;
        const debuggingPercent = duration_ms > 0 ? Math.round((debuggingTime / duration_ms) * 100) : 0;
        const stuckPercent = duration_ms > 0 ? Math.round((stuckTime / duration_ms) * 100) : 0;
        const idlePercent = duration_ms > 0 ? Math.round((idleTime / duration_ms) * 100) : 0;
        
        // Generate achievements
        const achievements = [];
        if (sessionData.fileChanges > 10) {
            achievements.push({
                icon: '🚀',
                title: 'High Productivity',
                description: `Modified ${sessionData.fileChanges} files during this session`
            });
        }
        if (productivityScore > 80) {
            achievements.push({
                icon: '⚡',
                title: 'Excellent Focus',
                description: `Maintained ${productivityScore}% productivity throughout the session`
            });
        }
        if (idlePercent < 10) {
            achievements.push({
                icon: '🎯',
                title: 'Minimal Idle Time',
                description: 'Stayed engaged with less than 10% idle time'
            });
        }
        if (duration_hours >= 2) {
            achievements.push({
                icon: '💪',
                title: 'Extended Session',
                description: `Maintained focus for ${duration_str}`
            });
        }
        
        if (achievements.length === 0) {
            achievements.push({
                icon: '✅',
                title: 'Session Completed',
                description: 'Successfully completed your coding session'
            });
        }
        
        // Generate improvement areas
        const improvementAreas = [];
        if (productivityScore < 60) {
            improvementAreas.push({
                area: 'Productivity',
                priority: 'high',
                description: 'Consider breaking down complex tasks into smaller, manageable chunks'
            });
        }
        if (stuckPercent > 20) {
            improvementAreas.push({
                area: 'Problem Solving',
                priority: 'high',
                description: 'High stuck time detected. Try rubber duck debugging or asking for help earlier'
            });
        }
        if (idlePercent > 30) {
            improvementAreas.push({
                area: 'Focus',
                priority: 'medium',
                description: 'High idle time detected. Consider using focus techniques like Pomodoro'
            });
        }
        if (sessionData.fileChanges < 3 && duration_hours > 1) {
            improvementAreas.push({
                area: 'Task Scope',
                priority: 'medium',
                description: 'Working on complex problems? Consider breaking them into smaller tasks'
            });
        }
        
        // Generate recommendations
        const recommendations = [];
        if (productivityScore >= 80) {
            recommendations.push({
                title: 'Keep Up the Great Work!',
                description: 'Your productivity is excellent. Maintain this momentum in future sessions.',
                resources: []
            });
        } else if (productivityScore >= 60) {
            recommendations.push({
                title: 'Good Session, Room for Improvement',
                description: 'Consider time-blocking techniques to increase focused work time.',
                resources: ['https://www.youtube.com/results?search_query=time+blocking+for+developers']
            });
        } else {
            recommendations.push({
                title: 'Focus on Productivity',
                description: 'Try the Pomodoro Technique: 25 minutes of focused work followed by 5-minute breaks.',
                resources: ['https://www.youtube.com/results?search_query=pomodoro+technique+programming']
            });
        }
        
        if (stuckPercent > 20) {
            recommendations.push({
                title: 'Reduce Stuck Time',
                description: 'When stuck for more than 15 minutes, try explaining the problem to someone (or a rubber duck), or take a short break.',
                resources: ['https://www.youtube.com/results?search_query=rubber+duck+debugging']
            });
        }
        
        if (debuggingPercent > 40) {
            recommendations.push({
                title: 'Improve Debugging Skills',
                description: 'High debugging time detected. Consider learning advanced debugging techniques and tools.',
                resources: ['https://www.youtube.com/results?search_query=debugging+techniques+for+developers']
            });
        }
        
        return {
            retrospective: {
                summary: {
                    duration: duration_str,
                    productivity_score: productivityScore,
                    focus_score: focusScore,
                    efficiency_score: efficiencyScore
                },
                time_allocation: {
                    productive: productivePercent,
                    debugging: debuggingPercent,
                    stuck: stuckPercent,
                    idle: idlePercent
                },
                achievements: achievements,
                improvement_areas: improvementAreas,
                recommendations: recommendations,
                growth_metrics: {}
            }
        };
    }

    /**
     * Generate HTML for retrospective display
     */
    private getRetrospectiveHtml(retrospective: any): string {
        const summary = retrospective.retrospective?.summary || {};
        const timeAllocation = retrospective.retrospective?.time_allocation || {};
        const achievements = retrospective.retrospective?.achievements || [];
        const improvementAreas = retrospective.retrospective?.improvement_areas || [];
        const recommendations = retrospective.retrospective?.recommendations || [];
        const growthMetrics = retrospective.retrospective?.growth_metrics || {};

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Session Retrospective</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            line-height: 1.6;
        }
        h1 {
            color: var(--vscode-textLink-foreground);
            border-bottom: 2px solid var(--vscode-textLink-foreground);
            padding-bottom: 10px;
        }
        h2 {
            color: var(--vscode-textLink-activeForeground);
            margin-top: 30px;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin: 20px 0;
        }
        .metric-card {
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid var(--vscode-textLink-foreground);
        }
        .metric-label {
            font-size: 0.9em;
            opacity: 0.8;
            margin-bottom: 5px;
        }
        .metric-value {
            font-size: 1.8em;
            font-weight: bold;
        }
        .time-bar {
            height: 30px;
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            border-radius: 5px;
            overflow: hidden;
            display: flex;
            margin: 10px 0;
        }
        .time-segment {
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 0.85em;
            font-weight: bold;
        }
        .productive { background-color: #4caf50; }
        .debugging { background-color: #ff9800; }
        .stuck { background-color: #f44336; }
        .idle { background-color: #9e9e9e; }
        .achievement {
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            padding: 12px;
            margin: 10px 0;
            border-radius: 5px;
            border-left: 4px solid #4caf50;
        }
        .achievement-icon {
            font-size: 1.5em;
            margin-right: 10px;
        }
        .improvement {
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            padding: 12px;
            margin: 10px 0;
            border-radius: 5px;
            border-left: 4px solid #ff9800;
        }
        .recommendation {
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            padding: 12px;
            margin: 10px 0;
            border-radius: 5px;
            border-left: 4px solid #2196f3;
        }
        .stars {
            color: #ffc107;
            font-size: 1.2em;
        }
        .growth-metric {
            margin: 15px 0;
            padding: 10px;
            background-color: var(--vscode-editor-inactiveSelectionBackground);
            border-radius: 5px;
        }
        .trend-improving { color: #4caf50; }
        .trend-declining { color: #f44336; }
        .trend-stable { color: #9e9e9e; }
    </style>
</head>
<body>
    <h1>🎯 Session Retrospective</h1>
    
    <div class="summary-grid">
        <div class="metric-card">
            <div class="metric-label">Duration</div>
            <div class="metric-value">${summary.duration || 'N/A'}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Productivity Score</div>
            <div class="metric-value">${summary.productivity_score || 0}/100</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Focus Score</div>
            <div class="metric-value">${summary.focus_score || 0}/100</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Efficiency Score</div>
            <div class="metric-value">${summary.efficiency_score || 0}/100</div>
        </div>
    </div>

    <h2>⏱️ Time Allocation</h2>
    <div class="time-bar">
        ${timeAllocation.productive ? `<div class="time-segment productive" style="width: ${timeAllocation.productive}%">${timeAllocation.productive}%</div>` : ''}
        ${timeAllocation.debugging ? `<div class="time-segment debugging" style="width: ${timeAllocation.debugging}%">${timeAllocation.debugging}%</div>` : ''}
        ${timeAllocation.stuck ? `<div class="time-segment stuck" style="width: ${timeAllocation.stuck}%">${timeAllocation.stuck}%</div>` : ''}
        ${timeAllocation.idle ? `<div class="time-segment idle" style="width: ${timeAllocation.idle}%">${timeAllocation.idle}%</div>` : ''}
    </div>
    <div style="display: flex; gap: 20px; margin-top: 10px; font-size: 0.9em;">
        <span>🟢 Productive: ${timeAllocation.productive || 0}%</span>
        <span>🟠 Debugging: ${timeAllocation.debugging || 0}%</span>
        <span>🔴 Stuck: ${timeAllocation.stuck || 0}%</span>
        <span>⚪ Idle: ${timeAllocation.idle || 0}%</span>
    </div>

    ${achievements.length > 0 ? `
    <h2>🏆 Achievements</h2>
    ${achievements.map((a: any) => `
        <div class="achievement">
            <span class="achievement-icon">${a.icon || '✨'}</span>
            <strong>${a.title}</strong>
            <p>${a.description}</p>
        </div>
    `).join('')}
    ` : ''}

    ${improvementAreas.length > 0 ? `
    <h2>📈 Areas for Improvement</h2>
    ${improvementAreas.map((area: any) => `
        <div class="improvement">
            <strong>${area.area}</strong> <span style="opacity: 0.7;">(${area.priority} priority)</span>
            <p>${area.description}</p>
        </div>
    `).join('')}
    ` : ''}

    ${recommendations.length > 0 ? `
    <h2>💡 Recommendations</h2>
    ${recommendations.map((rec: any) => `
        <div class="recommendation">
            <strong>${rec.title}</strong>
            <p>${rec.description}</p>
            ${rec.resources && rec.resources.length > 0 ? `
                <div style="margin-top: 10px;">
                    <strong>Resources:</strong>
                    <ul>
                        ${rec.resources.map((r: string) => `<li><a href="${r}" style="color: var(--vscode-textLink-foreground);">${r}</a></li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
    `).join('')}
    ` : ''}

    ${Object.keys(growthMetrics).length > 0 ? `
    <h2>📊 Growth Metrics</h2>
    ${Object.entries(growthMetrics).map(([key, metric]: [string, any]) => `
        <div class="growth-metric">
            <strong>${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
            <div class="stars">${'⭐'.repeat(metric.stars || 0)}</div>
            <p>Current: ${metric.current} | Previous: ${metric.previous}</p>
            <p class="trend-${metric.trend}">${metric.trend === 'improving' ? '📈' : metric.trend === 'declining' ? '📉' : '➡️'} ${metric.trend}</p>
        </div>
    `).join('')}
    ` : ''}
</body>
</html>`;
    }

    /**
     * Pause the current session
     */
    /**
     * Pause the current session
     * Requirements: 22.9
     * Temporarily stops tracking while maintaining session data
     */
    pauseSession() {
        if (this.sessionState !== 'active') {
            return;
        }

        // Stop tracking but maintain session data
        this.timeTracker.pauseSession();
        this.fileMonitor.stop();
        
        this.sessionState = 'paused';
        this.updateStatusBar();
        vscode.window.showInformationMessage('Session paused. Tracking stopped.');
    }

    /**
     * Resume a paused session
     * Requirements: 22.9
     * Continues tracking from where it was paused
     */
    resumeSession() {
        if (this.sessionState !== 'paused') {
            return;
        }

        // Resume tracking
        this.timeTracker.resumeSession();
        this.fileMonitor.start();
        
        this.sessionState = 'active';
        this.updateStatusBar();
        vscode.window.showInformationMessage('Session resumed. Tracking active.');
    }

    /**
     * Handle window close
     * Requirements: 22.6, 22.7
     */
    async handleWindowClose() {
        if (this.sessionState === 'active') {
            // Save session data before closing (Requirement 22.7)
            const sessionData = this.timeTracker.getSessionData();
            
            if (sessionData) {
                try {
                    // Persist session data locally for recovery
                    await this.context.workspaceState.update('lastSessionData', sessionData);
                    
                    // Try to send session data to backend (best effort)
                    // Don't wait too long as VS Code is closing
                    await Promise.race([
                        this.guardianAPI.getSessionRetrospective(sessionData),
                        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 2000))
                    ]).catch(error => {
                        console.error('Failed to send session data on close:', error);
                        // Data is still saved locally for later recovery
                    });
                } catch (error) {
                    console.error('Failed to save session data on close:', error);
                }
            }
            
            // Auto-end session on window close (Requirement 22.6)
            this.timeTracker.endSession();
            this.fileMonitor.stop();
            
            // Update state
            this.sessionState = 'ended';
            this.sessionId = null;
        }
    }

    /**
     * Check if session is active
     */
    isActive(): boolean {
        return this.sessionState === 'active';
    }

    /**
     * Get current session state
     */
    getState(): SessionState {
        return this.sessionState;
    }
    
    /**
     * Show the last session retrospective
     * This allows users to view their most recent retrospective at any time
     */
    async showLastRetrospective() {
        // Try to get from memory first
        let retrospective = this.lastRetrospective;
        
        // If not in memory, try to load from workspace state
        if (!retrospective) {
            retrospective = this.context.workspaceState.get<any>('lastRetrospective');
        }
        
        if (!retrospective) {
            vscode.window.showWarningMessage('No retrospective available. Complete a session first!');
            return;
        }
        
        await this.showRetrospective(retrospective);
    }
    
    /**
     * Check for unsaved session data from previous session
     * Attempts to recover and send data that wasn't sent due to unexpected close
     */
    private async checkForUnsavedSessionData() {
        const lastSessionData = this.context.workspaceState.get<any>('lastSessionData');
        
        if (lastSessionData) {
            // Found unsaved session data
            try {
                // Try to send it to backend
                await this.guardianAPI.getSessionRetrospective(lastSessionData);
                
                // Clear the saved data after successful send
                await this.context.workspaceState.update('lastSessionData', undefined);
                
                console.log('Successfully recovered and sent unsaved session data');
            } catch (error) {
                console.error('Failed to send recovered session data:', error);
                // Keep the data for next attempt
            }
        }
    }
}
