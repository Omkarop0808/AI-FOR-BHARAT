# Requirements Document: AI Help System Enhancements

## Overview

This spec enhances CodePartner's AI help system to provide production-grade code analysis similar to CodeRabbit, intelligent learning-based assistance, and context-aware explanations using RAG (Retrieval-Augmented Generation). The enhancements transform the current basic pattern matching into a sophisticated AI-powered system that learns from codebase patterns and adapts to developer expertise.

### Problem Statement

Current limitations:
1. **Production Risk Detection**: Uses basic regex patterns instead of AI-powered analysis (CodeRabbit-level quality needed)
2. **Signal Detection**: Time-based thresholds don't detect actual stuck patterns (repetitive edits, context switching)
3. **Voice/Text Explanations**: Missing interactive refinement and follow-up question support
4. **Audio Mode Switching**: UI controls may not be fully integrated for teacher/expert/simple modes
5. **RAG Integration**: Voice explanations don't leverage codebase patterns from Context Analyzer

### Goals

1. **CodeRabbit-Level Production Analysis**: AI-powered risk detection with architectural insights
2. **Intelligent Signal Detection**: Learning AI helper that detects real stuck patterns, not just time
3. **Interactive Explanations**: Refine prompts, follow-up questions, and conversation history
4. **Seamless Mode Switching**: Clear UI controls for explanation style changes
5. **RAG-Enhanced Explanations**: Context-aware voice/text using codebase patterns and developer expertise

### Success Criteria

- Production risk detection accuracy > 90% (comparable to CodeRabbit)
- Signal detection identifies stuck patterns within 5 minutes (not 15)
- Users can refine explanations with follow-up questions in < 2 seconds
- Mode switching (teacher/expert/simple) changes explanation style immediately
- RAG integration reduces explanation time by 30% through better context

## Requirements

### 1. AI-Powered Production Risk Analysis

**Priority**: Critical  
**Effort**: High

#### 1.1 Default AI Analysis for All Risks
The system shall use Claude AI analysis by default for all detected risks, not as an optional flag.

**Acceptance Criteria**:
- Remove `use_ai` flag from production predictor
- All risks (critical, high, medium, low) get AI-enhanced suggestions
- Fallback to pattern-based suggestions only if AI fails

#### 1.2 Architectural Risk Detection
The system shall detect architectural issues beyond basic patterns (similar to CodeRabbit).

**Acceptance Criteria**:
- Detect tight coupling between modules
- Identify missing abstraction layers
- Flag circular dependencies
- Suggest design pattern improvements
- Provide architectural refactoring recommendations

#### 1.3 Context-Aware Risk Scoring
The system shall adjust risk severity based on project context and framework.

**Acceptance Criteria**:
- Consider project type (web app, API, library, CLI)
- Adjust severity for framework-specific patterns (React, Express, Django)
- Account for existing error handling patterns in codebase
- Provide context-specific fix suggestions

#### 1.4 Multi-File Risk Analysis
The system shall analyze risks across multiple related files.

**Acceptance Criteria**:
- Detect risks that span multiple files (e.g., missing error handling in caller)
- Identify inconsistent patterns across codebase
- Suggest file-level refactoring when needed
- Show impact analysis (which files are affected)

#### 1.5 Real-Time Risk Streaming
The system shall stream risk detection results as they're found (not wait for all).

**Acceptance Criteria**:
- Display critical risks immediately (< 1 second)
- Stream remaining risks as analysis continues
- Show progress indicator during analysis
- Allow user to start fixing while analysis continues

### 2. Intelligent Signal Detection (Learning AI Helper)

**Priority**: Critical  
**Effort**: High

#### 2.1 Repetitive Edit Detection
The system shall detect when developers make similar edits repeatedly without progress.

**Acceptance Criteria**:
- Track edit patterns over 5-minute windows
- Detect when same lines are edited 3+ times
- Identify when edits are reverted (undo patterns)
- Trigger signal after 3 repetitive cycles (not 15 minutes)

#### 2.2 Context Switching Detection
The system shall detect when developers switch between files frequently without completing tasks.

**Acceptance Criteria**:
- Track file switches over 10-minute windows
- Detect when 5+ files are opened without significant edits
- Identify when developer returns to same file repeatedly
- Trigger signal suggesting focus on one task

#### 2.3 Debugging Loop Detection
The system shall detect when developers are stuck in debugging loops.

**Acceptance Criteria**:
- Track debug session starts/stops
- Detect when same breakpoint is hit 5+ times
- Identify when console.log statements are added repeatedly
- Trigger signal suggesting debugging strategy change

#### 2.4 Minimal Progress Detection
The system shall detect when code changes are minimal despite time spent.

**Acceptance Criteria**:
- Track lines added/removed per 5-minute window
- Detect when < 10 lines changed in 15 minutes
- Identify when changes are mostly whitespace/formatting
- Trigger signal suggesting problem decomposition

#### 2.5 Adaptive Intervention Timing
The system shall learn optimal intervention timing per developer.

**Acceptance Criteria**:
- Track signal acceptance rate per developer
- Adjust intervention timing based on acceptance rate
- Reduce signal frequency if acceptance rate < 30%
- Increase signal frequency if acceptance rate > 70%

### 3. Structured Voice Explanation Format

**Priority**: Critical  
**Effort**: Medium

#### 3.1 Structured Explanation Sections
The system shall format voice explanations with clear, structured sections from Claude.

**Acceptance Criteria**:
- Display explanation in structured sections: Problem, Why It Matters, Solution, Code Examples, Best Practices
- Each section has clear heading and proper formatting
- Code examples use syntax highlighting with language identifier
- Sections are collapsible/expandable for better readability
- Format is consistent across all explanation modes (teacher/expert/simple)

#### 3.2 RAG-Enhanced Explanation Content
The system shall use RAG to enhance explanation content with codebase context.

**Acceptance Criteria**:
- Query Context Analyzer for relevant patterns before generating explanation
- Include project-specific variable/function names in examples
- Reference similar code from user's codebase
- Adjust explanation based on detected framework and patterns
- Show "Context Used" indicator when RAG is applied

#### 3.3 Refine Prompt Integration
The system shall allow refining explanations with additional prompts.

**Acceptance Criteria**:
- Display "Refine" button below each explanation section
- Clicking "Refine" shows input field for additional instructions
- Regenerate section with refined prompt in < 2 seconds
- Maintain other sections unchanged during refinement
- Support multiple refinements per section

#### 3.4 Explanation Response Validation
The system shall validate Claude responses before displaying.

**Acceptance Criteria**:
- Check response contains all required sections
- Validate code examples have proper syntax
- Ensure response is in requested language
- Verify response matches requested mode style
- Log validation failures for debugging

#### 3.5 Explanation Testing Framework
The system shall include automated tests for explanation quality.

**Acceptance Criteria**:
- Test that Claude API returns valid responses
- Test that all sections are properly formatted
- Test that RAG context is correctly integrated
- Test that refine prompts modify only target section
- Test that mode switching changes explanation style
- Include sample test cases for each explanation type

### 4. Interactive Explanation Refinement

**Priority**: High  
**Effort**: Medium

#### 4.1 Follow-Up Question Support
The system shall allow users to ask follow-up questions on explanations.

**Acceptance Criteria**:
- Display "Ask a follow-up question" input field
- Maintain conversation context (previous Q&A)
- Generate answers in < 2 seconds
- Support up to 10 follow-up questions per explanation

#### 4.2 Suggested Follow-Up Questions
The system shall suggest relevant follow-up questions based on explanation.

**Acceptance Criteria**:
- Display 3-5 suggested questions below explanation
- Questions are contextually relevant to the issue
- Clicking suggestion populates input field
- Suggestions update after each follow-up

#### 4.3 Explanation Refinement Prompts
The system shall provide refinement options to adjust explanation detail.

**Acceptance Criteria**:
- Display "More detail", "Simpler", "Show example" buttons
- Clicking button regenerates explanation with adjustment
- Maintain conversation history across refinements
- Support unlimited refinements per explanation

#### 4.4 Conversation History Export
The system shall allow exporting conversation history.

**Acceptance Criteria**:
- Export as Markdown with proper formatting
- Include all Q&A pairs with timestamps
- Include code snippets with syntax highlighting
- Support copy to clipboard and save to file

#### 4.5 Conversation Bookmarking
The system shall allow bookmarking useful conversations.

**Acceptance Criteria**:
- Display bookmark button on each explanation
- Store bookmarked conversations in workspace storage
- Show bookmarked conversations in history sidebar
- Support searching bookmarked conversations

### 5. Seamless Audio Mode Switching

**Priority**: Medium  
**Effort**: Low

#### 5.1 Mode Selector UI
The system shall display clear mode selector controls in explanation UI.

**Acceptance Criteria**:
- Display radio buttons or dropdown for teacher/expert/simple
- Show current mode with visual indicator
- Position controls prominently (top of explanation panel)
- Persist mode selection across sessions

#### 4.2 Instant Mode Switching
The system shall regenerate explanation immediately when mode changes.

**Acceptance Criteria**:
- Regenerate explanation in < 2 seconds
- Show loading indicator during regeneration
- Maintain conversation context after mode switch
- Cache previous mode explanations for instant switching back

#### 4.3 Mode-Specific Visual Styling
The system shall apply different visual styling per mode.

**Acceptance Criteria**:
- Teacher mode: Warm colors, larger fonts, more spacing
- Expert mode: Cool colors, compact layout, technical icons
- Simple mode: Bright colors, extra-large fonts, emoji icons
- Smooth transitions between mode styles

#### 4.4 Mode Preview Tooltips
The system shall show preview of each mode on hover.

**Acceptance Criteria**:
- Display tooltip with mode description on hover
- Show example explanation snippet in that mode
- Include icon representing the mode
- Tooltip appears within 500ms of hover

#### 5.5 Audio Voice Consistency
The system shall use consistent voice characteristics per mode.

**Acceptance Criteria**:
- Teacher mode: Slower pace, more pauses, encouraging tone
- Expert mode: Faster pace, technical terminology, concise
- Simple mode: Very slow pace, simple words, friendly tone
- Voice characteristics match text explanation style

### 6. RAG-Enhanced Explanations

**Priority**: High  
**Effort**: High

#### 5.1 Codebase Pattern Integration
The system shall integrate codebase patterns from Context Analyzer into explanations.

**Acceptance Criteria**:
- Query Context Analyzer for relevant patterns before generating explanation
- Include codebase naming conventions in suggestions
- Reference similar code examples from user's codebase
- Suggest consistency improvements based on project patterns

#### 5.2 Developer Expertise Detection
The system shall detect developer expertise level from coding patterns.

**Acceptance Criteria**:
- Analyze code quality metrics (error handling, patterns used)
- Track problem-solving speed over time
- Detect framework/library expertise from usage patterns
- Adjust explanation complexity based on detected expertise

#### 5.3 Project-Specific Examples
The system shall use examples from user's project in explanations.

**Acceptance Criteria**:
- Find similar code patterns in user's codebase
- Use actual variable/function names from project
- Reference existing files/modules in suggestions
- Show "before/after" using user's code style

#### 5.4 Framework-Aware Explanations
The system shall tailor explanations to detected framework.

**Acceptance Criteria**:
- Detect framework from package.json or imports
- Use framework-specific terminology and patterns
- Reference framework documentation in suggestions
- Suggest framework best practices

#### 6.5 Historical Context Integration
The system shall use previous explanations to improve new ones.

**Acceptance Criteria**:
- Track which explanations were helpful (user feedback)
- Reference previous explanations for related issues
- Avoid repeating information from recent explanations
- Build on concepts explained previously

### 7. Enhanced Production Risk UI

**Priority**: Medium  
**Effort**: Medium

#### 6.1 Risk Severity Visual Indicators
The system shall use clear visual indicators for risk severity.

**Acceptance Criteria**:
- Critical: Red background, alert icon, pulsing animation
- High: Orange background, warning icon, no animation
- Medium: Yellow background, info icon, no animation
- Low: Blue background, suggestion icon, no animation

#### 6.2 Risk Grouping by Category
The system shall group risks by category (security, performance, reliability).

**Acceptance Criteria**:
- Display category tabs or sections
- Show risk count per category
- Allow filtering by category
- Highlight category with most critical risks

#### 6.3 One-Click Fix Application
The system shall allow applying suggested fixes with one click.

**Acceptance Criteria**:
- Display "Apply Fix" button for each risk
- Show diff preview before applying
- Apply fix to file immediately on click
- Support undo after fix application

#### 6.4 Risk Explanation Expansion
The system shall allow expanding risks for detailed explanations.

**Acceptance Criteria**:
- Display collapsed view by default (title + severity)
- Click to expand full explanation
- Show code examples, best practices, learn more links
- Support expanding multiple risks simultaneously

#### 7.5 Risk Dismissal with Reason
The system shall allow dismissing risks with optional reason.

**Acceptance Criteria**:
- Display "Dismiss" button for each risk
- Show reason dropdown (false positive, will fix later, not applicable)
- Store dismissal reason for analytics
- Don't show dismissed risks in future scans

### 8. Performance Optimizations

**Priority**: Medium  
**Effort**: Medium

#### 7.1 Explanation Caching
The system shall cache generated explanations to reduce API calls.

**Acceptance Criteria**:
- Cache explanations by code hash + mode + language
- Return cached explanation in < 100ms
- Cache expires after 24 hours
- Support manual cache clearing

#### 7.2 Parallel Risk Analysis
The system shall analyze risks in parallel for faster results.

**Acceptance Criteria**:
- Run security, performance, reliability analysis concurrently
- Stream results as each analysis completes
- Show progress indicator per category
- Complete full analysis in < 5 seconds for 500-line files

#### 7.3 Incremental Signal Detection
The system shall detect signals incrementally (not full file analysis each time).

**Acceptance Criteria**:
- Track only changed lines since last analysis
- Maintain state of previous analysis
- Update signals based on incremental changes
- Reduce analysis time by 70% for small edits

#### 7.4 Background Context Analysis
The system shall analyze codebase patterns in background.

**Acceptance Criteria**:
- Run Context Analyzer on workspace open
- Update patterns every 30 minutes
- Don't block user interactions during analysis
- Show progress notification during initial scan

#### 7.5 Lazy Loading for Explanations
The system shall lazy load explanation components.

**Acceptance Criteria**:
- Load text explanation immediately
- Load audio player only when user clicks play
- Load code examples only when expanded
- Reduce initial load time by 50%

## Non-Functional Requirements

### Performance
- Explanation generation: < 2 seconds (95th percentile)
- Risk analysis: < 5 seconds for 500-line files
- Signal detection: < 1 second for incremental analysis
- Mode switching: < 2 seconds for regeneration
- RAG query: < 500ms for pattern retrieval

### Scalability
- Support projects up to 100,000 lines of code
- Handle 1000+ risks per project
- Store 10,000+ explanation history entries
- Support 100+ concurrent signal detections

### Reliability
- 99.9% uptime for AI services
- Graceful degradation when AI unavailable
- Automatic retry with exponential backoff
- Fallback to pattern-based analysis if AI fails

### Security
- No code sent to external services (only to AWS Bedrock)
- Explanation history encrypted at rest
- API keys stored securely in environment variables
- Rate limiting to prevent abuse

### Usability
- Explanation readability score > 80 (Flesch-Kincaid)
- Mode switching requires < 2 clicks
- Risk dismissal requires < 3 clicks
- Follow-up questions require < 5 seconds to type

## Out of Scope

- Multi-language support beyond English, Hindi, Tamil, Telugu
- Integration with external code review tools (GitHub, GitLab)
- Custom risk detection rules (user-defined patterns)
- Team collaboration features (shared explanations)
- Mobile app support

## Dependencies

- AWS Bedrock (Claude 3 Sonnet) for AI analysis
- Context Analyzer Lambda for codebase patterns
- DynamoDB for storing explanation history
- VS Code Extension API for UI components
- Amazon Polly for voice synthesis

## Risks and Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| AI API rate limits | High | Medium | Implement caching, queue requests |
| Poor explanation quality | High | Low | Use prompt engineering, collect feedback |
| Performance degradation | Medium | Medium | Implement lazy loading, parallel processing |
| Context Analyzer failures | Medium | Low | Fallback to basic analysis, retry logic |
| User confusion with modes | Low | Medium | Add tooltips, preview examples |

## Success Metrics

- **Production Risk Detection**: 90%+ accuracy (vs CodeRabbit baseline)
- **Signal Detection**: 80%+ of stuck patterns detected within 5 minutes
- **Explanation Quality**: 4.5+ star rating from users
- **Mode Switching**: 90%+ of users try multiple modes
- **RAG Effectiveness**: 30%+ reduction in explanation generation time
- **User Engagement**: 50%+ increase in AI help usage
- **Fix Application**: 60%+ of suggested fixes applied by users

## Timeline Estimate

- **Phase 1** (2 weeks): AI-powered production risk analysis + enhanced UI
- **Phase 2** (2 weeks): Intelligent signal detection + stuck pattern detection
- **Phase 3** (1 week): Interactive explanation refinement + follow-up questions
- **Phase 4** (1 week): Seamless mode switching + visual styling
- **Phase 5** (2 weeks): RAG integration + codebase pattern usage
- **Phase 6** (1 week): Performance optimizations + caching

**Total**: 9 weeks
