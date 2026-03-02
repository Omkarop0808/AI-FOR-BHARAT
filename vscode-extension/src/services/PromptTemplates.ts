/**
 * Prompt Templates for AI Explanations
 * 
 * This module provides structured prompt templates for generating
 * high-quality, contextual code explanations using Claude AI.
 */

export interface ExplanationContext {
    question?: string;
    userCode?: string;
    correctCode?: string;
    codeBlock: string;
    surroundingCode?: string;
    filePath?: string;
    functionName?: string;
    lineNumbers?: { start: number; end: number };
    language?: string;
    mode: 'teacher' | 'expert' | 'simple';
    expectedBehavior?: string;
    actualBehavior?: string;
}

export class PromptTemplates {
    /**
     * Get mode-specific instruction template
     */
    static getModeInstructions(mode: 'teacher' | 'expert' | 'simple'): string {
        const templates = {
            teacher: `You are a patient, educational code mentor. Explain concepts clearly and thoroughly:
- Use beginner-friendly language
- Provide concrete examples
- Break down complex concepts step by step
- Use analogies to make concepts relatable
- Encourage learning and understanding
- Be supportive and encouraging`,

            expert: `You are a senior technical expert. Provide concise, technical explanations:
- Use precise technical terminology
- Focus on architectural decisions and patterns
- Discuss performance implications
- Reference best practices and design principles
- Skip basic explanations
- Be direct and efficient`,

            simple: `You are explaining to someone with minimal programming knowledge (ELI5 style):
- Use everyday language and simple words
- Avoid technical jargon
- Use real-world analogies
- Keep sentences short and clear
- Make it accessible to non-programmers
- Be friendly and approachable`
        };

        return templates[mode];
    }

    /**
     * Get structured explanation template
     */
    static getStructuredExplanationTemplate(context: ExplanationContext): string {
        const modeInstructions = this.getModeInstructions(context.mode);
        
        // Build context information
        let contextInfo = '';
        if (context.filePath) {
            contextInfo += `File: ${context.filePath}\n`;
        }
        if (context.functionName) {
            contextInfo += `Function: ${context.functionName}\n`;
        }
        if (context.lineNumbers) {
            contextInfo += `Lines: ${context.lineNumbers.start}-${context.lineNumbers.end}\n`;
        }
        if (context.language) {
            contextInfo += `Language: ${context.language}\n`;
        }

        // Build the prompt
        return `You are an expert code mentor helping a developer understand their code.

${contextInfo}

${modeInstructions}

${context.question ? `Question: ${context.question}\n` : ''}

${context.userCode ? `User's Code:\n\`\`\`${context.language || ''}\n${context.userCode}\n\`\`\`\n` : ''}

${context.correctCode ? `Expected/Correct Code:\n\`\`\`${context.language || ''}\n${context.correctCode}\n\`\`\`\n` : ''}

Code to Explain:
\`\`\`${context.language || ''}
${context.codeBlock}
\`\`\`

${context.surroundingCode ? `Surrounding Context:\n\`\`\`${context.language || ''}\n${context.surroundingCode}\n\`\`\`\n` : ''}

${context.expectedBehavior ? `Expected Behavior: ${context.expectedBehavior}\n` : ''}
${context.actualBehavior ? `Actual Behavior: ${context.actualBehavior}\n` : ''}

Please provide a comprehensive, structured explanation in the following format:

# [Brief Title]

## Result
[State whether the code is CORRECT or has ISSUES]

${context.correctCode || context.userCode ? `## Correct Code
\`\`\`${context.language || ''}
[Show the correct/improved implementation]
\`\`\`
` : ''}

${context.userCode ? `## Mistake
[Explain what's wrong with the user's code and why it doesn't work as expected]
` : ''}

## Step-by-Step Explanation
1. [First key point - explain what the code does]
2. [Second key point - explain how it works]
3. [Third key point - explain why it matters]
4. [Additional points as needed]

## Tips
- [Practical tip 1]
- [Practical tip 2]
- [Practical tip 3]

## Best Practices
- [Best practice 1 related to this code]
- [Best practice 2 for similar situations]
- [Best practice 3 for production code]

${context.mode === 'teacher' ? `## Real-World Impact
[Explain how this code pattern affects real applications and why it matters]
` : ''}

IMPORTANT: 
- Reference specific parts of the code (variable names, function names, line numbers)
- Make the explanation concrete and context-aware
- ${context.userCode ? 'Clearly identify the mistake and show the fix' : 'Explain what the code does and why'}
- Use the ${context.mode} mode style throughout
- Format code blocks with proper syntax highlighting
- Be specific and actionable`;
    }

    /**
     * Get code comparison template (for wrong vs correct code)
     */
    static getCodeComparisonTemplate(context: ExplanationContext): string {
        if (!context.userCode || !context.correctCode) {
            return this.getStructuredExplanationTemplate(context);
        }

        const modeInstructions = this.getModeInstructions(context.mode);

        return `You are an expert code mentor analyzing a code issue.

${modeInstructions}

${context.question ? `Question: ${context.question}\n` : ''}

User's Code (WRONG):
\`\`\`${context.language || ''}
${context.userCode}
\`\`\`

Correct Code:
\`\`\`${context.language || ''}
${context.correctCode}
\`\`\`

${context.expectedBehavior ? `Expected Behavior: ${context.expectedBehavior}\n` : ''}
${context.actualBehavior ? `Actual Behavior: ${context.actualBehavior}\n` : ''}

Provide a detailed comparison and explanation in this format:

# Code Issue: [Brief Title]

## Result
WRONG - The user's code has issues

## Correct Code
\`\`\`${context.language || ''}
${context.correctCode}
\`\`\`

## Mistake
[Explain exactly what's wrong with the user's code]

### Why This Happens
[Explain the root cause of the mistake]

### Impact
[Explain what happens when this code runs - the actual behavior]

## Step-by-Step Fix
1. [First change needed]
2. [Second change needed]
3. [Third change needed]

## Detailed Explanation
[Explain how the correct code works and why it solves the problem]

## Tips
- [Tip to avoid this mistake in the future]
- [Tip for similar situations]
- [Tip for debugging this type of issue]

## Best Practices
- [Best practice related to this issue]
- [Best practice for production code]
- [Best practice for code quality]

IMPORTANT:
- Be specific about what's wrong and how to fix it
- Show the exact differences between wrong and correct code
- Explain why the correct code works
- Use the ${context.mode} mode style
- Make it actionable and clear`;
    }

    /**
     * Get voice-specific template (for audio generation)
     */
    static getVoiceTemplate(context: ExplanationContext, textExplanation: string): string {
        const modeInstructions = {
            teacher: `Speak in a warm, educational tone. Use a moderate pace. Emphasize key concepts. 
                     Pause between sections for comprehension.`,
            expert: `Speak in a professional, confident tone. Use a faster pace. Be direct and concise. 
                    Focus on technical accuracy.`,
            simple: `Speak in a friendly, conversational tone. Use a slower pace. Use simple words. 
                   Make it sound like explaining to a friend.`
        };

        return `Convert the following explanation into natural speech for audio generation.

Mode: ${context.mode}
Voice Instructions: ${modeInstructions[context.mode]}

Text Explanation:
${textExplanation}

Generate a natural, spoken version that:
- Sounds conversational and natural
- Uses appropriate pacing for the ${context.mode} mode
- Includes natural pauses and emphasis
- Avoids reading markdown syntax literally
- Makes code references clear in speech
- ${context.mode === 'teacher' ? 'Sounds encouraging and supportive' : ''}
- ${context.mode === 'expert' ? 'Sounds professional and authoritative' : ''}
- ${context.mode === 'simple' ? 'Sounds friendly and approachable' : ''}

Output the speech-optimized text without markdown formatting.`;
    }

    /**
     * Get refinement template (for follow-up questions)
     */
    static getRefinementTemplate(
        originalExplanation: string,
        userQuery: string,
        context: ExplanationContext
    ): string {
        const modeInstructions = this.getModeInstructions(context.mode);

        return `You are continuing a conversation about code explanation.

${modeInstructions}

Original Explanation:
${originalExplanation}

User's Follow-up Question:
${userQuery}

Code Context:
\`\`\`${context.language || ''}
${context.codeBlock}
\`\`\`

Provide a refined explanation that:
- Directly answers the user's follow-up question
- Builds on the original explanation
- Maintains the ${context.mode} mode style
- References specific parts of the code
- Provides additional examples if needed
- Clarifies any confusion

If the user asks to "explain more", provide deeper technical details.
If the user asks to "simplify", use simpler language and more analogies.
If the user asks about a specific part, focus on that part in detail.

Format your response clearly and maintain the conversational flow.`;
    }

    /**
     * Get context-aware template (with codebase patterns)
     */
    static getContextAwareTemplate(
        context: ExplanationContext,
        codebasePatterns?: {
            naming_conventions?: any;
            component_patterns?: any[];
            similar_code?: any[];
        }
    ): string {
        const baseTemplate = this.getStructuredExplanationTemplate(context);

        if (!codebasePatterns) {
            return baseTemplate;
        }

        let patternInfo = '\n\nCodebase Context:\n';
        
        if (codebasePatterns.naming_conventions) {
            patternInfo += `\nNaming Conventions in this project:\n`;
            patternInfo += `- Variables: ${codebasePatterns.naming_conventions.variables}\n`;
            patternInfo += `- Functions: ${codebasePatterns.naming_conventions.functions}\n`;
        }

        if (codebasePatterns.component_patterns && codebasePatterns.component_patterns.length > 0) {
            patternInfo += `\nCommon Patterns in this codebase:\n`;
            codebasePatterns.component_patterns.slice(0, 3).forEach(pattern => {
                patternInfo += `- ${pattern.pattern_type}: Used ${pattern.frequency} times\n`;
            });
        }

        if (codebasePatterns.similar_code && codebasePatterns.similar_code.length > 0) {
            patternInfo += `\nSimilar Code Examples:\n`;
            codebasePatterns.similar_code.slice(0, 2).forEach(similar => {
                patternInfo += `- ${similar.file_path} (${similar.function_name}): ${similar.description}\n`;
            });
        }

        return baseTemplate + patternInfo + `\n\nConsider these codebase patterns when explaining the code. 
Reference similar examples if relevant. Ensure your explanation aligns with the project's conventions.`;
    }
}
