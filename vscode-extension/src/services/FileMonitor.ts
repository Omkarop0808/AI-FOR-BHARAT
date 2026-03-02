import * as vscode from 'vscode';
import { GuardianAPI } from './GuardianAPI';
import { ProductionAlertUI } from '../ui/ProductionAlertUI';
import { TimeTracker } from './TimeTracker';

export class FileMonitor {
    private fileWatcher: vscode.FileSystemWatcher | null = null;
    private debounceTimer: NodeJS.Timeout | null = null;
    private debounceDelay = 30000; // 30 seconds
    private pendingChanges: Map<string, any> = new Map();
    private context: vscode.ExtensionContext;
    private guardianAPI: GuardianAPI;
    private productionAlertUI: ProductionAlertUI;
    private timeTracker: TimeTracker;
    private isActive = false;

    // Activity tracking (Requirement 5.4, 5.5, 5.6)
    private activityLog: Array<{
        type: 'file_change' | 'typing' | 'debugging' | 'idle' | 'repetitive';
        timestamp: number;
        filePath?: string;
        details?: any;
    }> = [];
    private lastActivityTime: number = Date.now();
    private lastNavigationTime: number = Date.now(); // Track navigation/scrolling separately
    private idleCheckInterval: NodeJS.Timeout | null = null;
    private readonly IDLE_THRESHOLD = 5 * 60 * 1000; // 5 minutes
    private readonly READING_THRESHOLD = 3 * 60 * 1000; // 3 minutes of navigation counts as reading
    private typingPatterns: Map<string, number[]> = new Map(); // Track typing timestamps per file
    private lineEditPatterns: Map<string, { lineNumber: number; editCount: number; lastEditTime: number }[]> = new Map(); // Track edits per line

    constructor(
        context: vscode.ExtensionContext,
        guardianAPI: GuardianAPI,
        productionAlertUI: ProductionAlertUI,
        timeTracker: TimeTracker
    ) {
        this.context = context;
        this.guardianAPI = guardianAPI;
        this.productionAlertUI = productionAlertUI;
        this.timeTracker = timeTracker;
    }

    /**
     * Start monitoring file changes
     * Watches code files: js, ts, py, java, go as per requirements
     */
    start() {
        if (this.isActive) {
            return;
        }

        this.isActive = true;

        // Watch specific code files (js, ts, py, java, go) as per Requirement 5.1
        const pattern = '**/*.{js,ts,jsx,tsx,py,java,go}';
        this.fileWatcher = vscode.workspace.createFileSystemWatcher(pattern);

        // Listen to file changes
        this.fileWatcher.onDidChange(uri => {
            this.handleFileChange(uri, 'change');
        });

        this.fileWatcher.onDidCreate(uri => {
            this.handleFileChange(uri, 'create');
        });

        this.fileWatcher.onDidDelete(uri => {
            this.handleFileChange(uri, 'delete');
        });

        // Also listen to text document changes for real-time tracking
        // Only track when monitoring is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument(event => {
                if (!this.isActive) {
                    return; // Don't track when session is inactive
                }
                if (event.document.uri.scheme === 'file') {
                    this.handleTextChange(event);
                }
            })
        );

        // Track cursor/selection changes (indicates reading/navigating)
        this.context.subscriptions.push(
            vscode.window.onDidChangeTextEditorSelection(event => {
                if (!this.isActive) {
                    return;
                }
                this.lastNavigationTime = Date.now();
            })
        );

        // Track visible range changes (indicates scrolling)
        this.context.subscriptions.push(
            vscode.window.onDidChangeTextEditorVisibleRanges(event => {
                if (!this.isActive) {
                    return;
                }
                this.lastNavigationTime = Date.now();
            })
        );

        // Monitor debugging activity (Requirement 5.5)
        // Only track when monitoring is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.debug.onDidStartDebugSession(() => {
                if (!this.isActive) {
                    return; // Don't track when session is inactive
                }
                this.trackActivity('debugging', undefined, { action: 'start' });
            })
        );

        this.context.subscriptions.push(
            vscode.debug.onDidTerminateDebugSession(() => {
                if (!this.isActive) {
                    return; // Don't track when session is inactive
                }
                this.trackActivity('debugging', undefined, { action: 'end' });
            })
        );

        // Start idle time detection (Requirement 5.6)
        this.startIdleDetection();

        console.log('FileMonitor started - watching code files (js, ts, py, java, go)');
    }

    /**
     * Stop monitoring
     * Properly dispose of all resources
     */
    stop() {
        if (!this.isActive) {
            return;
        }

        this.isActive = false;

        if (this.fileWatcher) {
            this.fileWatcher.dispose();
            this.fileWatcher = null;
        }

        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }

        if (this.idleCheckInterval) {
            clearInterval(this.idleCheckInterval);
            this.idleCheckInterval = null;
        }

        this.pendingChanges.clear();
        this.activityLog = [];
        this.typingPatterns.clear();
        this.lineEditPatterns.clear();
        
        console.log('FileMonitor stopped - all resources disposed');
    }

    /**
     * Dispose of all resources (called when extension deactivates)
     */
    dispose() {
        this.stop();
    }

    /**
     * Handle file system changes (create, delete, rename)
     */
    private handleFileChange(uri: vscode.Uri, changeType: string) {
        if (!this.isActive) {
            return;
        }

        // Ignore non-code files
        if (!this.isCodeFile(uri.fsPath)) {
            return;
        }

        const filePath = uri.fsPath;
        
        // Track the change with timestamp (Requirement 5.4)
        this.pendingChanges.set(filePath, {
            uri,
            changeType,
            timestamp: Date.now()
        });

        // Track file change activity
        this.trackActivity('file_change', filePath, { changeType });

        // Debounce the analysis
        this.scheduleAnalysis();
    }

    /**
     * Handle text document changes (typing)
     */
    private handleTextChange(event: vscode.TextDocumentChangeEvent) {
        if (!this.isActive) {
            return;
        }

        const filePath = event.document.uri.fsPath;

        // Track which lines were edited
        const editedLines = new Set<number>();
        for (const change of event.contentChanges) {
            const startLine = change.range.start.line;
            const endLine = change.range.end.line;
            for (let line = startLine; line <= endLine; line++) {
                editedLines.add(line);
            }
        }

        // Track line-level edits for repetitive pattern detection
        this.trackLineEdits(filePath, Array.from(editedLines));

        // Track typing activity (Requirement 5.5)
        this.trackActivity('typing', filePath, {
            changes: event.contentChanges.length,
            editedLines: Array.from(editedLines)
        });

        // Detect repetitive actions (Requirement 5.6)
        this.detectRepetitiveActions(filePath);

        // Store change info
        this.pendingChanges.set(filePath, {
            uri: event.document.uri,
            changeType: 'edit',
            timestamp: Date.now(),
            changes: event.contentChanges.length
        });

        // Debounce the analysis
        this.scheduleAnalysis();
    }

    /**
     * Schedule analysis with 30-second debouncing (Requirement 5.2)
     * Clears existing timer on new file changes
     * Processes file change after debounce period
     */
    private scheduleAnalysis() {
        // Clear existing timer to reset the 30-second countdown
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        // Set new 30-second timer
        this.debounceTimer = setTimeout(() => {
            this.performAnalysis();
        }, this.debounceDelay); // 30000ms = 30 seconds
    }

    /**
     * Perform code analysis on pending changes
     * Only analyzes when monitoring is active (Requirement 22.10)
     */
    private async performAnalysis() {
        // Don't send data to backend when session is inactive (Requirement 22.10)
        if (!this.isActive) {
            this.pendingChanges.clear();
            return;
        }

        if (this.pendingChanges.size === 0) {
            return;
        }

        console.log(`Analyzing ${this.pendingChanges.size} file changes...`);

        // Get the most recently changed file
        let mostRecent: any = null;
        let latestTime = 0;

        for (const change of this.pendingChanges.values()) {
            if (change.timestamp > latestTime) {
                latestTime = change.timestamp;
                mostRecent = change;
            }
        }

        if (!mostRecent) {
            return;
        }

        try {
            // Read the file content
            const document = await vscode.workspace.openTextDocument(mostRecent.uri);
            const code = document.getText();
            const language = document.languageId;

            // Extract code context (Requirement 5.3)
            const context = await this.extractCodeContext(document);

            // Check for production risks (without context parameter)
            const response = await this.guardianAPI.checkProductionRisks(code, language);

            if (response.risks.length > 0) {
                // Show critical risks immediately
                const criticalRisks = response.risks.filter(r => r.severity === 'critical' || r.severity === 'high');
                
                if (criticalRisks.length > 0) {
                    // Create a filtered response with only critical risks
                    const criticalResponse = {
                        ...response,
                        risks: criticalRisks
                    };
                    this.productionAlertUI.showRisks(criticalResponse);
                }
            }

        } catch (error) {
            console.error('Analysis failed:', error);
        }

        // Clear pending changes
        this.pendingChanges.clear();
    }

    /**
     * Extract code context using VS Code symbol provider (Requirement 5.3)
     * Extracts file path, function name, line number, and code snippets
     */
    private async extractCodeContext(document: vscode.TextDocument): Promise<any> {
        const context: any = {
            file_path: document.fileName,
            language: document.languageId,
            line_count: document.lineCount
        };

        try {
            // Get active editor position
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.document.uri.toString() === document.uri.toString()) {
                const position = editor.selection.active;
                context.line_number = position.line + 1; // 1-indexed
                context.column = position.character + 1;

                // Extract code snippet around current position (5 lines before and after)
                const startLine = Math.max(0, position.line - 5);
                const endLine = Math.min(document.lineCount - 1, position.line + 5);
                const range = new vscode.Range(startLine, 0, endLine, document.lineAt(endLine).text.length);
                context.code_snippet = document.getText(range);

                // Use VS Code's symbol provider to get function/class context
                const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                    'vscode.executeDocumentSymbolProvider',
                    document.uri
                );

                if (symbols && symbols.length > 0) {
                    // Find the symbol containing the current position
                    const containingSymbol = this.findContainingSymbol(symbols, position);
                    
                    if (containingSymbol) {
                        context.function_name = containingSymbol.name;
                        context.symbol_kind = vscode.SymbolKind[containingSymbol.kind];
                        
                        // If inside a class method, get the class name too
                        const parentSymbol = this.findParentSymbol(symbols, containingSymbol);
                        if (parentSymbol && parentSymbol.kind === vscode.SymbolKind.Class) {
                            context.class_name = parentSymbol.name;
                            context.full_name = `${parentSymbol.name}.${containingSymbol.name}`;
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Failed to extract code context:', error);
        }

        return context;
    }

    /**
     * Find the symbol containing the given position
     */
    private findContainingSymbol(
        symbols: vscode.DocumentSymbol[],
        position: vscode.Position
    ): vscode.DocumentSymbol | null {
        for (const symbol of symbols) {
            if (symbol.range.contains(position)) {
                // Check children first (more specific)
                if (symbol.children && symbol.children.length > 0) {
                    const childSymbol = this.findContainingSymbol(symbol.children, position);
                    if (childSymbol) {
                        return childSymbol;
                    }
                }
                return symbol;
            }
        }
        return null;
    }

    /**
     * Find the parent symbol of a given symbol
     */
    private findParentSymbol(
        symbols: vscode.DocumentSymbol[],
        targetSymbol: vscode.DocumentSymbol
    ): vscode.DocumentSymbol | null {
        for (const symbol of symbols) {
            if (symbol.children && symbol.children.includes(targetSymbol)) {
                return symbol;
            }
            if (symbol.children && symbol.children.length > 0) {
                const parent = this.findParentSymbol(symbol.children, targetSymbol);
                if (parent) {
                    return parent;
                }
            }
        }
        return null;
    }

    /**
     * Check if file is a code file
     */
    private isCodeFile(filePath: string): boolean {
        const codeExtensions = [
            '.js', '.ts', '.jsx', '.tsx',
            '.py', '.java', '.cpp', '.c', '.h',
            '.cs', '.go', '.rs', '.rb',
            '.php', '.swift', '.kt', '.scala'
        ];

        return codeExtensions.some(ext => filePath.endsWith(ext));
    }

    /**
     * Get current monitoring status
     */
    isMonitoring(): boolean {
        return this.isActive;
    }

    /**
     * Get pending changes count
     */
    getPendingChangesCount(): number {
        return this.pendingChanges.size;
    }

    /**
     * Track activity with timestamp (Requirement 5.4)
     * Only tracks when monitoring is active (Requirement 22.10)
     */
    private trackActivity(
        type: 'file_change' | 'typing' | 'debugging' | 'idle' | 'repetitive',
        filePath?: string,
        details?: any
    ) {
        // Don't track when session is inactive (Requirement 22.10)
        if (!this.isActive) {
            return;
        }

        const now = Date.now();
        
        this.activityLog.push({
            type,
            timestamp: now,
            filePath,
            details
        });

        // Update last activity time (for idle detection)
        if (type !== 'idle') {
            this.lastActivityTime = now;
        }

        // Keep only last 1000 activities to prevent memory issues
        if (this.activityLog.length > 1000) {
            this.activityLog = this.activityLog.slice(-1000);
        }

        // Notify TimeTracker only if it has an active session
        if (this.timeTracker.isSessionActive()) {
            this.timeTracker.recordActivity(type as any, filePath);
        }
    }

    /**
     * Start idle time detection (Requirement 5.6)
     * Improved to distinguish between idle and reading/thinking time
     */
    private startIdleDetection() {
        // Check for idle time every minute
        this.idleCheckInterval = setInterval(() => {
            const now = Date.now();
            const timeSinceLastActivity = now - this.lastActivityTime;
            const timeSinceLastNavigation = now - this.lastNavigationTime;

            // Only consider truly idle if no activity AND no navigation
            // If user is navigating/scrolling, they're reading code (not idle)
            if (timeSinceLastActivity > this.IDLE_THRESHOLD && 
                timeSinceLastNavigation > this.READING_THRESHOLD) {
                this.trackActivity('idle', undefined, {
                    idleDuration: timeSinceLastActivity,
                    lastNavigation: timeSinceLastNavigation
                });
            }
        }, 60000); // Check every minute
    }

    /**
     * Track edits to specific lines for repetitive pattern detection
     */
    private trackLineEdits(filePath: string, lineNumbers: number[]) {
        const now = Date.now();
        
        if (!this.lineEditPatterns.has(filePath)) {
            this.lineEditPatterns.set(filePath, []);
        }
        
        const filePatterns = this.lineEditPatterns.get(filePath)!;
        
        for (const lineNumber of lineNumbers) {
            // Find existing pattern for this line
            const existingPattern = filePatterns.find(p => p.lineNumber === lineNumber);
            
            if (existingPattern) {
                existingPattern.editCount++;
                existingPattern.lastEditTime = now;
            } else {
                filePatterns.push({
                    lineNumber,
                    editCount: 1,
                    lastEditTime: now
                });
            }
        }
        
        // Clean up old patterns (older than 10 minutes)
        const tenMinutesAgo = now - 10 * 60 * 1000;
        const updatedPatterns = filePatterns.filter(p => p.lastEditTime > tenMinutesAgo);
        this.lineEditPatterns.set(filePath, updatedPatterns);
        
        // Report to TimeTracker if there are repetitive edits (5+ edits to same line)
        const repetitivePatterns = updatedPatterns.filter(p => p.editCount >= 5);
        if (repetitivePatterns.length > 0 && this.timeTracker.isSessionActive()) {
            for (const pattern of repetitivePatterns) {
                this.timeTracker.recordActivity('typing', filePath, pattern.lineNumber);
            }
        }
    }

    /**
     * Detect repetitive actions indicating time-waste (Requirement 5.6)
     */
    private detectRepetitiveActions(filePath: string) {
        const now = Date.now();
        
        // Get typing timestamps for this file
        if (!this.typingPatterns.has(filePath)) {
            this.typingPatterns.set(filePath, []);
        }
        
        const timestamps = this.typingPatterns.get(filePath)!;
        timestamps.push(now);

        // Keep only last 5 minutes of typing activity
        const fiveMinutesAgo = now - 5 * 60 * 1000;
        const recentTimestamps = timestamps.filter(t => t > fiveMinutesAgo);
        this.typingPatterns.set(filePath, recentTimestamps);

        // Detect repetitive pattern: more than 50 typing events in 5 minutes on same file
        if (recentTimestamps.length > 50) {
            // Calculate average time between events
            const intervals: number[] = [];
            for (let i = 1; i < recentTimestamps.length; i++) {
                intervals.push(recentTimestamps[i] - recentTimestamps[i - 1]);
            }
            
            const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            
            // If average interval is less than 6 seconds, it's very repetitive
            if (avgInterval < 6000) {
                this.trackActivity('repetitive', filePath, {
                    eventCount: recentTimestamps.length,
                    avgInterval,
                    timeWindow: '5 minutes'
                });
                
                console.log(`Repetitive action detected on ${filePath}: ${recentTimestamps.length} events in 5 minutes`);
            }
        }
    }

    /**
     * Get activity statistics
     */
    getActivityStats() {
        const now = Date.now();
        const last30Minutes = now - 30 * 60 * 1000;
        
        const recentActivities = this.activityLog.filter(a => a.timestamp > last30Minutes);
        
        return {
            total: recentActivities.length,
            byType: {
                file_change: recentActivities.filter(a => a.type === 'file_change').length,
                typing: recentActivities.filter(a => a.type === 'typing').length,
                debugging: recentActivities.filter(a => a.type === 'debugging').length,
                idle: recentActivities.filter(a => a.type === 'idle').length,
                repetitive: recentActivities.filter(a => a.type === 'repetitive').length
            },
            lastActivityTime: this.lastActivityTime,
            timeSinceLastActivity: now - this.lastActivityTime
        };
    }
}
