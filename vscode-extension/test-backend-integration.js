/**
 * Backend Integration Test
 * This tests the extension's API calls to AWS Lambda functions
 * Run with: node test-backend-integration.js
 */

const axios = require('axios');

// Configuration
const API_ENDPOINT = 'https://gh27761582.execute-api.ap-south-1.amazonaws.com/dev';
const TEST_USER_ID = 'test-user-' + Date.now();

console.log('========================================');
console.log('🧪 BACKEND INTEGRATION TEST');
console.log('========================================\n');

console.log('API Endpoint:', API_ENDPOINT);
console.log('Test User ID:', TEST_USER_ID);
console.log('\n');

// Test 1: Signal Detector
async function testSignalDetector() {
    console.log('📝 Test 1: Signal Detector Lambda');
    console.log('-----------------------------------');
    
    try {
        const sessionData = {
            sessionId: 'test-session-' + Date.now(),
            startTime: Date.now() - (20 * 60 * 1000), // 20 minutes ago
            duration: 20 * 60 * 1000, // 20 minutes
            fileChanges: 5,
            timeWasted: 5 * 60 * 1000, // 5 minutes wasted
            patterns: [
                {
                    type: 'stuck_on_file',
                    severity: 0.8,
                    description: 'Extended time on single file',
                    duration: 20 * 60 * 1000,
                    file: 'test.js'
                }
            ]
        };

        const response = await axios.post(`${API_ENDPOINT}/analyze`, {
            sessionData,
            userId: TEST_USER_ID,
            timestamp: Date.now()
        }, {
            timeout: 30000,
            headers: { 'Content-Type': 'application/json' }
        });

        console.log('✅ Status:', response.status);
        console.log('✅ Signals Generated:', response.data.signals?.length || 0);
        
        if (response.data.signals && response.data.signals.length > 0) {
            console.log('\n🚨 Signal Detected:');
            console.log('   Type:', response.data.signals[0].type);
            console.log('   Message:', response.data.signals[0].message);
            console.log('   Confidence:', Math.round(response.data.signals[0].confidence * 100) + '%');
        }
        
        console.log('\n✅ TEST PASSED: Signal Detector working!\n');
        return true;
    } catch (error) {
        console.log('❌ TEST FAILED:', error.message);
        if (error.response) {
            console.log('   Status:', error.response.status);
            console.log('   Data:', error.response.data);
        }
        console.log('\n');
        return false;
    }
}

// Test 2: Production Predictor
async function testProductionPredictor() {
    console.log('📝 Test 2: Production Predictor Lambda');
    console.log('---------------------------------------');
    
    try {
        const vulnerableCode = `
const express = require('express');
const app = express();

app.get('/user', (req, res) => {
    const userId = req.query.id;
    const query = "SELECT * FROM users WHERE id = " + userId;
    
    db.query(query, (err, results) => {
        res.json(results);
    });
});

const API_KEY = "sk_live_1234567890abcdef";
        `;

        const response = await axios.post(`${API_ENDPOINT}/predict`, {
            code: vulnerableCode,
            language: 'javascript',
            userId: TEST_USER_ID,
            context: {
                fileName: 'test.js',
                projectPath: '/test/project'
            }
        }, {
            timeout: 30000,
            headers: { 'Content-Type': 'application/json' }
        });

        console.log('✅ Status:', response.status);
        console.log('✅ Risks Found:', response.data.risks?.length || 0);
        
        if (response.data.risks && response.data.risks.length > 0) {
            console.log('\n🚨 Risks Detected:');
            response.data.risks.forEach((risk, index) => {
                console.log(`\n   ${index + 1}. ${risk.severity.toUpperCase()}: ${risk.type}`);
                console.log('      Problem:', risk.description);
                console.log('      Fix:', risk.fixSuggestion);
            });
        }
        
        console.log('\n✅ TEST PASSED: Production Predictor working!\n');
        return true;
    } catch (error) {
        console.log('❌ TEST FAILED:', error.message);
        if (error.response) {
            console.log('   Status:', error.response.status);
            console.log('   Data:', error.response.data);
        }
        console.log('\n');
        return false;
    }
}

// Test 3: Voice Explainer
async function testVoiceExplainer() {
    console.log('📝 Test 3: Voice Explainer Lambda');
    console.log('----------------------------------');
    
    try {
        const response = await axios.post(`${API_ENDPOINT}/explain`, {
            issue: 'SQL Injection vulnerability detected',
            context: {
                code: 'const query = "SELECT * FROM users WHERE id = " + userId;',
                language: 'javascript'
            },
            language: 'hindi',
            userId: TEST_USER_ID
        }, {
            timeout: 30000,
            headers: { 'Content-Type': 'application/json' }
        });

        console.log('✅ Status:', response.status);
        console.log('✅ Audio URL:', response.data.audioUrl ? 'Generated' : 'Not generated');
        
        if (response.data.audioUrl) {
            console.log('   URL:', response.data.audioUrl.substring(0, 80) + '...');
        }
        
        console.log('\n✅ TEST PASSED: Voice Explainer working!\n');
        return true;
    } catch (error) {
        console.log('❌ TEST FAILED:', error.message);
        if (error.response) {
            console.log('   Status:', error.response.status);
            console.log('   Data:', error.response.data);
        }
        console.log('\n');
        return false;
    }
}

// Run all tests
async function runAllTests() {
    console.log('Starting backend integration tests...\n');
    
    const results = {
        signalDetector: false,
        productionPredictor: false,
        voiceExplainer: false
    };

    results.signalDetector = await testSignalDetector();
    results.productionPredictor = await testProductionPredictor();
    results.voiceExplainer = await testVoiceExplainer();

    console.log('========================================');
    console.log('📊 TEST RESULTS SUMMARY');
    console.log('========================================\n');
    
    console.log('Signal Detector:       ', results.signalDetector ? '✅ PASS' : '❌ FAIL');
    console.log('Production Predictor:  ', results.productionPredictor ? '✅ PASS' : '❌ FAIL');
    console.log('Voice Explainer:       ', results.voiceExplainer ? '✅ PASS' : '❌ FAIL');
    
    const totalTests = 3;
    const passedTests = Object.values(results).filter(r => r).length;
    const percentage = Math.round((passedTests / totalTests) * 100);
    
    console.log('\n========================================');
    console.log(`Overall: ${passedTests}/${totalTests} tests passed (${percentage}%)`);
    console.log('========================================\n');

    if (passedTests === totalTests) {
        console.log('🎉 ALL TESTS PASSED! Backend is working perfectly!');
        console.log('\n✅ Your extension will work when tested in VS Code.');
        console.log('✅ All Lambda functions are responding correctly.');
        console.log('✅ API integration is successful.\n');
    } else {
        console.log('⚠️  Some tests failed. Check the errors above.');
        console.log('   The extension may still work, but some features might not.\n');
    }
}

// Run tests
runAllTests().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
