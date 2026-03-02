/**
 * Context Builder Service
 * 
 * Builds comprehensive context for AI explanations by gathering:
 * - Code context (selected, surrounding, file info)
 * - User interaction context (question, answer, mode)
 * - Codebase patterns (from Context Analyzer)
 * - History (recent explanations)
 */

import * as vscode from 'vscode';
import { GuardianAPI } from './GuardianAPI';
import { ExplanationContext } from './PromptTemplates';

export interface ContextBuilderParams {
    question?: string;
    userAnswer?: string;
    correctAnswer?: string;
    codeBlock?: string;
    editor?: vscode.TextEditor;
    mode?: 'teacher' | 'expert' | 'simple';
    expectedBehavior?: string;
    actualBehavior?: string;
}

export class ContextBuilder {
    private guardianAPI: GuardianAPI;
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext, guardianAPI: GuardianAPI) {
        this.context = context;
        this.guardianAPI = guardianAPI;
    }

    /**
     * Build comprehensive context for explanation
     */
    async buildContext(params: ContextBuilderParams): Promise<ExplanationContext> {
        const editor = params.editor || vscode.window.activeTextEditor;
        
        if (!editor) {
            throw new Error('No active editor');
        }

        // Get code block (selected or current function)
        const codeBlock = params.codeBlock || await this.getCodeBlock(editor);
        
        // Get surrounding code for context
        const surroundingCode = await this.getSurroundingCode(editor, 50);
        
        // Get file information
        const filePath = editor.document.uri.fsPath;
        const fileName = filePath.split(/[\\/]/).pop() || 'unknown';
        const language = editor.document.languageId;
        
        // Detect function name
        const functionName = await this.detectFunctionName(editor);
        
        // Get line numbers
        const lineNumbers = this.getLineNumbers(editor.selection);
        
        // Get mode (default to teacher)
        const mode = params.mode || this.getSavedMode();
        
        // Build context object
        const explanationContext: ExplanationContext = {
            question: params.question,
            userCode: params.userAnswer,
            correctCode: params.correctAnswer,
            codeBlock: codeBlock,
            surroundingCode: surroundingCode,
            filePath: fileName,
            functionName: functionName,
            lineNumbers: lineNumbers,
            language: language,
            mode: mode,
            expectedBehavior: params.expectedBehavior,
            actualBehavior: params.actualBehavior
        };

        return explanationContext;
    }

    /**
     * Get code block (selected text or current function)
     */
    private async getCodeBlock(editor: vscode.TextEditor): Promise<string> {
        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        
        if (selectedText && selectedText.trim().length > 0) {
            return selectedText;
        }
        
        // If no selection, try to get current function
        return await this.getCurrentFunction(editor);
    }

    /**
     * Get current function containing cursor
     */
    private async getCurrentFunction(editor: vscode.TextEditor): Promise<string> {
        const position = editor.selection.active;
        const document = editor.document;
        
        // Try to use VS Code's symbol provider
        try {
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider',
                document.uri
            );
            
            if (symbols) {
                const containingSymbol = this.findContainingSymbol(symbols, position);
                if (containingSymbol) {
                    return document.getText(containingSymbol.range);
                }
            }
        } catch (error) {
            console.error('Failed to get symbols:', error);
        }
        
        // Fallback: get current line
        return document.lineAt(position.line).text;
    }

    /**
     * Find symbol containing the given position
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
                // Return this symbol if it's a function or method
                if (
                    symbol.kind === vscode.SymbolKind.Function ||
                    symbol.kind === vscode.SymbolKind.Method ||
                    symbol.kind === vscode.SymbolKind.Constructor
                ) {
                    return symbol;
                }
            }
        }
        return null;
    }

    /**
     * Find symbol containing the given position, along with its parent
     */
    private findContainingSymbolWithParent(
        symbols: vscode.DocumentSymbol[],
        position: vscode.Position,
        parent: vscode.DocumentSymbol | null = null
    ): { symbol: vscode.DocumentSymbol; parent: vscode.DocumentSymbol | null } | null {
        for (const symbol of symbols) {
            if (symbol.range.contains(position)) {
                // Check children first (more specific)
                if (symbol.children && symbol.children.length > 0) {
                    const childResult = this.findContainingSymbolWithParent(symbol.children, position, symbol);
                    if (childResult) {
                        return childResult;
                    }
                }
                // Return this symbol if it's a function or method
                if (
                    symbol.kind === vscode.SymbolKind.Function ||
                    symbol.kind === vscode.SymbolKind.Method ||
                    symbol.kind === vscode.SymbolKind.Constructor
                ) {
                    return { symbol, parent };
                }
            }
        }
        return null;
    }

    /**
     * Get surrounding code (N lines above and below)
     */
    private async getSurroundingCode(editor: vscode.TextEditor, lines: number): Promise<string> {
        const selection = editor.selection;
        const document = editor.document;
        
        const startLine = Math.max(0, selection.start.line - lines);
        const endLine = Math.min(document.lineCount - 1, selection.end.line + lines);
        
        const range = new vscode.Range(
            startLine,
            0,
            endLine,
            document.lineAt(endLine).text.length
        );
        
        return document.getText(range);
    }

    /**
     * Detect function name containing cursor
     */
    private async detectFunctionName(editor: vscode.TextEditor): Promise<string> {
        const position = editor.selection.active;
        const document = editor.document;
        
        // Try to use VS Code's symbol provider
        try {
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider',
                document.uri
            );
            
            if (symbols) {
                const result = this.findContainingSymbolWithParent(symbols, position);
                if (result) {
                    // If the symbol is a method/constructor inside a class, return ClassName.methodName
                    if (result.parent && result.parent.kind === vscode.SymbolKind.Class) {
                        return `${result.parent.name}.${result.symbol.name}`;
                    }
                    // If it's a nested function, return the innermost function name
                    return result.symbol.name;
                }
            }
        } catch (error) {
            console.error('Failed to detect function name:', error);
        }
        
        // Fallback: simple regex-based detection
        const lines = document.getText().split('\n');
        for (let i = position.line; i >= 0; i--) {
            const line = lines[i];
            
            // Match function declarations (not variable declarations)
            // JavaScript/TypeScript: function name() or async function name()
            const functionMatch = line.match(/^\s*(?:async\s+)?function\s+(\w+)/);
            if (functionMatch) {
                return functionMatch[1];
            }
            
            // Python: def name()
            const pythonMatch = line.match(/^\s*def\s+(\w+)/);
            if (pythonMatch) {
                return pythonMatch[1];
            }
            
            // Rust: fn name() or async fn name()
            const rustMatch = line.match(/^\s*(?:async\s+)?fn\s+(\w+)/);
            if (rustMatch) {
                return rustMatch[1];
            }
            
            // Go: func name()
            const goMatch = line.match(/^\s*func\s+(\w+)/);
            if (goMatch) {
                return goMatch[1];
            }
            
            // Arrow functions: const name = () => or const name = async () =>
            const arrowMatch = line.match(/^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/);
            if (arrowMatch) {
                return arrowMatch[1];
            }
            
            // Class methods (Java, C++, C#, TypeScript)
            // Match: [public/private/protected] [static] [async] [returnType] methodName(
            const methodMatch = line.match(/^\s*(?:public|private|protected)?\s*(?:static)?\s*(?:async)?\s*(?:\w+\s+)?(\w+)\s*\([^)]*\)\s*[{:]/);
            if (methodMatch && !line.includes('if') && !line.includes('while') && !line.includes('for') && !line.includes('switch')) {
                return methodMatch[1];
            }
        }
        
        return 'unknown';
    }

    /**
     * Get line numbers from selection
     */
    private getLineNumbers(selection: vscode.Selection): { start: number; end: number } {
        return {
            start: selection.start.line + 1, // 1-indexed for display
            end: selection.end.line + 1
        };
    }

    /**
     * Get saved mode preference
     */
    private getSavedMode(): 'teacher' | 'expert' | 'simple' {
        const savedMode = this.context.globalState.get<string>('preferredStyle');
        if (savedMode && this.isValidMode(savedMode)) {
            return savedMode as any;
        }
        return 'teacher'; // default
    }

    /**
     * Validate mode
     */
    private isValidMode(mode: string): boolean {
        return ['teacher', 'expert', 'simple'].includes(mode);
    }

    /**
     * Get codebase patterns from Context Analyzer
     */
    async getCodebasePatterns(): Promise<any> {
        try {
            // Get project ID (workspace folder name)
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                return null;
            }
            
            const projectId = workspaceFolders[0].name;
            
            // Call Context Analyzer Lambda
            const contextResponse = await this.guardianAPI.getContext(projectId);
            
            if (contextResponse.success) {
                return {
                    naming_conventions: contextResponse.patterns.naming_conventions,
                    component_patterns: contextResponse.patterns.component_patterns,
                    similar_code: contextResponse.similar_code
                };
            }
        } catch (error) {
            console.error('Failed to get codebase patterns:', error);
        }
        
        return null;
    }

    /**
     * Get recent explanations from history
     */
    async getRecentExplanations(limit: number = 5): Promise<any[]> {
        try {
            // Get from workspace state
            const history = this.context.workspaceState.get<any[]>('explanationHistory', []);
            return history.slice(0, limit);
        } catch (error) {
            console.error('Failed to get explanation history:', error);
            return [];
        }
    }

    /**
     * Save explanation to history
     */
    async saveToHistory(explanation: any): Promise<void> {
        try {
            const history = this.context.workspaceState.get<any[]>('explanationHistory', []);
            
            // Add to beginning of array
            history.unshift({
                id: Date.now().toString(),
                timestamp: new Date().toISOString(),
                ...explanation
            });
            
            // Keep only last 50 explanations
            const trimmedHistory = history.slice(0, 50);
            
            await this.context.workspaceState.update('explanationHistory', trimmedHistory);
        } catch (error) {
            console.error('Failed to save to history:', error);
        }
    }
}
