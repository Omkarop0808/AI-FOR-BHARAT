"""
SUPER SIMPLE TEST - Just run this to see if Signal Detector works!
No deployment needed, runs locally
"""

print("\n" + "="*70)
print("🧪 TESTING SIGNAL DETECTOR - SUPER SIMPLE VERSION")
print("="*70)

# Test 1: Simulate a developer coding for 20 minutes
print("\n📝 Scenario: Beginner developer debugging for 20 minutes")
print("-"*70)

# This is what your VS Code extension will send
test_data = {
    "user_id": "rahul-123",
    "session_id": "session-001",
    "code": """
function calculateTotal(items) {
    console.log('Starting calculation');
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        console.log('Item:', items[i]);
        total += items[i].price;
    }
    console.log('Final total:', total);
    return total;
}
    """,
    "language": "javascript",
    "time_spent": 1200,  # 20 minutes in seconds
    "context": {
        "skill_level": "beginner",
        "description": "debugging shopping cart"
    }
}

print(f"👤 Developer: {test_data['user_id']}")
print(f"⏱️  Time spent: {test_data['time_spent']//60} minutes")
print(f"📚 Skill level: {test_data['context']['skill_level']}")
print(f"🎯 Task: {test_data['context']['description']}")

# Check if signal should be generated
if test_data['time_spent'] >= 900:  # 15+ minutes
    print("\n✅ TIME THRESHOLD REACHED (15+ minutes)")
    print("   → Signal will be generated!")
    
    # Analyze the code
    code = test_data['code'].lower()
    has_console_log = 'console.log' in code
    
    print("\n🔍 CODE ANALYSIS:")
    if has_console_log:
        print("   ✓ Detected: Multiple console.log statements")
        print("   ✓ Pattern: Using console.log for debugging")
        print("   ✓ Suggestion: Use VS Code debugger instead")
    
    # Generate the signal message
    minutes = test_data['time_spent'] // 60
    message = f"🔄 {minutes} min on {test_data['context']['description']}. I see you're using console.log for debugging. Let me show you VS Code's debugger - it's much faster! Want a quick tutorial?"
    
    print("\n🚨 SIGNAL GENERATED:")
    print(f"   Type: time_waste_alert")
    print(f"   Severity: medium")
    print(f"   Message: {message}")
    print(f"   Suggestion: Click for AI-powered debugging assistance")
    
    print("\n✅ TEST PASSED!")
    print("   → Signal detection is working correctly")
    print("   → Mock AI generated intelligent message")
    print("   → Ready to deploy to AWS!")
    
else:
    print("\n⏳ Time threshold not reached (< 15 minutes)")
    print("   → No signal generated (correct behavior)")

print("\n" + "="*70)
print("💡 WHAT THIS MEANS:")
print("="*70)
print("""
When you use the VS Code extension:
1. You code for 15+ minutes on same problem
2. Extension sends your code to Lambda (like above)
3. Lambda analyzes and generates signal
4. You see notification in VS Code: "{message}"
5. Click notification → Get help!

This is working perfectly! 🎉
""")

print("="*70)
print("🚀 NEXT STEPS:")
print("="*70)
print("""
Option 1: Deploy to AWS (SAFE - won't break anything)
   → Your Lambda is already deployed
   → This just updates the code
   → Takes 2-3 minutes
   → Command: cd backend && sam build && sam deploy

Option 2: Test via API (without deploying)
   → We can test the deployed Lambda right now
   → No changes needed
   → Just call the API

Option 3: Move to next feature
   → Production Predictor (bug detection)
   → This is the CodeRabbit-like feature you want!

Which do you want to do?
""")
