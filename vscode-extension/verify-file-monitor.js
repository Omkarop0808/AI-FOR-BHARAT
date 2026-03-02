/**
 * File Monitor Verification Script
 * 
 * This script performs automated checks on the FileMonitor implementation
 * to verify it meets the checkpoint requirements.
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 File Monitor Verification Script\n');
console.log('=' .repeat(60));

// Check 1: Verify FileMonitor.ts exists and is compiled
console.log('\n✅ Check 1: FileMonitor Implementation');
console.log('-'.repeat(60));

const sourceFile = path.join(__dirname, 'src', 'services', 'FileMonitor.ts');
const compiledFile = path.join(__dirname, 'out', 'services', 'FileMonitor.js');

if (fs.existsSync(sourceFile)) {
    console.log('✅ Source file exists: src/services/FileMonitor.ts');
} else {
    console.log('❌ Source file missing: src/services/FileMonitor.ts');
}

if (fs.existsSync(compiledFile)) {
    console.log('✅ Compiled file exists: out/services/FileMonitor.js');
} else {
    console.log('❌ Compiled file missing: out/services/FileMonitor.js');
}

// Check 2: Verify key features in source code
console.log('\n✅ Check 2: Key Features Implementation');
console.log('-'.repeat(60));

const sourceCode = fs.readFileSync(sourceFile, 'utf8');

const features = [
    {
        name: 'File Watcher Initialization',
        pattern: /createFileSystemWatcher/,
        requirement: '5.1'
    },
    {
        name: '30-Second Debouncing',
        pattern: /debounceDelay\s*=\s*30000/,
        requirement: '5.2'
    },
    {
        name: 'Context Extraction Method',
        pattern: /extractCodeContext/,
        requirement: '5.3'
    },
    {
        name: 'File Change Tracking',
        pattern: /handleFileChange/,
        requirement: '5.4'
    },
    {
        name: 'Typing Activity Tracking',
        pattern: /handleTextChange/,
        requirement: '5.5'
    },
    {
        name: 'Debugging Activity Tracking',
        pattern: /onDidStartDebugSession/,
        requirement: '5.5'
    },
    {
        name: 'Idle Detection',
        pattern: /startIdleDetection/,
        requirement: '5.6'
    },
    {
        name: 'Repetitive Action Detection',
        pattern: /detectRepetitiveActions/,
        requirement: '5.6'
    },
    {
        name: 'Activity Log Management',
        pattern: /activityLog\.length\s*>\s*1000/,
        requirement: '5.7 (Memory Management)'
    },
    {
        name: 'Resource Disposal',
        pattern: /dispose\(\)/,
        requirement: '5.7 (Performance)'
    },
    {
        name: 'VS Code Symbol Provider',
        pattern: /executeDocumentSymbolProvider/,
        requirement: '5.3'
    },
    {
        name: 'Code Snippet Extraction',
        pattern: /code_snippet/,
        requirement: '5.3'
    }
];

let passCount = 0;
let failCount = 0;

features.forEach(feature => {
    if (feature.pattern.test(sourceCode)) {
        console.log(`✅ ${feature.name} (Req ${feature.requirement})`);
        passCount++;
    } else {
        console.log(`❌ ${feature.name} (Req ${feature.requirement})`);
        failCount++;
    }
});

// Check 3: Verify debouncing logic
console.log('\n✅ Check 3: Debouncing Logic');
console.log('-'.repeat(60));

const debouncePattern = /scheduleAnalysis.*\{[\s\S]*?clearTimeout[\s\S]*?setTimeout[\s\S]*?debounceDelay/;
if (debouncePattern.test(sourceCode)) {
    console.log('✅ Debouncing logic implemented correctly');
    console.log('   - Clears existing timer on new changes');
    console.log('   - Sets new 30-second timer');
    passCount++;
} else {
    console.log('❌ Debouncing logic incomplete');
    failCount++;
}

// Check 4: Verify context extraction details
console.log('\n✅ Check 4: Context Extraction Details');
console.log('-'.repeat(60));

const contextFields = [
    'file_path',
    'language',
    'line_number',
    'code_snippet',
    'function_name',
    'class_name',
    'full_name'
];

contextFields.forEach(field => {
    if (sourceCode.includes(field)) {
        console.log(`✅ Extracts: ${field}`);
        passCount++;
    } else {
        console.log(`❌ Missing: ${field}`);
        failCount++;
    }
});

// Check 5: Verify activity tracking
console.log('\n✅ Check 5: Activity Tracking');
console.log('-'.repeat(60));

const activityTypes = [
    'file_change',
    'typing',
    'debugging',
    'idle',
    'repetitive'
];

activityTypes.forEach(type => {
    if (sourceCode.includes(`'${type}'`)) {
        console.log(`✅ Tracks: ${type} activity`);
        passCount++;
    } else {
        console.log(`❌ Missing: ${type} activity`);
        failCount++;
    }
});

// Check 6: Verify performance optimizations
console.log('\n✅ Check 6: Performance Optimizations');
console.log('-'.repeat(60));

const optimizations = [
    {
        name: 'Activity log size limit (1000 entries)',
        pattern: /activityLog\.length\s*>\s*1000/
    },
    {
        name: 'Typing pattern cleanup (5 minutes)',
        pattern: /5\s*\*\s*60\s*\*\s*1000/
    },
    {
        name: 'Idle threshold (5 minutes)',
        pattern: /IDLE_THRESHOLD\s*=\s*5\s*\*\s*60\s*\*\s*1000/
    },
    {
        name: 'Resource disposal on stop',
        pattern: /stop\(\)[\s\S]*?dispose\(\)/
    }
];

optimizations.forEach(opt => {
    if (opt.pattern.test(sourceCode)) {
        console.log(`✅ ${opt.name}`);
        passCount++;
    } else {
        console.log(`❌ ${opt.name}`);
        failCount++;
    }
});

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 VERIFICATION SUMMARY');
console.log('='.repeat(60));
console.log(`✅ Passed: ${passCount}`);
console.log(`❌ Failed: ${failCount}`);
console.log(`📈 Success Rate: ${Math.round((passCount / (passCount + failCount)) * 100)}%`);

if (failCount === 0) {
    console.log('\n🎉 All checks passed! FileMonitor is ready for manual testing.');
    console.log('\n📋 Next Steps:');
    console.log('   1. Press F5 to launch Extension Development Host');
    console.log('   2. Follow the test plan in FILE_MONITOR_TEST_RESULTS.md');
    console.log('   3. Verify file watching, debouncing, and context extraction');
    process.exit(0);
} else {
    console.log('\n⚠️  Some checks failed. Review the implementation before testing.');
    process.exit(1);
}
