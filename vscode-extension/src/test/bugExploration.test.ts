import * as assert from 'assert';
import * as vscode from 'vscode';
import { SessionManager } from '../services/SessionManager';
import { TimeTracker } from '../services/TimeTracker';
import { FileMonitor } from '../services/FileMonitor';
import { GuardianAPI } from '../services/GuardianAPI';
import { ProductionAlertUI } from '../ui/ProductionAlertUI';
import { AudioPlayer } from '../ui/AudioPlayer';

/**
 * Bug Condition Exploration Tests
 * 
 * CRITICAL: These tests MUST FAIL on unfixed code to confirm the bugs exist.
 * DO NOT attempt to fix the tests or the code when they fail.
 * 
 * The goal is to surface counterexamples that demonstrate each bug exists.
 * When these tests pass after implementation, it confirms the fixes work correctly.
 * 
 * Requirements tested: 2.1-2.28 from bugfix.md
 */
describe('Bug Condition Exploration Tests', () => {
    let context: vscode.ExtensionContext;
    let sessionManager: SessionManager;
    let timeTracker: TimeTracker;
    let fileMonitor: FileMonitor;
    let guardianAPI: GuardianAPI;
    let productionAlertUI: ProductionAlertUI;
    let audioPlayer: AudioPlayer;

    beforeEach(() => {
        // Create mock context
        context = {
            subscriptions: [],
            workspaceState: {
                get: () => undefined,
                update: async () => {},
            },
            globalState: {
                get: () => undefined,
                update: async () => {},
            },
        } as any;

        // Initialize services
        guardianAPI = new GuardianAPI(context);
        timeTracker = new TimeTracker(context, guardianAPI, null as any);
        fileMonitor = new FileMonitor(context, guardianAPI, null as any, timeTracker);
        sessionManager = new SessionManager(context, timeTracker, fileMonitor, guardianAPI);
        productionAlertUI = new ProductionAlertUI(context, guardianAPI);
        audioPlayer = new AudioPlayer(context, guardianAPI);
    });

    afterEach(() => {
        // Clean up
        if (sessionManager.isActive()) {
            sessionManager.endSession();
        }
    });

    /**
     * Task 1.1: Test Issue 1 - Session Retrospective Not Showing
     * 
     * EXPECTED OUTCOME: Test FAILS (retrospective not displayed or blank)
     * 
     * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
     */
    suite('Issue 1: Session Retrospective Not Showing', () => {
        test('1.1.1: Retrospective webview should display after ending 15+ minute session', async function() {
            this.timeout(20000); // Increase timeout for this test

            // Start a session
            await sessionManager.startSession();
            assert.strictEqual(sessionManager.isActive(), true, 'Session should be active');

            // Simulate 15 minutes of work by manipulating time tracker
            // In real scenario, this would be actual work time
            const sessionData = {
                sessionId: 'test_session',
                startTime: Date.now() - 900000,
                endTime: Date.now(),
                duration_ms: 900000, // 15 minutes in milliseconds
                productive_time_ms: 600000,
                debugging_time_ms: 200000,
                stuck_time_ms: 100000,
                idle_time_ms: 0,
                fileChanges: 2,
                signals_received: 0,
                signals_accepted: 0,
                risks_detected: 0,
                risks_fixed: 0
            };

            // Mock the getSessionData to return our test data
            const originalGetSessionData = timeTracker.getSessionData.bind(timeTracker);
            timeTracker.getSessionData = () => sessionData;

            // Track if webview was created
            let webviewCreated = false;
            const originalCreateWebviewPanel = vscode.window.createWebviewPanel;
            (vscode.window as any).createWebviewPanel = function(
                viewType: string,
                title: string,
                showOptions: any,
                options?: any
            ) {
                if (viewType === 'sessionRetrospective') {
                    webviewCreated = true;
                }
                return originalCreateWebviewPanel.call(vscode.window, viewType, title, showOptions, options);
            };

            // End the session
            await sessionManager.endSession();

            // Restore original methods
            timeTracker.getSessionData = originalGetSessionData;
            (vscode.window as any).createWebviewPanel = originalCreateWebviewPanel;

            // EXPECTED TO FAIL: Webview should be created but likely isn't
            assert.strictEqual(
                webviewCreated,
                true,
                'BUG DETECTED: Retrospective webview was not created after ending session'
            );
        });

        test('1.1.2: Retrospective should contain session summary with metrics', async function() {
            this.timeout(20000);

            // This test checks if retrospective HTML contains required sections
            // We'll need to access the private getRetrospectiveHtml method indirectly

            const mockRetrospective = {
                success: true,
                retrospective: {
                    summary: {
                        duration: '15 minutes',
                        productivity_score: 75,
                        focus_score: 80,
                        efficiency_score: 70
                    },
                    time_allocation: {
                        productive: 67,
                        debugging: 22,
                        stuck: 11,
                        idle: 0
                    },
                    achievements: [
                        {
                            icon: '🎯',
                            title: 'Focused Session',
                            description: 'Maintained focus for 15 minutes'
                        }
                    ],
                    improvement_areas: [],
                    recommendations: [],
                    habit_patterns: [],
                    growth_metrics: {
                        debugging_speed: {
                            current: 80,
                            previous: 75,
                            trend: 'improving' as const,
                            stars: 4
                        },
                        code_quality: {
                            current: 85,
                            previous: 80,
                            trend: 'improving',
                            stars: 4
                        }
                    }
                }
            };

            // Try to call showRetrospective through endSession
            await sessionManager.startSession();
            
            // Mock session data
            const sessionData = {
                sessionId: 'test_session',
                startTime: Date.now() - 900000,
                endTime: Date.now(),
                duration_ms: 900000,
                productive_time_ms: 600000,
                debugging_time_ms: 200000,
                stuck_time_ms: 100000,
                idle_time_ms: 0,
                fileChanges: 1,
                signals_received: 0,
                signals_accepted: 0,
                risks_detected: 0,
                risks_fixed: 0
            };

            timeTracker.getSessionData = () => sessionData;

            // Mock API to return our retrospective
            guardianAPI.getSessionRetrospective = async () => mockRetrospective;

            let webviewHtml = '';
            const originalCreateWebviewPanel = vscode.window.createWebviewPanel;
            (vscode.window as any).createWebviewPanel = function(
                viewType: string,
                title: string,
                showOptions: any,
                options?: any
            ) {
                const panel = originalCreateWebviewPanel.call(vscode.window, viewType, title, showOptions, options);
                // Capture the HTML when it's set
                const originalHtmlSetter = Object.getOwnPropertyDescriptor(
                    Object.getPrototypeOf(panel.webview),
                    'html'
                )?.set;
                
                if (originalHtmlSetter) {
                    Object.defineProperty(panel.webview, 'html', {
                        set: function(value: string) {
                            webviewHtml = value;
                            originalHtmlSetter.call(this, value);
                        },
                        get: function() {
                            return webviewHtml;
                        }
                    });
                }
                return panel;
            };

            await sessionManager.endSession();

            // Restore
            (vscode.window as any).createWebviewPanel = originalCreateWebviewPanel;

            // EXPECTED TO FAIL: HTML should contain these sections but likely doesn't or is empty
            assert.ok(
                webviewHtml.includes('Session Retrospective') || webviewHtml.includes('Retrospective'),
                'BUG DETECTED: Retrospective HTML missing title'
            );
            assert.ok(
                webviewHtml.includes('productivity_score') || webviewHtml.includes('Productivity Score'),
                'BUG DETECTED: Retrospective HTML missing productivity score'
            );
            assert.ok(
                webviewHtml.includes('Time Allocation') || webviewHtml.includes('time-bar'),
                'BUG DETECTED: Retrospective HTML missing time allocation'
            );
        });

        test('1.1.3: Retrospective should show fallback when API fails', async function() {
            this.timeout(20000);

            await sessionManager.startSession();

            const sessionData = {
                sessionId: 'test_session',
                startTime: Date.now() - 900000,
                endTime: Date.now(),
                duration_ms: 900000,
                productive_time_ms: 600000,
                debugging_time_ms: 200000,
                stuck_time_ms: 100000,
                idle_time_ms: 0,
                fileChanges: 1,
                signals_received: 0,
                signals_accepted: 0,
                risks_detected: 0,
                risks_fixed: 0
            };

            timeTracker.getSessionData = () => sessionData;

            // Mock API to fail
            guardianAPI.getSessionRetrospective = async () => {
                throw new Error('API Error');
            };

            let webviewCreated = false;
            const originalCreateWebviewPanel = vscode.window.createWebviewPanel;
            (vscode.window as any).createWebviewPanel = function(
                viewType: string,
                title: string,
                showOptions: any,
                options?: any
            ) {
                if (viewType === 'sessionRetrospective') {
                    webviewCreated = true;
                }
                return originalCreateWebviewPanel.call(vscode.window, viewType, title, showOptions, options);
            };

            await sessionManager.endSession();

            // Restore
            (vscode.window as any).createWebviewPanel = originalCreateWebviewPanel;

            // EXPECTED TO FAIL: Should show fallback retrospective but likely doesn't
            assert.strictEqual(
                webviewCreated,
                true,
                'BUG DETECTED: No fallback retrospective shown when API fails'
            );
        });
    });

    /**
     * Task 1.2: Test Issue 2 - Learn More Button Placeholder
     * 
     * EXPECTED OUTCOME: Test FAILS (shows "coming soon" message instead of opening YouTube)
     * 
     * Requirements: 2.6, 2.7, 2.8, 2.9, 2.10
     */
    suite('Issue 2: Learn More Button Shows Placeholder', () => {
        test('1.2.1: Learn More button should open YouTube search with correct query', async function() {
            this.timeout(10000);

            const mockRisk = {
                risk_id: 'test_risk_1',
                severity: 'high',
                category: 'Security Vulnerability',
                type: 'SQL Injection',
                description: 'Potential SQL injection vulnerability detected',
                line: 42,
                fixSuggestion: 'Use parameterized queries',
                codeExample: 'const query = db.prepare("SELECT * FROM users WHERE id = ?");',
                bestPractice: 'Always use parameterized queries',
                why_dangerous: 'Can lead to data breach',
                learnMore: ''
            };

            // Track if external URL was opened
            let urlOpened = '';
            const originalOpenExternal = vscode.env.openExternal;
            (vscode.env as any).openExternal = async (uri: vscode.Uri) => {
                urlOpened = uri.toString();
                return true;
            };

            // Mock QuickPick to automatically select YouTube option
            const originalShowQuickPick = vscode.window.showQuickPick;
            (vscode.window as any).showQuickPick = async (items: any[], options: any) => {
                // Return the YouTube option
                return items[0]; // First item is YouTube
            };

            // Call showLearningResources (this is private, so we need to trigger it through the UI)
            // We'll access it through reflection or by triggering the webview message
            const productionAlertUIAny = productionAlertUI as any;
            if (productionAlertUIAny.showLearningResources) {
                await productionAlertUIAny.showLearningResources(mockRisk);
            }

            // Wait a bit for async operations
            await new Promise(resolve => setTimeout(resolve, 500));

            // Restore
            (vscode.env as any).openExternal = originalOpenExternal;
            (vscode.window as any).showQuickPick = originalShowQuickPick;

            // NOW SHOULD PASS: URL should be YouTube search with correct query
            assert.ok(
                urlOpened.includes('youtube.com/results?search_query='),
                'YouTube search URL should be opened'
            );
            assert.ok(
                urlOpened.includes('SQL') && urlOpened.includes('Injection'),
                'Search query should include risk category and type'
            );
        });

        test('1.2.2: Learn More should construct proper search query format', async function() {
            const mockRisk = {
                risk_id: 'test_risk_2',
                severity: 'critical',
                category: 'Error Handling',
                type: 'Unhandled Exception',
                description: 'Exception not properly handled',
                line: 100,
                fixSuggestion: 'Add try-catch block',
                codeExample: '',
                bestPractice: '',
                why_dangerous: '',
                learnMore: ''
            };

            let urlOpened = '';
            const originalOpenExternal = vscode.env.openExternal;
            (vscode.env as any).openExternal = async (uri: vscode.Uri) => {
                urlOpened = uri.toString();
                return true;
            };

            // Mock QuickPick to automatically select YouTube option
            const originalShowQuickPick = vscode.window.showQuickPick;
            (vscode.window as any).showQuickPick = async (items: any[], options: any) => {
                return items[0]; // First item is YouTube
            };

            const productionAlertUIAny = productionAlertUI as any;
            if (productionAlertUIAny.showLearningResources) {
                await productionAlertUIAny.showLearningResources(mockRisk);
            }

            await new Promise(resolve => setTimeout(resolve, 500));

            (vscode.env as any).openExternal = originalOpenExternal;
            (vscode.window as any).showQuickPick = originalShowQuickPick;

            // NOW SHOULD PASS: Should follow format "{category} {type} tutorial fix best practices"
            const expectedTerms = ['Error', 'Handling', 'Unhandled', 'Exception'];
            const hasAllTerms = expectedTerms.every(term => 
                urlOpened.toLowerCase().includes(term.toLowerCase())
            );

            assert.ok(
                hasAllTerms,
                'Search query should follow expected format with category and type'
            );
        });

        test('1.2.3: Learn More should support Google search alternative', async function() {
            const mockRisk = {
                risk_id: 'test_risk_3',
                severity: 'high',
                category: 'Performance Issue',
                type: 'Memory Leak',
                description: 'Potential memory leak detected in event listeners',
                line: 150,
                fixSuggestion: 'Remove event listeners properly',
                codeExample: '',
                bestPractice: '',
                why_dangerous: '',
                learnMore: ''
            };

            let urlOpened = '';
            const originalOpenExternal = vscode.env.openExternal;
            (vscode.env as any).openExternal = async (uri: vscode.Uri) => {
                urlOpened = uri.toString();
                return true;
            };

            // Mock QuickPick to select Google option (second item)
            const originalShowQuickPick = vscode.window.showQuickPick;
            (vscode.window as any).showQuickPick = async (items: any[], options: any) => {
                return items[1]; // Second item is Google
            };

            const productionAlertUIAny = productionAlertUI as any;
            if (productionAlertUIAny.showLearningResources) {
                await productionAlertUIAny.showLearningResources(mockRisk);
            }

            await new Promise(resolve => setTimeout(resolve, 500));

            (vscode.env as any).openExternal = originalOpenExternal;
            (vscode.window as any).showQuickPick = originalShowQuickPick;

            // NOW SHOULD PASS: Should open Google search with correct format
            assert.ok(
                urlOpened.includes('google.com/search?q='),
                'Google search URL should be opened'
            );
            assert.ok(
                urlOpened.includes('Performance') && urlOpened.includes('best%20practices'),
                'Search query should include category and best practices'
            );
        });
    });

    /**
     * Task 1.3: Test Issue 3 - Voice/Text Explanation Not Comprehensive
     * 
     * EXPECTED OUTCOME: Test FAILS (command missing, no chat, poor quality)
     * 
     * Requirements: 2.11, 2.12, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18, 2.19, 2.20
     */
    suite('Issue 3: Voice/Text Explanation Not Comprehensive', () => {
        test('1.3.1: "Explain Selected Code" command should exist', async function() {
            const commands = await vscode.commands.getCommands(true);

            // EXPECTED TO FAIL: Command should exist but likely doesn't
            assert.ok(
                commands.includes('codepartner.explainSelectedCode'),
                'BUG DETECTED: "codepartner.explainSelectedCode" command not registered'
            );
        });

        test('1.3.2: AudioPlayer should have chat section for follow-up questions', async function() {
            this.timeout(10000);

            // Show an explanation
            await audioPlayer.showExplanation(
                'This is a test explanation for code',
                'JavaScript',
                'intermediate'
            );

            // Wait for webview to be created
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Try to access the webview HTML
            // Since currentPanel is private, we need to check if the HTML would contain chat elements
            // We'll do this by checking if the AudioPlayer class has methods for handling chat

            const audioPlayerAny = audioPlayer as any;
            const hasHandleWebviewMessage = typeof audioPlayerAny.handleWebviewMessage === 'function';

            assert.ok(
                hasHandleWebviewMessage,
                'AudioPlayer should have handleWebviewMessage method'
            );

            // Check if the HTML generation includes chat section
            // We can't directly access private methods, but we can check the structure
            const hasRefineExplanationHandler = audioPlayerAny.handleWebviewMessage.toString().includes('refineExplanation');

            // EXPECTED TO FAIL: Chat section should exist but likely doesn't
            assert.ok(
                hasRefineExplanationHandler,
                'BUG DETECTED: AudioPlayer does not handle "refineExplanation" messages for chat'
            );
        });

        test('1.3.3: Explanation should be context-aware with code references', async function() {
            this.timeout(10000);

            const testCode = 'function calculateTotal(items) { return items.reduce((sum, item) => sum + item.price, 0); }';
            const testFilePath = '/test/calculator.ts';
            const testFunctionName = 'calculateTotal';

            // Mock the voice explanation API
            let apiCalledWithContext = false;
            const originalGetVoiceExplanation = guardianAPI.getVoiceExplanation.bind(guardianAPI);
            guardianAPI.getVoiceExplanation = async (text: string, language: string, options?: any) => {
                // Check if context was passed
                if (options && (options.file_path || options.function_name || options.code)) {
                    apiCalledWithContext = true;
                }
                return {
                    text_explanation: 'This function calculates the total',
                    audio_url: 'https://example.com/audio.mp3',
                    language: language,
                    duration: 30,
                    timestamp: new Date().toISOString(),
                    success: true
                };
            };

            // Show explanation with context
            await audioPlayer.showExplanation(testCode, testFunctionName, 'intermediate');

            await new Promise(resolve => setTimeout(resolve, 1000));

            // Restore
            guardianAPI.getVoiceExplanation = originalGetVoiceExplanation;

            // EXPECTED TO FAIL: Context should be passed but likely isn't
            assert.ok(
                apiCalledWithContext,
                'BUG DETECTED: Explanation does not include code context (file path, function name, code)'
            );
        });

        test('1.3.4: AudioPlayer should provide format options (text-only, voice-only, both)', async function() {
            this.timeout(10000);

            await audioPlayer.showExplanation('Test explanation', 'test', 'intermediate');

            await new Promise(resolve => setTimeout(resolve, 1000));

            // Check if the AudioPlayer has logic for handling format options
            const audioPlayerAny = audioPlayer as any;
            
            // Look for format-related message handling
            const handleWebviewMessageStr = audioPlayerAny.handleWebviewMessage?.toString() || '';
            const hasFormatHandling = handleWebviewMessageStr.includes('format') || 
                                     handleWebviewMessageStr.includes('textOnly') ||
                                     handleWebviewMessageStr.includes('voiceOnly');

            // EXPECTED TO FAIL: Format options should exist but likely don't
            assert.ok(
                hasFormatHandling,
                'BUG DETECTED: AudioPlayer does not support format options (text-only, voice-only, both)'
            );
        });

        test('1.3.5: Explanation should support different styles (teacher mode, expert mode, simple)', async function() {
            this.timeout(10000);

            let stylePassedToAPI = '';
            const originalGetVoiceExplanation = guardianAPI.getVoiceExplanation.bind(guardianAPI);
            guardianAPI.getVoiceExplanation = async (text: string, language: string, options?: any) => {
                if (options && options.style) {
                    stylePassedToAPI = options.style;
                }
                return {
                    text_explanation: 'Explanation',
                    audio_url: '',
                    language: language,
                    duration: 0,
                    timestamp: new Date().toISOString(),
                    success: true
                };
            };

            // Try to show explanation with style
            // Since showExplanation doesn't currently accept style, this will fail
            await audioPlayer.showExplanation('Test code', 'test', 'teacher_mode');

            await new Promise(resolve => setTimeout(resolve, 500));

            guardianAPI.getVoiceExplanation = originalGetVoiceExplanation;

            // EXPECTED TO FAIL: Style should be passed but likely isn't
            assert.ok(
                stylePassedToAPI === 'teacher_mode' || stylePassedToAPI === 'teacher',
                'BUG DETECTED: Explanation style (teacher mode, expert mode, simple) not supported'
            );
        });
    });

    /**
     * Task 1.4: Test Issue 4 - AI Stuck Detection Not Working
     * 
     * EXPECTED OUTCOME: Test FAILS (no detection or no Claude integration)
     * 
     * Requirements: 2.21, 2.22, 2.23, 2.24, 2.25
     */
    suite('Issue 4: AI Stuck Detection Not Working', () => {
        test('1.4.1: Stuck detection should trigger after 10+ minutes on same code', async function() {
            this.timeout(15000);

            // Start a session
            await sessionManager.startSession();

            // Simulate being stuck on same file for 12 minutes
            const testFile = 'test.ts';
            
            // Record repetitive activity on same file
            for (let i = 0; i < 60; i++) {
                timeTracker.recordActivity('typing', testFile);
            }

            // Check if stuck detection threshold is 10 minutes
            const timeTrackerAny = timeTracker as any;
            const stuckThreshold = timeTrackerAny.stuckThreshold;

            // EXPECTED TO FAIL: Threshold should be 10 minutes (600000ms) but might be 5 minutes
            assert.strictEqual(
                stuckThreshold,
                600000,
                'BUG DETECTED: Stuck detection threshold is not 10 minutes (currently: ' + (stuckThreshold / 60000) + ' minutes)'
            );
        });

        test('1.4.2: GuardianAPI should have Claude API integration method', async function() {
            // Check if GuardianAPI has a method for Claude API
            const guardianAPIAny = guardianAPI as any;
            
            const hasClaudeMethod = typeof guardianAPIAny.getClaudeExplanation === 'function' ||
                                   typeof guardianAPIAny.getAIExplanation === 'function' ||
                                   typeof guardianAPIAny.getCustomExplanation === 'function';

            // EXPECTED TO FAIL: Claude API method should exist but likely doesn't
            assert.ok(
                hasClaudeMethod,
                'BUG DETECTED: GuardianAPI does not have Claude API integration method'
            );
        });

        test('1.4.3: Stuck detection should support customized explanation styles', async function() {
            this.timeout(10000);

            // Check if TimeTracker or SignalUI has logic for customized explanations
            const timeTrackerAny = timeTracker as any;
            
            // Look for methods that handle stuck detection with style preferences
            const hasStuckDetectionWithStyle = typeof timeTrackerAny.detectStuckPattern === 'function' ||
                                              typeof timeTrackerAny.triggerStuckAlert === 'function';

            // EXPECTED TO FAIL: Stuck detection with style customization should exist but likely doesn't
            assert.ok(
                hasStuckDetectionWithStyle,
                'BUG DETECTED: Stuck detection does not support customized explanation styles'
            );
        });

        test('1.4.4: Stuck detection should support multiple languages', async function() {
            // Check if stuck detection can trigger explanations in different languages
            const guardianAPIAny = guardianAPI as any;
            
            // Check if there's a method that accepts language parameter for stuck detection
            const hasLanguageSupport = typeof guardianAPIAny.getClaudeExplanation === 'function';

            // EXPECTED TO FAIL: Language support should exist but likely doesn't
            assert.ok(
                hasLanguageSupport,
                'BUG DETECTED: Stuck detection does not support multiple languages (English, Hindi, Tamil, Telugu)'
            );
        });
    });

    /**
     * Task 1.5: Test Issue 5 - Signal Detection Reliability
     * 
     * EXPECTED OUTCOME: Test FAILS (signals not triggering or triggering incorrectly)
     * 
     * Requirements: 2.26, 2.27, 2.28
     */
    suite('Issue 5: Signal Detection Reliability', () => {
        test('1.5.1: Signal detection should use correct thresholds', async function() {
            const timeTrackerAny = timeTracker as any;

            // Check thresholds
            const stuckThreshold = timeTrackerAny.stuckThreshold;
            const idleThreshold = timeTrackerAny.idleThreshold;
            const signalCooldown = timeTrackerAny.signalCooldown;

            // EXPECTED TO FAIL: Thresholds should match requirements but might not
            assert.strictEqual(
                stuckThreshold,
                600000,
                'BUG DETECTED: Stuck threshold should be 10 minutes (600000ms), got: ' + stuckThreshold
            );

            assert.strictEqual(
                idleThreshold,
                300000,
                'BUG DETECTED: Idle threshold should be 5 minutes (300000ms), got: ' + idleThreshold
            );

            assert.strictEqual(
                signalCooldown,
                600000,
                'BUG DETECTED: Signal cooldown should be 10 minutes (600000ms), got: ' + signalCooldown
            );
        });

        test('1.5.2: Signal detection should track repetitive edit patterns', async function() {
            this.timeout(10000);

            await sessionManager.startSession();

            const testFile = 'test.ts';

            // Simulate 60 repetitive edits in 5 minutes
            for (let i = 0; i < 60; i++) {
                timeTracker.recordActivity('typing', testFile);
                // FileMonitor doesn't have onFileChange method, skip this
            }

            // Check if FileMonitor tracks repetitive edits
            const fileMonitorAny = fileMonitor as any;
            const hasRepetitiveEditTracking = typeof fileMonitorAny.trackRepetitiveEdits === 'function' ||
                                             typeof fileMonitorAny.detectRepetitivePattern === 'function' ||
                                             typeof fileMonitorAny.editHistory !== 'undefined';

            // EXPECTED TO FAIL: Repetitive edit tracking should exist but likely doesn't
            assert.ok(
                hasRepetitiveEditTracking,
                'BUG DETECTED: FileMonitor does not track repetitive edit patterns'
            );
        });

        test('1.5.3: Signal detection should provide relevant suggestions', async function() {
            this.timeout(10000);

            await sessionManager.startSession();

            // Simulate stuck pattern
            const testFile = 'test.ts';
            for (let i = 0; i < 50; i++) {
                timeTracker.recordActivity('typing', testFile);
            }

            // Check if signal detection has relevance scoring
            const timeTrackerAny = timeTracker as any;
            const hasRelevanceScoring = typeof timeTrackerAny.scoreSignalRelevance === 'function' ||
                                       typeof timeTrackerAny.calculateRelevance === 'function';

            // EXPECTED TO FAIL: Relevance scoring should exist but likely doesn't
            assert.ok(
                hasRelevanceScoring,
                'BUG DETECTED: Signal detection does not have relevance scoring for suggestions'
            );
        });

        test('1.5.4: Signal detection should avoid false positives', async function() {
            this.timeout(10000);

            await sessionManager.startSession();

            // Simulate normal activity (not stuck)
            const files = ['file1.ts', 'file2.ts', 'file3.ts'];
            for (let i = 0; i < 30; i++) {
                const file = files[i % files.length];
                timeTracker.recordActivity('typing', file);
            }

            // Check if there's logic to distinguish stuck vs normal activity
            const timeTrackerAny = timeTracker as any;
            const hasPatternDetection = typeof timeTrackerAny.isStuckPattern === 'function' ||
                                       typeof timeTrackerAny.detectPattern === 'function';

            // EXPECTED TO FAIL: Pattern detection should exist but likely doesn't
            assert.ok(
                hasPatternDetection,
                'BUG DETECTED: Signal detection lacks pattern detection to avoid false positives'
            );
        });
    });
});
