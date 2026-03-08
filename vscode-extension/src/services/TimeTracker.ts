import * as vscode from 'vscode';
import { GuardianAPI, SessionData, ProgressiveSignal } from './GuardianAPI';
import { SignalUI } from '../ui/SignalUI';

interface ActivityRecord {
    type: 'typing' | 'file_change' | 'debugging' | 'idle';
    timestamp: number;
    filePath?: string;
    duration?: number;
    lineNumber?: number; // Track which line was edited
}

interface EditPattern {
    filePath: string;
    lineNumber: number;
    editCount: number;
    firstEditTime: number;
    lastEditTime: number;
}

interface DebugCycle {
    startTime: number;
    endTime?: number;
}

type ActivityState = 'productive' | 'debugging' | 'stuck' | 'idle';

export class TimeTracker {
    private context: vscode.ExtensionContext;
    private guardianAPI: GuardianAPI;
    private signalUI: SignalUI;
    
    // Session management
    private sessionId: string | null = null;
    private sessionStartTime: number = 0;
    private activities: ActivityRecord[] = [];
    
    // Time tracking by state
    private productiveTime: number = 0;
    private debuggingTime: number = 0;
    private stuckTime: number = 0;
    private idleTime: number = 0;
    
    // State management
    private currentState: ActivityState = 'idle';
    private stateStartTime: number = 0;
    private lastActivityTime: number = 0;
    
    // File tracking
    private currentFile: string | null = null;
    private fileStartTime: number = 0;
    private fileTimeMap: Map<string, number> = new Map();
    
    // Stuck pattern detection
    private editPatterns: Map<string, EditPattern> = new Map(); // Track repetitive edits by file:line
    private debugCycles: DebugCycle[] = []; // Track debug start/stop cycles
    private repetitiveEditThreshold: number = 5; // 5+ edits to same line indicates stuck
    private debugCycleThreshold: number = 3; // 3+ debug cycles indicates stuck
    private repetitiveActionsThreshold: number = 50; // 50+ actions in 5 minutes indicates stuck
    private repetitiveActionsWindow: number = 5 * 60 * 1000; // 5 minutes window for repetitive actions
    
    // Monitoring
    private checkInterval: NodeJS.Timeout | null = null;
    private stateCheckInterval: NodeJS.Timeout | null = null;
    private signalThreshold: number = 15 * 60 * 1000; // 15 minutes in ms
    private idleThreshold: number = 5 * 60 * 1000; // 5 minutes idle threshold
    private stuckThreshold: number = 10 * 60 * 1000; // 10 minutes stuck threshold (configurable)
    
    private lastSignalTime: number = 0;
    private signalCooldown: number = 10 * 60 * 1000; // 10 minutes between signals
    
    // Interventions and learning moments
    private interventions: number = 0;
    private learningMoments: number = 0;

    constructor(
        context: vscode.ExtensionContext,
        guardianAPI: GuardianAPI,
        signalUI: SignalUI
    ) {
        this.context = context;
        this.guardianAPI = guardianAPI;
        this.signalUI = signalUI;

        // Load signal threshold from config
        const config = vscode.workspace.getConfiguration('codepartner');
        const thresholdMinutes = config.get<number>('signalThreshold') || 15;
        this.signalThreshold = thresholdMinutes * 60 * 1000;
        
        // Load stuck threshold from config
        const stuckThresholdMinutes = config.get<number>('stuckThreshold') || 10;
        this.stuckThreshold = stuckThresholdMinutes * 60 * 1000;
        
        // Load idle threshold from config
        const idleThresholdMinutes = config.get<number>('idleThreshold') || 5;
        this.idleThreshold = idleThresholdMinutes * 60 * 1000;
        
        // Load signal cooldown from config
        const signalCooldownMinutes = config.get<number>('signalCooldown') || 10;
        this.signalCooldown = signalCooldownMinutes * 60 * 1000;
        
        // Setup activity monitoring
        this.setupActivityMonitoring();
    }
    
    /**
     * Setup activity monitoring listeners
     * All listeners check for active session before processing
     */
    private setupActivityMonitoring() {
        // Monitor text document changes for productive coding
        // Only track when session is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument((event) => {
                if (!this.sessionId) {
                    return; // Don't track when no session is active
                }
                if (event.document.uri.scheme === 'file') {
                    this.recordActivity('typing', event.document.uri.fsPath);
                }
            })
        );
        
        // Monitor debug session starts for debugging time
        // Only track when session is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.debug.onDidStartDebugSession(() => {
                if (!this.sessionId) {
                    return; // Don't track when no session is active
                }
                this.recordActivity('debugging');
            })
        );
        
        // Monitor debug session ends to return to productive state
        // Only track when session is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.debug.onDidTerminateDebugSession(() => {
                if (!this.sessionId) {
                    return; // Don't track when no session is active
                }
                this.transitionState('productive');
            })
        );
        
        // Monitor active editor changes
        // Only track when session is active (Requirement 22.10)
        this.context.subscriptions.push(
            vscode.window.onDidChangeActiveTextEditor((editor) => {
                if (!this.sessionId) {
                    return; // Don't track when no session is active
                }
                if (editor) {
                    this.recordActivity('file_change', editor.document.uri.fsPath);
                }
            })
        );
    }

    /**
     * Start a new coding session
     */
    startSession() {
        this.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.sessionStartTime = Date.now();
        this.lastActivityTime = Date.now();
        this.stateStartTime = Date.now();
        this.activities = [];
        this.fileTimeMap.clear();
        
        // Reset time counters
        this.productiveTime = 0;
        this.debuggingTime = 0;
        this.stuckTime = 0;
        this.idleTime = 0;
        this.interventions = 0;
        this.learningMoments = 0;
        
        // Start in productive state
        this.currentState = 'productive';

        // Start periodic checks for time-waste patterns (every 5 minutes)
        this.checkInterval = setInterval(() => {
            this.checkForTimeWaste();
        }, 300000); // Check every 5 minutes (300000ms)
        
        // Start state monitoring (every 30 seconds)
        this.stateCheckInterval = setInterval(() => {
            this.checkStateTransition();
        }, 30000); // Check every 30 seconds

        console.log(`Session started: ${this.sessionId}`);
    }

    /**
     * End the current session
     */
    endSession() {
        if (!this.sessionId) {
            return;
        }

        // Update final state time
        this.updateStateTime();

        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        
        if (this.stateCheckInterval) {
            clearInterval(this.stateCheckInterval);
            this.stateCheckInterval = null;
        }

        // Record final activity
        if (this.currentFile && this.fileStartTime > 0) {
            const duration = Date.now() - this.fileStartTime;
            const existing = this.fileTimeMap.get(this.currentFile) || 0;
            this.fileTimeMap.set(this.currentFile, existing + duration);
        }

        console.log(`Session ended: ${this.sessionId}`);
        console.log(`Productive: ${this.productiveTime}ms, Debugging: ${this.debuggingTime}ms, Stuck: ${this.stuckTime}ms, Idle: ${this.idleTime}ms`);
        this.sessionId = null;
    }
    
    /**
     * Update time for current state before transitioning
     */
    private updateStateTime() {
        const now = Date.now();
        const elapsed = now - this.stateStartTime;
        
        switch (this.currentState) {
            case 'productive':
                this.productiveTime += elapsed;
                break;
            case 'debugging':
                this.debuggingTime += elapsed;
                break;
            case 'stuck':
                this.stuckTime += elapsed;
                break;
            case 'idle':
                this.idleTime += elapsed;
                break;
        }
        
        this.stateStartTime = now;
    }
    
    /**
     * Transition to a new activity state
     */
    private transitionState(newState: ActivityState) {
        if (newState === this.currentState) {
            return;
        }
        
        // Update time for previous state
        this.updateStateTime();
        
        // Transition to new state
        const oldState = this.currentState;
        this.currentState = newState;
        
        console.log(`State transition: ${oldState} -> ${newState}`);
    }
    
    /**
     * Check if state should transition based on activity
     */
    private checkStateTransition() {
        if (!this.sessionId) {
            return;
        }
        
        const now = Date.now();
        const timeSinceLastActivity = now - this.lastActivityTime;
        
        // Check for idle state (no activity for 5 minutes)
        if (timeSinceLastActivity > this.idleThreshold) {
            this.transitionState('idle');
            return;
        }
        
        // Check for stuck state (working on same issue for 5 minutes without progress)
        if (this.currentState === 'productive' && this.currentFile) {
            const timeOnCurrentFile = now - this.fileStartTime;
            if (timeOnCurrentFile > this.stuckThreshold) {
                // Check if there's been minimal activity (indicating stuck)
                const recentActivities = this.activities.filter(a => 
                    now - a.timestamp < this.stuckThreshold
                );
                if (recentActivities.length < 5) { // Less than 5 activities in 5 minutes
                    this.transitionState('stuck');
                }
            }
        }
    }

    /**
     * Record an activity
     */
    recordActivity(type: 'typing' | 'file_change' | 'debugging' | 'idle', filePath?: string, lineNumber?: number) {
        const now = Date.now();

        // Update file time tracking
        if (filePath && filePath !== this.currentFile) {
            // Save time for previous file
            if (this.currentFile && this.fileStartTime > 0) {
                const duration = now - this.fileStartTime;
                const existing = this.fileTimeMap.get(this.currentFile) || 0;
                this.fileTimeMap.set(this.currentFile, existing + duration);
            }

            // Start tracking new file
            this.currentFile = filePath;
            this.fileStartTime = now;
        }

        // Track repetitive edits for stuck detection
        if (type === 'typing' && filePath && lineNumber !== undefined) {
            const key = `${filePath}:${lineNumber}`;
            const existing = this.editPatterns.get(key);
            
            if (existing) {
                existing.editCount++;
                existing.lastEditTime = now;
            } else {
                this.editPatterns.set(key, {
                    filePath,
                    lineNumber,
                    editCount: 1,
                    firstEditTime: now,
                    lastEditTime: now
                });
            }
            
            // Clean up old edit patterns (older than 10 minutes)
            for (const [k, pattern] of this.editPatterns.entries()) {
                if (now - pattern.lastEditTime > 10 * 60 * 1000) {
                    this.editPatterns.delete(k);
                }
            }
        }

        // Record activity
        this.activities.push({
            type,
            timestamp: now,
            filePath,
            duration: now - this.lastActivityTime,
            lineNumber
        });

        this.lastActivityTime = now;
        
        // Handle state transitions based on activity type
        if (type === 'typing' || type === 'file_change') {
            // Productive coding activity
            if (this.currentState !== 'productive') {
                // If transitioning from debugging, close the debug cycle
                if (this.currentState === 'debugging' && this.debugCycles.length > 0) {
                    const lastCycle = this.debugCycles[this.debugCycles.length - 1];
                    if (!lastCycle.endTime) {
                        lastCycle.endTime = now;
                    }
                }
                this.transitionState('productive');
            }
        } else if (type === 'debugging') {
            // Debugging activity - track debug cycle
            if (this.currentState !== 'debugging') {
                // Starting a new debug cycle
                this.debugCycles.push({
                    startTime: now
                });
                this.transitionState('debugging');
            }
        } else if (type === 'idle') {
            // Idle activity
            if (this.currentState !== 'idle') {
                // If transitioning from debugging, close the debug cycle
                if (this.currentState === 'debugging' && this.debugCycles.length > 0) {
                    const lastCycle = this.debugCycles[this.debugCycles.length - 1];
                    if (!lastCycle.endTime) {
                        lastCycle.endTime = now;
                    }
                }
                this.transitionState('idle');
            }
        }

        // Clean up old debug cycles (older than stuck threshold)
        this.debugCycles = this.debugCycles.filter(cycle => 
            now - cycle.startTime < this.stuckThreshold * 2
        );

        // Keep only last 1000 activities to prevent memory issues
        if (this.activities.length > 1000) {
            this.activities = this.activities.slice(-1000);
        }
    }
    
    /**
     * Record an intervention (signal shown to user)
     */
    recordIntervention() {
        this.interventions++;
    }
    
    /**
     * Record a learning moment (user accepted help)
     */
    recordLearningMoment() {
        this.learningMoments++;
    }

    /**
     * Check for time-waste patterns
     */
    private async checkForTimeWaste() {
        if (!this.sessionId) {
            return;
        }

        const now = Date.now();

        // Check if user is idle
        const timeSinceLastActivity = now - this.lastActivityTime;
        if (timeSinceLastActivity > this.idleThreshold) {
            this.recordActivity('idle');
            return; // Don't check for time waste during idle
        }

        // Check if enough time has passed since last signal
        if (now - this.lastSignalTime < this.signalCooldown) {
            return;
        }

        // Check for stuck patterns
        const stuckPattern = this.detectStuckPattern();
        if (stuckPattern) {
            // Calculate relevance score
            const relevanceScore = this.calculateRelevanceScore(stuckPattern);
            
            // Only show signal if relevance is high enough (>= 0.6)
            if (relevanceScore >= 0.6) {
                // User is stuck - trigger stuck detection alert
                await this.triggerStuckDetectionAlert(stuckPattern);
                return;
            } else {
                console.log(`Stuck pattern detected but relevance too low (${relevanceScore}): ${stuckPattern.type}`);
            }
        }

        // Check if user has been working on same file for too long
        if (this.currentFile && this.fileStartTime > 0) {
            const timeOnCurrentFile = now - this.fileStartTime;

            if (timeOnCurrentFile > this.signalThreshold) {
                // Analyze session for time-waste patterns
                const sessionData = this.getSessionData();
                
                if (sessionData) {
                    try {
                        const signals = await this.guardianAPI.analyzeSession(sessionData);

                        if (signals.length > 0) {
                            // Show the most important signal
                            const topSignal = signals[0];
                            this.signalUI.showSignal(topSignal);
                            this.lastSignalTime = now;
                        }
                    } catch (error) {
                        console.error('Failed to analyze session:', error);
                    }
                }
            }
        }
    }

    /**
     * Calculate relevance score for a stuck pattern (0-1, higher is more relevant)
     */
    private calculateRelevanceScore(stuckPattern: { type: string; details: any }): number {
        let score = 0.5; // Base score
        
        switch (stuckPattern.type) {
            case 'repetitive_edits':
                // High relevance if many repetitive edits
                const editCount = stuckPattern.details.repetitiveEdits;
                score = Math.min(1.0, 0.5 + (editCount / 20)); // Max at 20 edits
                break;
                
            case 'repetitive_actions':
                // High relevance if many actions in short time
                const actionCount = stuckPattern.details.actionCount;
                score = Math.min(1.0, 0.5 + (actionCount / 100)); // Max at 100 actions
                break;
                
            case 'minimal_progress':
                // Medium relevance - could be thinking time
                score = 0.6;
                break;
                
            case 'debugging_loop':
                // Very high relevance - clear sign of being stuck
                const cycles = stuckPattern.details.cycles;
                score = Math.min(1.0, 0.7 + (cycles / 10)); // Max at 10 cycles
                break;
                
            case 'context_switching':
                // High relevance if many file switches
                const fileChanges = stuckPattern.details.fileChanges;
                score = Math.min(1.0, 0.6 + (fileChanges / 30)); // Max at 30 switches
                break;
        }
        
        return score;
    }

    /**
     * Detect if user is stuck based on patterns
     * Returns stuck pattern details if detected, null otherwise
     */
    private detectStuckPattern(): { type: string; details: any } | null {
        const now = Date.now();

        // Pattern 1: Working on same file for extended period (10+ minutes)
        if (this.currentFile && this.fileStartTime > 0) {
            const timeOnCurrentFile = now - this.fileStartTime;
            
            if (timeOnCurrentFile > this.stuckThreshold) {
                // Check for repetitive edits on same lines
                const repetitiveEdits = this.countRepetitiveEdits();
                
                if (repetitiveEdits >= this.repetitiveEditThreshold) {
                    return {
                        type: 'repetitive_edits',
                        details: {
                            file: this.currentFile,
                            timeOnFile: timeOnCurrentFile,
                            repetitiveEdits,
                            duration: this.formatDuration(timeOnCurrentFile)
                        }
                    };
                }
                
                // Check for minimal progress (few activities)
                const recentActivities = this.activities.filter(a => 
                    now - a.timestamp < this.stuckThreshold
                );
                
                if (recentActivities.length < 10) {
                    return {
                        type: 'minimal_progress',
                        details: {
                            file: this.currentFile,
                            timeOnFile: timeOnCurrentFile,
                            activityCount: recentActivities.length,
                            duration: this.formatDuration(timeOnCurrentFile)
                        }
                    };
                }
            }
        }

        // Pattern 2: Repetitive actions (50+ typing/edit actions in 5 minutes)
        const recentTypingActivities = this.activities.filter(a => 
            a.type === 'typing' && now - a.timestamp < this.repetitiveActionsWindow
        );
        
        if (recentTypingActivities.length >= this.repetitiveActionsThreshold) {
            return {
                type: 'repetitive_actions',
                details: {
                    actionCount: recentTypingActivities.length,
                    duration: '5 minutes',
                    file: this.currentFile
                }
            };
        }

        // Pattern 3: Debugging loops (multiple debug start/stop cycles)
        const recentDebugCycles = this.debugCycles.filter(cycle => 
            now - cycle.startTime < this.stuckThreshold
        );
        
        if (recentDebugCycles.length >= this.debugCycleThreshold) {
            return {
                type: 'debugging_loop',
                details: {
                    cycles: recentDebugCycles.length,
                    duration: this.formatDuration(this.stuckThreshold)
                }
            };
        }

        // Pattern 4: Rapid file switching (context switching)
        const recentFileChanges = this.activities.filter(a => 
            a.type === 'file_change' && now - a.timestamp < 5 * 60 * 1000 // Last 5 minutes
        );
        
        if (recentFileChanges.length > 15) {
            return {
                type: 'context_switching',
                details: {
                    fileChanges: recentFileChanges.length,
                    duration: '5 minutes'
                }
            };
        }

        return null;
    }

    /**
     * Count repetitive edits to same lines
     */
    private countRepetitiveEdits(): number {
        let maxEdits = 0;
        
        for (const [key, pattern] of this.editPatterns.entries()) {
            if (pattern.editCount > maxEdits) {
                maxEdits = pattern.editCount;
            }
        }
        
        return maxEdits;
    }

    /**
     * Format duration in human-readable format
     */
    private formatDuration(ms: number): string {
        const minutes = Math.floor(ms / (60 * 1000));
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        
        if (hours > 0) {
            return `${hours}h ${remainingMinutes}m`;
        } else {
            return `${minutes}m`;
        }
    }

    /**
     * Trigger stuck detection alert via SignalUI
     */
    private async triggerStuckDetectionAlert(stuckPattern: { type: string; details: any }) {
        const now = Date.now();
        
        // Create stuck detection signal
        let message = '';
        let suggestion = '';
        
        switch (stuckPattern.type) {
            case 'repetitive_edits':
                message = `You've been working on ${stuckPattern.details.file} for ${stuckPattern.details.duration} with ${stuckPattern.details.repetitiveEdits} repetitive edits. Need help?`;
                suggestion = 'Click "Get AI Help" to get a context-aware explanation of your code and suggestions for moving forward.';
                break;
            case 'repetitive_actions':
                message = `You've made ${stuckPattern.details.actionCount} edits in ${stuckPattern.details.duration}. This might indicate you're stuck. Need help?`;
                suggestion = 'Get AI-powered assistance to understand the code better and find a solution.';
                break;
            case 'minimal_progress':
                message = `You've been on ${stuckPattern.details.file} for ${stuckPattern.details.duration} with minimal activity. Stuck on something?`;
                suggestion = 'Get AI-powered assistance to understand the code better and find a solution.';
                break;
            case 'debugging_loop':
                message = `You've started debugging ${stuckPattern.details.cycles} times in the last ${stuckPattern.details.duration}. Having trouble finding the issue?`;
                suggestion = 'Let AI help you analyze the problem and suggest debugging strategies.';
                break;
            case 'context_switching':
                message = `You've switched between ${stuckPattern.details.fileChanges} files in ${stuckPattern.details.duration}. Feeling overwhelmed?`;
                suggestion = 'Get AI help to understand the codebase structure and focus your efforts.';
                break;
        }
        
        const signal: ProgressiveSignal = {
            signal_id: `stuck_${now}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'time_waste_alert',
            severity: 'medium',
            message,
            suggestion,
            timestamp: new Date().toISOString(),
            intervention_timing: now - this.sessionStartTime
        };
        
        // Show signal with stuck detection context
        await this.signalUI.showStuckDetectionSignal(signal, stuckPattern);
        this.lastSignalTime = now;
        this.recordIntervention();
    }

    /**
     * Get current session data for backend
     */
    getSessionData(): SessionData | null {
        if (!this.sessionId) {
            return null;
        }

        // Update current state time before collecting data
        this.updateStateTime();

        const now = Date.now();
        const duration = now - this.sessionStartTime;

        // Count file changes
        const fileChanges = this.activities.filter(a => a.type === 'file_change').length;

        // Detect patterns
        const patterns = this.detectPatterns();

        return {
            sessionId: this.sessionId,
            startTime: this.sessionStartTime,
            endTime: now,
            duration_ms: duration,
            productive_time_ms: this.productiveTime,
            debugging_time_ms: this.debuggingTime,
            stuck_time_ms: this.stuckTime,
            idle_time_ms: this.idleTime,
            fileChanges,
            signals_received: this.interventions,
            signals_accepted: this.learningMoments,
            risks_detected: 0,
            risks_fixed: 0,
            patterns,
            timeWasted: this.stuckTime + this.idleTime
        };
    }

    /**
     * Get detailed session activity summary for retrospective
     */
    getDetailedSessionSummary(): {
        filesWorkedOn: Array<{ file: string; timeSpent: number; editCount: number }>;
        repetitivePatterns: Array<{ file: string; line: number; edits: number; description: string }>;
        functionChanges: Array<{ file: string; functionName: string; changeCount: number }>;
        stuckMoments: Array<{ file: string; duration: number; pattern: string }>;
        totalEdits: number;
        uniqueFilesCount: number;
        contextSwitches: number;
        debugSessions: number;
    } {
        const now = Date.now();

        // Files worked on with time and edit counts
        const fileEdits = new Map<string, number>();
        for (const activity of this.activities) {
            if (activity.filePath && (activity.type === 'typing' || activity.type === 'file_change')) {
                fileEdits.set(activity.filePath, (fileEdits.get(activity.filePath) || 0) + 1);
            }
        }

        const filesWorkedOn = Array.from(this.fileTimeMap.entries()).map(([file, timeSpent]) => ({
            file: file.replace(/\\/g, '/').split('/').slice(-3).join('/'), // Show last 3 path segments
            timeSpent,
            editCount: fileEdits.get(file) || 0
        })).sort((a, b) => b.timeSpent - a.timeSpent);

        // Repetitive patterns (editing same lines multiple times)
        const repetitivePatterns = Array.from(this.editPatterns.entries())
            .filter(([, p]) => p.editCount >= 3)
            .map(([, p]) => ({
                file: p.filePath.replace(/\\/g, '/').split('/').slice(-2).join('/'),
                line: p.lineNumber,
                edits: p.editCount,
                description: p.editCount >= 10
                    ? `Edited line ${p.lineNumber} ${p.editCount} times - may indicate you were stuck here`
                    : `Line ${p.lineNumber} edited ${p.editCount} times`
            }))
            .sort((a, b) => b.edits - a.edits)
            .slice(0, 10);

        // Function changes tracking (from file_change activities)
        const functionChanges: Array<{ file: string; functionName: string; changeCount: number }> = [];

        // Stuck moments
        const stuckMoments: Array<{ file: string; duration: number; pattern: string }> = [];
        // Check for periods where user was in 'stuck' state
        let stuckStart = 0;
        let stuckFile = '';
        for (const activity of this.activities) {
            if (activity.type === 'idle' && stuckStart === 0) {
                stuckStart = activity.timestamp;
                stuckFile = activity.filePath || 'unknown';
            } else if (activity.type !== 'idle' && stuckStart > 0) {
                const stuckDuration = activity.timestamp - stuckStart;
                if (stuckDuration > 60000) { // More than 1 minute
                    stuckMoments.push({
                        file: stuckFile.replace(/\\/g, '/').split('/').slice(-2).join('/'),
                        duration: stuckDuration,
                        pattern: stuckDuration > 300000 ? 'Long idle period' : 'Brief pause'
                    });
                }
                stuckStart = 0;
            }
        }

        // Context switches
        const contextSwitches = this.activities.filter(a => a.type === 'file_change').length;

        // Debug sessions
        const debugSessions = this.debugCycles.length;

        // Total edits
        const totalEdits = this.activities.filter(a => a.type === 'typing').length;

        return {
            filesWorkedOn,
            repetitivePatterns,
            functionChanges,
            stuckMoments,
            totalEdits,
            uniqueFilesCount: this.fileTimeMap.size,
            contextSwitches,
            debugSessions
        };
    }

    /**
     * Detect coding patterns
     */
    private detectPatterns(): any[] {
        const patterns: any[] = [];
        const now = Date.now();

        // Pattern 1: Repetitive file switching
        const recentActivities = this.activities.filter(a => now - a.timestamp < 10 * 60 * 1000);
        const fileChanges = recentActivities.filter(a => a.type === 'file_change');
        
        if (fileChanges.length > 10) {
            patterns.push({
                type: 'repetitive_switching',
                severity: 0.7,
                description: 'Frequent file switching detected',
                count: fileChanges.length
            });
        }

        // Pattern 2: Long time on single file
        if (this.currentFile && this.fileStartTime > 0) {
            const timeOnFile = now - this.fileStartTime;
            if (timeOnFile > this.signalThreshold) {
                patterns.push({
                    type: 'stuck_on_file',
                    severity: 0.8,
                    description: 'Extended time on single file',
                    duration: timeOnFile,
                    file: this.currentFile
                });
            }
        }

        // Pattern 3: Idle periods
        const idleActivities = recentActivities.filter(a => a.type === 'idle');
        if (idleActivities.length > 3) {
            patterns.push({
                type: 'frequent_idle',
                severity: 0.6,
                description: 'Multiple idle periods detected',
                count: idleActivities.length
            });
        }

        return patterns;
    }

    /**
     * Get productivity metrics
     */
    getProductivityMetrics() {
        if (!this.sessionId) {
            return null;
        }

        // Update current state time before calculating
        this.updateStateTime();
        
        const now = Date.now();
        const totalTime = now - this.sessionStartTime;

        // Calculate percentages
        const productivePercentage = totalTime > 0 ? (this.productiveTime / totalTime) * 100 : 0;
        const debuggingPercentage = totalTime > 0 ? (this.debuggingTime / totalTime) * 100 : 0;
        const stuckPercentage = totalTime > 0 ? (this.stuckTime / totalTime) * 100 : 0;
        const idlePercentage = totalTime > 0 ? (this.idleTime / totalTime) * 100 : 0;
        
        // Calculate overall productivity (productive + debugging time)
        const activeTime = this.productiveTime + this.debuggingTime;
        const productivity = totalTime > 0 ? (activeTime / totalTime) * 100 : 0;

        return {
            totalTime,
            productiveTime: this.productiveTime,
            debuggingTime: this.debuggingTime,
            stuckTime: this.stuckTime,
            idleTime: this.idleTime,
            productivePercentage: Math.round(productivePercentage),
            debuggingPercentage: Math.round(debuggingPercentage),
            stuckPercentage: Math.round(stuckPercentage),
            idlePercentage: Math.round(idlePercentage),
            productivity: Math.round(productivity),
            currentState: this.currentState,
            fileCount: this.fileTimeMap.size,
            activityCount: this.activities.length,
            interventions: this.interventions,
            learningMoments: this.learningMoments
        };
    }
    
    /**
     * Get current session duration formatted
     */
    getSessionDuration(): number {
        if (!this.sessionId) {
            return 0;
        }
        return Date.now() - this.sessionStartTime;
    }
    
    /**
     * Get formatted session duration string
     */
    getFormattedSessionDuration(): string {
        const duration = this.getSessionDuration();
        const hours = Math.floor(duration / (1000 * 60 * 60));
        const minutes = Math.floor((duration / (1000 * 60)) % 60);
        const seconds = Math.floor((duration / 1000) % 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds}s`;
        } else {
            return `${seconds}s`;
        }
    }
    
    /**
     * Get current activity state
     */
    getCurrentState(): ActivityState {
        return this.currentState;
    }
    
    /**
     * Check if session is active
     */
    isSessionActive(): boolean {
        return this.sessionId !== null;
    }

    /**
     * Get time spent per file
     */
    getFileTimeBreakdown(): Map<string, number> {
        return new Map(this.fileTimeMap);
    }

    /**
     * Pause the current session
     * Stops periodic checks but maintains session data
     */
    pauseSession() {
        if (!this.sessionId) {
            return;
        }

        // Update state time before pausing
        this.updateStateTime();

        // Clear intervals to stop periodic checks
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        
        if (this.stateCheckInterval) {
            clearInterval(this.stateCheckInterval);
            this.stateCheckInterval = null;
        }

        console.log(`Session paused: ${this.sessionId}`);
    }

    /**
     * Resume a paused session
     * Restarts periodic checks
     */
    resumeSession() {
        if (!this.sessionId) {
            return;
        }

        // Reset timing for resumed state
        this.stateStartTime = Date.now();
        this.lastActivityTime = Date.now();

        // Restart periodic checks (every 5 minutes)
        this.checkInterval = setInterval(() => {
            this.checkForTimeWaste();
        }, 300000); // Check every 5 minutes (300000ms)
        
        this.stateCheckInterval = setInterval(() => {
            this.checkStateTransition();
        }, 30000); // Check every 30 seconds

        console.log(`Session resumed: ${this.sessionId}`);
    }
}
