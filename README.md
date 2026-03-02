# CodePartner - AI Engineering Guardian

> AI-powered VS Code extension that mentors Indian students and junior developers through real-time pattern detection, production failure prediction, and multilingual voice explanations.

**Built for:** AI for Bharat Hackathon by AWS
**Timeline:** 3 days
**Status:** 🚧 In Development

---

## 🎯 Project Overview

CodePartner is an intelligent coding mentor that helps students and early-stage developers grow into strong engineers by:

- **Progressive Signal Detection** - Alerts when you're wasting time (15+ minutes on same issue)
- **Production Failure Prediction** - Catches security vulnerabilities and performance issues before deployment
- **Multilingual Voice Explanations** - Teaches concepts in Hindi, English, Tamil, or Telugu
- **Adaptive Guidance** - Adjusts complexity based on your skill level
- **Session Retrospectives** - Builds better coding habits through reflection

---

## 🏗️ Architecture

```
VS Code Extension → API Gateway → Lambda Functions → Bedrock AI
                                                   ↓
                                    DynamoDB + S3 + Polly
```

**Tech Stack:**
- **Frontend:** TypeScript (VS Code Extension), React (Web Dashboard)
- **Backend:** AWS Lambda (Python 3.9)
- **AI:** AWS Bedrock Claude 3 Sonnet, Amazon Polly
- **Data:** DynamoDB, S3
- **Events:** EventBridge, SNS, CloudWatch
- **Auth:** AWS Cognito

---

## 📋 Prerequisites

### Required Software
- **Node.js** 18+ and npm
- **Python** 3.9+
- **AWS CLI** configured with credentials
- **VS Code** 1.70+
- **Git**

### AWS Account Requirements
- AWS account with admin access
- AWS Bedrock access enabled (Claude 3 Sonnet model)
- Sufficient service limits for:
  - Lambda functions (6 functions)
  - DynamoDB tables (6 tables)
  - S3 buckets (2 buckets)
  - API Gateway endpoints

---

## 🚀 Quick Start

### Step 1: Clone and Setup

```bash
# Clone repository
git clone <repository-url>
cd codepartner

# Install dependencies
npm install

# Install Python dependencies for Lambda functions
cd backend/functions
pip install -r requirements.txt -t .
cd ../..
```

### Step 2: Configure AWS Credentials

```bash
# Configure AWS CLI (if not already done)
aws configure

# You'll need:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region (us-east-1 recommended)
# - Output format (json)
```

### Step 3: Setup Environment Variables

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your AWS details
# See ENVIRONMENT_SETUP.md for detailed instructions
```

### Step 4: Deploy AWS Infrastructure

```bash
# Deploy using AWS SAM
cd backend
sam build
sam deploy --guided

# Follow prompts:
# - Stack name: codepartner-dev
# - AWS Region: us-east-1
# - Confirm changes: Y
# - Allow SAM CLI IAM role creation: Y
# - Save arguments to config: Y
```

### Step 5: Run VS Code Extension

```bash
# Open extension in VS Code
code vscode-extension/

# Press F5 to launch Extension Development Host
# Test the extension in the new VS Code window
```

### Step 6: Run Web Dashboard (Optional)

```bash
# Start dashboard development server
cd web-dashboard
npm install
npm run dev

# Open http://localhost:3000
```

---

## 📁 Project Structure

```
codepartner/
├── vscode-extension/          # VS Code Extension (TypeScript)
│   ├── src/
│   │   ├── extension.ts       # Main entry point
│   │   ├── components/        # Core components
│   │   ├── services/          # API clients
│   │   └── utils/             # Utilities
│   ├── package.json
│   └── tsconfig.json
│
├── backend/                   # AWS Lambda Functions (Python)
│   ├── functions/
│   │   ├── signal_detector/   # Time-waste detection
│   │   ├── production_predictor/  # Risk prediction
│   │   ├── voice_explainer/   # Voice generation
│   │   ├── context_analyzer/  # Codebase analysis
│   │   ├── session_analyzer/  # Retrospectives
│   │   └── adaptive_mentor/   # Skill adaptation
│   ├── shared/                # Shared utilities
│   ├── template.yaml          # SAM template
│   └── requirements.txt
│
├── web-dashboard/             # React Dashboard
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
│
├── infrastructure/            # CloudFormation templates
│   ├── dynamodb.yaml
│   ├── s3.yaml
│   └── cognito.yaml
│
├── docs/                      # Documentation
│   ├── API.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
│
├── .env.example               # Environment template
├── README.md                  # This file
├── ENVIRONMENT_SETUP.md       # Detailed setup guide
└── IMPLEMENTATION_TRACKER.md  # Progress tracking
```

---

## 🔑 Environment Variables

### Required Variables

Create a `.env` file in the root directory with these variables:

```bash
# AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here
AWS_REGION=us-east-1
AWS_ACCOUNT_ID=your_account_id_here

# AWS Bedrock
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
BEDROCK_REGION=us-east-1

# DynamoDB Tables (auto-generated after deployment)
DYNAMODB_USERS_TABLE=CodePartner-Users-dev
DYNAMODB_SESSIONS_TABLE=CodePartner-Sessions-dev
DYNAMODB_SIGNALS_TABLE=CodePartner-Signals-dev
DYNAMODB_RISKS_TABLE=CodePartner-ProductionRisks-dev
DYNAMODB_SKILLS_TABLE=CodePartner-Skills-dev
DYNAMODB_CONTEXT_TABLE=CodePartner-Context-dev

# S3 Buckets (auto-generated after deployment)
S3_AUDIO_BUCKET=codepartner-audio-dev-<account-id>
S3_CONTEXT_BUCKET=codepartner-context-dev-<account-id>

# API Gateway (auto-generated after deployment)
API_GATEWAY_URL=https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/dev
API_GATEWAY_STAGE=dev

# Cognito (auto-generated after deployment)
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1

# Amazon Polly
POLLY_REGION=us-east-1
```

**📖 See [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md) for detailed instructions on obtaining each value.**

---

## 🧪 Testing

### Run Unit Tests

```bash
# Backend tests
cd backend
pytest tests/

# Extension tests
cd vscode-extension
npm test
```

### Run Integration Tests

```bash
# Full end-to-end test
npm run test:e2e
```

### Manual Testing Checklist

- [ ] Extension activates in VS Code
- [ ] Time-waste detection triggers after 15 minutes
- [ ] Production risk alerts appear for vulnerable code
- [ ] Voice explanations play in selected language
- [ ] Session retrospective generates after session end
- [ ] Dashboard displays user progress

---

## 📚 Documentation

- **[ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md)** - Detailed AWS setup instructions
- **[IMPLEMENTATION_TRACKER.md](./IMPLEMENTATION_TRACKER.md)** - Development progress
- **[docs/API.md](./docs/API.md)** - API endpoints documentation
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - System architecture details
- **[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)** - Deployment guide

---

## 🐛 Troubleshooting

### Common Issues

**Issue:** Extension doesn't activate
- **Solution:** Check VS Code version (must be 1.70+), reload window

**Issue:** AWS credentials not found
- **Solution:** Run `aws configure` and verify credentials

**Issue:** Bedrock access denied
- **Solution:** Enable Bedrock in AWS console, request Claude 3 Sonnet access

**Issue:** Lambda function timeout
- **Solution:** Increase timeout in template.yaml (default: 30s)

**Issue:** DynamoDB table not found
- **Solution:** Verify deployment completed successfully, check table names

---

## 🤝 Contributing

This is a hackathon project with a 3-day timeline. Contributions welcome after initial release!

---

## 📄 License

MIT License - See LICENSE file for details

---

## 👥 Team

Built for AI for Bharat Hackathon by AWS

---

## 🙏 Acknowledgments

- AWS for Bedrock Claude and serverless infrastructure
- VS Code Extension API
- Indian developer community

---

**Status:** 🚧 Day 1 - Infrastructure Setup
**Next:** Deploy AWS resources and test basic extension

*Last Updated: 2026-02-26*
