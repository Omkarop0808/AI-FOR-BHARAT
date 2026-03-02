# Implementation Plan: AI Help System Enhancements

## Overview

This implementation transforms CodePartner's AI help system into a production-grade assistant comparable to CodeRabbit. The system will provide AI-powered risk analysis, intelligent signal detection based on actual patterns (not time), structured RAG-enhanced explanations, and seamless mode switching.

**Key Innovations**:
- Default AI analysis for all risks (not optional)
- Multi-file risk analysis with architectural insights
- Real-time risk streaming (critical risks in < 1 second)
- Pattern-based signal detection (repetitive edits, context switching, debugging loops)
- Structured explanations with RAG integration
- Interactive refinement with follow-up questions
- Seamless mode switching (teacher/expert/simple)

**Technology Stack**:
- Backend: Python (AWS Lambda)
- Frontend: TypeScript (VS Code Extension)
- AI: AWS Bedrock (Claude 3 Sonnet)
- Storage: DynamoDB, S3
- Voice: Amazon Polly

## Tasks

- [ ] 1. Enhanced Production Predictor Lambda (AI-First Risk Analysis)
  - [ ] 1.1 Remove use_ai flag and make AI analysis default
    - Update handler.py to remove use_ai parameter
    - Make AI enhancement mandatory for all detected risks
    - Add fallback to pattern-based suggestions only if AI fails
    - _Requirements: 1.1, 1.2, 1.3_
  
  - [ ]* 1.2 Write property test for AI enhancement with graceful degradation
    - **Property 1: AI Enhancement with Graceful Degradation**
    - **Validates: Requirements 1.2, 1.3**
  
  - [ ] 1.3 Implement architectural risk detection
    - Add detect_tight_coupling() function
    - Add detect_missing_abstractions() function
    - Add detect_circular_dependencies() function
    - Add suggest_design_patterns() function
    - _Requirements: 1.4, 1.5, 1.6_
  
  - [ ]* 1.4 Write property test for circular dependency detection
    - **Property 2: Circular Dependency Detection**
    - **Validates: Requirements 1.6**
  
  - [ ] 1.5 Implement context-aware risk scoring
    - Add adjust_severity_by_context() function
    - Adjust severity based on project_type (web_app, api, library, cli)
    - Adjust severity based on framework (React, Express, Django)
    - Add framework-specific fix suggestions
    - _Requirements: 1.7, 1.8, 1.9, 1.10_
  
  - [ ]* 1.6 Write property test for context-aware severity adjustment
    - **Property 3: Context-Aware Severity Adjustment**
    - **Validates: Requirements 1.9, 1.10**
  
  - [ ] 1.7 Implement multi-file risk analysis
    - Add detect_multi_file_risks() function
    - Detect risks spanning multiple files
    - Identify inconsistent patterns across codebase
    - Generate impact analysis (which files affected)
    - _Requirements: 1.11, 1.12, 1.13, 1.14, 1.15, 1.16_
  
  - [ ]* 1.8 Write property test for multi-file risk detection
    - **Property 4: Multi-File Risk Detection**
    - **Validates: Requirements 1.13, 1.16**
  
  - [ ] 1.9 Implement real-time risk streaming
    - Add streaming response support to Lambda
    - Stream critical risks immediately (< 1 second)
    - Stream remaining risks as analysis continues
    - Add progress indicator support
    - _Requirements: 1.17, 1.18, 1.19, 1.20_
  
  - [ ]* 1.10 Write property tests for risk streaming performance
    - 