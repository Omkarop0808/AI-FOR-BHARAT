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

You MUST respond in EXACTLY this structured format with these section headers:

**Problem Description**: [What this code does and what problem/concept it addresses]

${context.userCode ? `**Mistake**: [What's wrong with the user's code and why]\n` : ''}

**Why It's Important**: [Why understanding this matters for real applications]

**Solution Approach**:
Step 1: [First key point - what the code does]
Step 2: [Second key point - how it works]
Step 3: [Third key point - why it matters]
(Add more steps as needed)

**Code Examples**:
\`\`\`${context.language || ''}
[Show a clean, properly formatted code example]
\`\`\`

**Best Practices**:
- [Best practice 1 related to this code]
- [Best practice 2 for similar situations]
- [Best practice 3 for production code]

${context.mode === 'teacher' ? `**Real-World Impact**: [How this code pattern affects real applications]\n` : ''}

IMPORTANT:
- Reference specific parts of the code (variable names, function names, line numbers)
- Make the explanation concrete and context-aware
- ${context.userCode ? 'Clearly identify the mistake and show the fix' : 'Explain what the code does and why'}
- Use the ${context.mode} mode style throughout
- Format ALL code blocks with triple backticks and language identifier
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
     * Produces clean spoken text without markdown/code syntax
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

        // Strip markdown formatting from the text explanation for voice
        let cleanText = textExplanation;
        // Remove code blocks entirely - don't read code aloud
        cleanText = cleanText.replace(/```[\s\S]*?```/g, '(see the code example in the text)');
        // Remove inline code backticks
        cleanText = cleanText.replace(/`([^`]+)`/g, '$1');
        // Remove markdown bold/italic
        cleanText = cleanText.replace(/\*\*([^*]+)\*\*/g, '$1');
        cleanText = cleanText.replace(/\*([^*]+)\*/g, '$1');
        // Remove markdown headers
        cleanText = cleanText.replace(/^#{1,3}\s+/gm, '');
        // Remove bullet points
        cleanText = cleanText.replace(/^[-•*]\s+/gm, '');
        // Remove numbered list markers
        cleanText = cleanText.replace(/^\d+\.\s+/gm, '');
        // Remove section header markers like **Header**:
        cleanText = cleanText.replace(/\*\*[^*]+\*\*:?\s*/g, '');

        return `Convert the following explanation into natural speech for audio.

Mode: ${context.mode}
Voice Instructions: ${modeInstructions[context.mode]}

Here is the explanation to convert to speech:
${cleanText}

RULES for generating the spoken version:
- Sound conversational and natural, like talking to someone
- Do NOT read any code syntax, brackets, semicolons, or programming symbols
- Instead of reading code, say things like "the function takes a parameter" or "the variable stores the value"
- Do NOT say "asterisk", "backtick", "hash", "bullet point" or any markdown syntax
- Keep it concise - summarize the key points in a clear, spoken manner
- Use natural pauses between ideas
- ${context.mode === 'teacher' ? 'Sound encouraging and supportive, explain concepts with analogies' : ''}
- ${context.mode === 'expert' ? 'Sound professional and confident, focus on key technical points' : ''}
- ${context.mode === 'simple' ? 'Sound friendly, use very simple words, like explaining to a beginner' : ''}

Output ONLY the clean spoken text. No markdown. No formatting. Just natural speech.`;
    }

    /**
     * Get refinement template (for custom instructions and follow-up questions)
     * Handles both:
     * 1. Custom explanation style requests (e.g., "explain like I'm 4 years old")
     * 2. Direct questions about the code (e.g., "what does this variable do?")
     */
    static getRefinementTemplate(
        originalExplanation: string,
        userQuery: string,
        context: ExplanationContext
    ): string {
        // Detect if user is requesting a style change vs asking a question
        const stylePatterns = /^(explain|describe|tell|teach|show|break|simplify|make it|give me|i want|i need|can you|please)/i;
        const isStyleRequest = stylePatterns.test(userQuery.trim());

        if (isStyleRequest) {
            // User wants the explanation regenerated in a different style
            return `You are an expert code mentor. The user wants a COMPLETELY NEW explanation of this code in a specific style.

User's instruction: "${userQuery}"

Code to explain:
\`\`\`${context.language || ''}
${context.codeBlock}
\`\`\`

${context.filePath ? `File: ${context.filePath}` : ''}
${context.functionName ? `Function: ${context.functionName}` : ''}

IMPORTANT: Generate a BRAND NEW explanation following the user's instruction exactly.
- If they say "explain like I'm 4 years old", use extremely simple words, fun analogies, and short sentences
- If they say "explain with analogies", use real-world comparisons throughout
- If they say "line by line", go through each line of the code
- If they say "key points only", give a concise bullet-point summary
- Adapt your entire tone, vocabulary, and depth to match their request

You MUST respond in EXACTLY this structured format:

**Problem Description**: [What this code does - adapted to the user's requested style]

**Why It's Important**: [Why it matters - in the style they requested]

**Solution Approach**: [How it works - explained per their instruction]

**Code Examples**:
\`\`\`${context.language || ''}
[Relevant code example]
\`\`\`

**Best Practices**:
- [Relevant practice 1]
- [Relevant practice 2]

Format ALL code inside triple backtick code blocks. Keep the explanation style consistent with the user's instruction throughout.`;
        }

        // User is asking a question - answer it directly
        return `You are an expert code mentor continuing a conversation.

The user has a question about code that was just explained to them.

Original Explanation:
${originalExplanation}

User's Question: "${userQuery}"

Code Context:
\`\`\`${context.language || ''}
${context.codeBlock}
\`\`\`

Answer the user's question directly and clearly:
- Give a focused, specific answer to exactly what they asked
- Reference the specific code parts relevant to their question
- If they ask "what does X do", explain that specific thing
- If they ask "why", explain the reasoning
- Include a code example if it helps clarify

You MUST respond in EXACTLY this structured format:

**Problem Description**: [Restate what the user asked about]

**Solution Approach**: [Direct answer to their question with step-by-step explanation]

**Code Examples**:
\`\`\`${context.language || ''}
[Code example if relevant]
\`\`\`

**Best Practices**:
- [Related practice or tip]

Format ALL code inside triple backtick code blocks.`;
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
