# CodePartner - AI Engineering Guardian

**Your AI-powered engineering mentor for VS Code**

CodePartner is an intelligent VS Code extension that helps students and early-stage developers become strong engineers by detecting time-waste patterns, predicting production failures, and providing multilingual voice explanations.

---

## ✨ Features

### 🔄 Progressive Signal Detection
- Detects when you're stuck or wasting time (15+ minutes)
- Provides contextual, skill-appropriate guidance
- Non-intrusive notifications that help you learn

### 🚨 Production Failure Prediction
- Catches bugs before they reach production
- Detects SQL injection, XSS, performance issues
- Provides fix suggestions with code examples
- Works like CodeRabbit for pre-commit bug detection

### 🔊 Multilingual Voice Explanations
- Audio explanations in Hindi, English, Tamil, Telugu
- Cultural context and relevant examples
- Helps you understand concepts deeply

### 📊 Session Retrospectives
- Tracks your coding habits and productivity
- Shows growth areas and achievements
- Builds better engineering practices over time

---

## 🚀 Quick Start

### Installation

1. Install the extension from VS Code Marketplace
2. Configure your API endpoint (Settings > CodePartner)
3. Start coding!

### First Use

1. Open VS Code
2. Click "Start Session" when prompted
3. Code normally - CodePartner watches in the background
4. Get helpful signals when you're stuck
5. See production risks before you commit

---

## ⚙️ Configuration

Open Settings (Ctrl+,) and search for "CodePartner":

- **API Endpoint**: Your AWS API Gateway URL
- **Language**: Preferred language for explanations (english/hindi/tamil/telugu)
- **Signal Threshold**: Minutes before showing time-waste signal (default: 15)
- **Enabled**: Turn monitoring on/off

---

## 📝 Commands

Access via Command Palette (Ctrl+Shift+P):

- `CodePartner: Start Coding Session` - Begin monitoring
- `CodePartner: End Coding Session` - Stop and view retrospective
- `CodePartner: Check Production Risks` - Analyze current file
- `CodePartner: Show Session Retrospective` - View session insights

---

## 🎯 How It Works

### 1. Time-Waste Detection
- Monitors how long you work on each file
- Detects repetitive failed attempts
- Identifies stuck patterns
- Surfaces helpful signals at the right time

### 2. Production Risk Analysis
- Analyzes code for security vulnerabilities
- Checks for performance issues
- Identifies reliability risks
- Provides specific fix suggestions

### 3. Contextual Learning
- Understands your skill level
- Adapts guidance complexity
- Provides relevant examples
- Tracks your growth over time

---

## 🧪 Example Scenarios

### Scenario 1: Debugging Too Long
```
You've been debugging an API call for 20 minutes...

🔄 Time Alert: I see you're using console.log for debugging. 
Let me show you VS Code's debugger - it's much faster!

[Get Help] [Dismiss] [Remind Later]
```

### Scenario 2: Security Vulnerability
```
🚨 CRITICAL: SQL Injection Vulnerability

Problem: User input directly concatenated to SQL query
Line: 23

Fix: Use parameterized queries:
cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))

[View Fix] [Learn More] [Ignore]
```

### Scenario 3: Session Retrospective
```
📊 Session Summary (2h 30m)
✅ Productivity: 85%
✅ Implemented user authentication
✅ Fixed 3 async/await issues

💡 Recommendations:
- Review async/await patterns
- Add input validation checklist
```

---

## 🏗️ Architecture

### Client (VS Code Extension)
- File monitoring with debouncing
- Time tracking and pattern detection
- UI components for signals and alerts
- API integration with AWS backend

### Backend (AWS Serverless)
- Lambda functions for AI analysis
- DynamoDB for data storage
- S3 for audio files
- Bedrock Claude for intelligent analysis
- Amazon Polly for voice synthesis

---

## 🔒 Privacy & Security

- Your code is analyzed but never stored permanently
- All data encrypted in transit (TLS 1.3) and at rest (AES-256)
- GDPR and Indian data protection law compliant
- You control what data is shared

---

## 🐛 Troubleshooting

### Extension Not Working?
1. Check VS Code version (need 1.70+)
2. Verify API endpoint in settings
3. Check internet connection
4. Restart VS Code

### No Signals Appearing?
1. Verify session is started
2. Check signal threshold setting
3. Work on same file for threshold duration
4. Check console for errors

### API Calls Failing?
1. Verify AWS Lambda functions are deployed
2. Check API endpoint URL
3. Check AWS credentials
4. View Developer Tools (Help > Toggle Developer Tools)

---

## 📚 Learn More

- [Full Documentation](https://github.com/your-repo/docs)
- [Video Tutorial](https://youtube.com/your-video)
- [Report Issues](https://github.com/your-repo/issues)
- [Feature Requests](https://github.com/your-repo/issues/new)

---

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details

---

## 🙏 Acknowledgments

Built for the AI for Bharat Hackathon by AWS

Powered by:
- AWS Bedrock (Claude 3 Sonnet)
- AWS Lambda
- Amazon Polly
- Amazon DynamoDB
- Amazon S3

---

## 📞 Support

- Email: support@codepartner.dev
- Discord: [Join our community](https://discord.gg/codepartner)
- Twitter: [@CodePartnerAI](https://twitter.com/CodePartnerAI)

---

**Happy Coding!** 🚀🇮🇳
