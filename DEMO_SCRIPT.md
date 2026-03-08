# AI FOR BHARAT - 3 MINUTE MENTOR DEMO SCRIPT

---

## DEMO PREP: Code to Type Before You Start

Before the demo, create a file called `demo.js` in VS Code and type this **incomplete function** (this is what the audience sees when you open VS Code):

```javascript
// Student Grade Calculator - AI for Bharat Demo

function calculateStudentGrade(marks) {
  let total = 0;
  for (let i = 0; i < marks.length; i++) {
    total += marks[i];
  }
  let average = total / marks.length;

  // TODO: I want to return the grade based on average
  // but I'm not sure about the logic for Indian grading system
  if (average >= 90) {
    return "A+";
  }
  // ... stuck here, what are the other grade boundaries?
}
```

Leave your cursor on the `// ... stuck here` line. This is the "stuck" state the audience sees.

---

Also create a second function below it (for the Voice Explanation demo):

```javascript
function findDuplicates(arr) {
  const seen = new Set();
  const duplicates = new Set();
  for (const item of arr) {
    if (seen.has(item)) {
      duplicates.add(item);
    }
    seen.add(item);
  }
  return [...duplicates];
}

const students = [
  { name: "Aarav", score: 85 },
  { name: "Priya", score: 92 },
  { name: "Rahul", score: 85 },
  { name: "Devi", score: 78 },
];

const scores = students.map(s => s.score);
console.log("Duplicate scores:", findDuplicates(scores));
```

---

## [0:00 - 0:30] Opening: Problem & Architecture

**[SHOW: architecture diagram on screen]**

"Good morning.

India has 65 million developers - many of them learning to code in tier-2 and tier-3 cities, often in their second or third language. They get stuck, they Google, they waste hours. We asked: what if their IDE could understand what they're trying to do and just... help them?

That's AI for Bharat.

**[POINT to architecture diagram]**

Here's our architecture: the VS Code extension captures real-time coding context - the file, the function, the cursor position, recent edits. That goes to our AI layer which analyzes intent and generates contextual help. All of this syncs back to our web dashboard where the developer can track their entire learning journey over time."

---

## [0:30 - 1:15] Live Demo: VS Code Extension

**[SWITCH to VS Code - the `demo.js` file should be open with cursor on the "stuck" line]**

"Let me show you the core feature - Get Help.

I'm writing a grade calculator function here. I've got the average calculation done, but I'm stuck on the grading boundaries for the Indian system.

Watch what happens when I press one shortcut -

**[PRESS Ctrl+Shift+H]**

The extension captured my code, understood I was building a student grade calculator, and instantly tells me:
- What I was doing - calculating grades based on average marks
- My approach is correct - the loop and average logic are fine
- Here's the exact next step - the complete Indian grading scale
- And a finished code snippet I can insert with one click

**[CLICK 'Insert at cursor' - the completed grade function appears]**

This is not Stack Overflow searching. This is real-time, context-aware mentorship inside the IDE.

Now Voice Explanation - I'll select this `findDuplicates` function

**[SELECT the findDuplicates function, PRESS Ctrl+Shift+E]**

**[VOICE STARTS READING]**

It's now explaining this code like a teacher would - what a Set is, how the duplicate detection works, step by step. A developer in Patna or Coimbatore can switch to Hindi or Tamil and understand in their own language."

---

## [1:15 - 2:00] Live Demo: Web Dashboard

**[SWITCH to browser - web dashboard]**

"Now the web dashboard - this is where the learning journey lives.

**[SHOW signup/login page]**

New developers sign up here. After login, they get a unique token.

**[GO to Settings, show the User Token]**

This token connects their VS Code extension to their dashboard account. Paste it in VS Code settings, and everything syncs automatically.

**[GO to Activity Feed]**

Every Get Help session, every voice explanation, every error the AI caught - it's all logged here, timestamped.

**[GO to Overview page]**

The overview shows sessions, risks, skills progress - all at a glance. A developer can look back and see exactly where they struggled and what they learned.

**[SHOW Skills and Productivity pages]**

We track skill progression over time - debugging, architecture, best practices. The productivity heatmap shows when they're most active and productive."

---

## [2:00 - 2:45] Impact & Differentiation

"What makes this different from GitHub Copilot or ChatGPT?

Three things:

**First - context.** We don't wait for the developer to ask a question. We capture what they're doing - the file, the function, the cursor position, even the errors on screen - and analyze proactively. The developer presses one shortcut and gets exactly the help they need.

**Second - language.** Our voice explanation works in Hindi, Tamil, and Telugu. We're not building for Silicon Valley. We're building for Bhilai, for Coimbatore, for Patna.

**Third - continuity.** The dashboard gives developers a long-term record of their growth. Not just in-the-moment help - actual learning infrastructure. Over time, patterns emerge, growth becomes visible, and every developer has a personal coding coach."

---

## [2:45 - 3:00] Close

"AI for Bharat is AI that actually works for India's developers - in their context, their language, their IDE.

Thank you."

---

## Stage Notes

- Create `demo.js` with BOTH code blocks above before the demo starts
- Place cursor on the `// ... stuck here` comment line
- Have the web dashboard open in a browser tab, already logged in
- Practice the keyboard shortcuts: **Ctrl+Shift+H** (Get Help), **Ctrl+Shift+E** (Voice Explanation)
- Keep both windows ready side by side for quick switching
- Speak naturally, not rushed. 3 minutes is enough if you're focused

### Quick Reference - Keyboard Shortcuts
| Feature | Windows/Linux | Mac |
|---------|--------------|-----|
| Get Help | Ctrl+Shift+H | Cmd+Shift+H |
| Voice Explanation | Ctrl+Shift+E | Cmd+Shift+E |
