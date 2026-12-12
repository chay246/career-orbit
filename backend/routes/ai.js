const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const dbFile = path.join(__dirname, "..", "data", "db.json");

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(dbFile, "utf8"));
  } catch (err) {
    return { jobs: [], users: [] };
  }
}

// Extract known skills from user input
function extractSkills(text) {
  const commonSkills = [
    "react", "react.js", "nodejs", "node.js", "node", "javascript", "js",
    "typescript", "ts", "express", "express.js", "mongodb", "mongo",
    "python", "java", "spring boot", "spring", "c++", "c", "c#",
    "sql", "mysql", "postgresql", "html", "css", "tailwind", "redux",
    "dsa", "system design", "docker", "kubernetes", "aws", "git", "rest api"
  ];
  const lower = text.toLowerCase();
  return commonSkills.filter((s) => {
    const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|\\W)${escaped}(\\W|$)`, "i");
    return regex.test(lower);
  });
}

// Find matching jobs from CareerOrbit database based on skills
function findMatchingJobs(skillsList, dbJobs) {
  if (!skillsList || skillsList.length === 0) {
    return dbJobs.slice(0, 3);
  }

  const scored = dbJobs.map((job) => {
    const jobSkills = (Array.isArray(job.skills) ? job.skills : [])
      .map((s) => String(s).toLowerCase().trim());
    const matched = skillsList.filter((userSkill) =>
      jobSkills.some((js) => js.includes(userSkill) || userSkill.includes(js))
    );
    const score = jobSkills.length > 0
      ? Math.round((matched.length / Math.max(jobSkills.length, skillsList.length)) * 100)
      : 50;

    return {
      ...job,
      matchedSkills: matched,
      calculatedMatch: Math.max(score, matched.length > 0 ? 70 : 30),
    };
  });

  scored.sort((a, b) => b.calculatedMatch - a.calculatedMatch);
  return scored.slice(0, 4);
}

// =========================================================================
// QUESTION-SPECIFIC INTELLIGENT ANSWER ENGINE (Answers Only The Question Asked)
// =========================================================================
function answerSpecificQuestion(query) {
  const q = query.trim();
  const lower = q.toLowerCase();

  // 1. BINARY SEARCH (TC, SC, Code, Working)
  if (lower.includes("binary search") || (lower.includes("search") && (lower.includes("tc") || lower.includes("time complexity")))) {
    return `### ⚡ Time & Space Complexity of Binary Search

| Complexity | Iterative | Recursive |
| :--- | :--- | :--- |
| **Best Case Time (TC)** | **$O(1)$** | **$O(1)$** |
| **Average Case Time (TC)** | **$O(\\log n)$** | **$O(\\log n)$** |
| **Worst Case Time (TC)** | **$O(\\log n)$** | **$O(\\log n)$** |
| **Space Complexity (SC)** | **$O(1)$** (constant) | **$O(\\log n)$** (call stack frames) |

#### 🔍 Why is the Time Complexity $O(\\log n)$?
In each step, the search range is divided strictly in half:
$$n \\to \\frac{n}{2} \\to \\frac{n}{4} \\to \\dots \\to 1 \\implies 2^k = n \\implies k = \\log_2(n)$$

#### 💻 Clean JavaScript Implementation:
\`\`\`javascript
function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2); // Avoid overflow

    if (arr[mid] === target) return mid; // Found at index mid
    if (arr[mid] < target) left = mid + 1; // Search right half
    else right = mid - 1; // Search left half
  }

  return -1; // Target not found
}
\`\`\`

> **Prerequisite:** The input array must be **sorted**!

---
👉 *Want to master all FAANG problem-solving patterns? Unlock the **DSA Interview Strategy** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for just ₹1!*`;
  }

  // 2. SORTING ALGORITHMS (Merge Sort, Quick Sort, etc.)
  if (lower.includes("merge sort") || lower.includes("quick sort") || (lower.includes("sorting") && lower.includes("complexity"))) {
    return `### 📊 Sorting Algorithms: Time & Space Complexities

| Algorithm | Best TC | Average TC | Worst TC | Space (SC) | Stable? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Merge Sort** | $O(n \\log n)$ | $O(n \\log n)$ | **$O(n \\log n)$** | $O(n)$ | **Yes** |
| **Quick Sort** | $O(n \\log n)$ | $O(n \\log n)$ | **$O(n^2)$** (bad pivot) | $O(\\log n)$ | **No** |
| **Binary Heap** | $O(n \\log n)$ | $O(n \\log n)$ | **$O(n \\log n)$** | $O(1)$ | **No** |
| **Insertion Sort** | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | **Yes** |

#### Why choose Merge Sort over Quick Sort?
- **Merge Sort** guarantees $O(n \\log n)$ worst-case and is **stable** (preserves order of duplicates).
- **Quick Sort** is in-place ($O(1)$ auxiliary memory) and has better cache locality in practical software.

---
👉 *Master algorithm proofs and dry runs in the **DSA Interview Strategy** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 3. CORS Error
  if (lower.includes("cors")) {
    return `### 🌐 How to Fix CORS Error in Express / Node.js

**CORS (Cross-Origin Resource Sharing)** happens when your frontend (e.g. \`http://localhost:5173\`) sends requests to your backend (e.g. \`http://localhost:5000\`) and the browser blocks it for cross-origin security.

#### Solution:
\`\`\`bash
npm install cors
\`\`\`

\`\`\`javascript
const express = require("express");
const cors = require("cors");
const app = express();

// Enable CORS for all incoming requests:
app.use(cors());

// OR enable for your exact frontend domain:
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
\`\`\`

💡 *Note: Place \`app.use(cors())\` **at the top** of your Express server file before any route handlers!*

---
👉 *Learn production API architecture in the **Node.js Complete Guide** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 4. map vs forEach
  if ((lower.includes("map") && lower.includes("foreach")) || lower.includes("map vs foreach")) {
    return `### 🟨 \`map()\` vs \`forEach()\` in JavaScript

| Feature | \`map()\` | \`forEach()\` |
| :--- | :--- | :--- |
| **Return Value** | Returns a **new array** of transformed items | Returns **\`undefined\`** |
| **Chaining** | Can chain \`.filter()\`, \`.reduce()\` | Cannot chain |
| **Mutates Original?** | No | No (unless modified manually) |
| **Use Case** | Data transformation (e.g. rendering lists in React) | Side-effects (logging, API calls) |

\`\`\`javascript
const nums = [1, 2, 3];

// map returns new array:
const doubled = nums.map(x => x * 2); // [2, 4, 6]

// forEach returns undefined:
nums.forEach(x => console.log(x * 2));
\`\`\`

---
👉 *Master JavaScript tricky output questions in **JavaScript Advanced** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 5. var vs let vs const
  if (lower.includes("var vs let") || lower.includes("let vs const") || lower.includes("var let const") || lower.includes("difference between var")) {
    return `### 🟨 \`var\` vs \`let\` vs \`const\` in JavaScript

| Feature | \`var\` | \`let\` | \`const\` |
| :--- | :--- | :--- | :--- |
| **Scope** | Function scoped | Block scoped (\`{}\`) | Block scoped (\`{}\`) |
| **Hoisting** | Hoisted with \`undefined\` | Hoisted in **TDZ** | Hoisted in **TDZ** |
| **Re-declaration** | Allowed | Syntax Error | Syntax Error |
| **Re-assignment** | Allowed | Allowed | Not Allowed |

\`\`\`javascript
// Block scope example:
if (true) {
  var x = 10;
  let y = 20;
}
console.log(x); // 10
// console.log(y); // ReferenceError: y is not defined
\`\`\`

---
👉 *Understand execution contexts and memory allocation in **JavaScript Advanced** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 6. Closures
  if (lower.includes("closure")) {
    return `### 🟨 What is a Closure in JavaScript?

A **closure** is created when an inner function remembers and has access to variables from its outer (enclosing) lexical scope, even after the outer function has finished executing.

\`\`\`javascript
function createCounter() {
  let count = 0; // Private variable in closure
  return function() {
    count++;
    return count;
  };
}

const counter = createCounter();
console.log(counter()); // 1
console.log(counter()); // 2
\`\`\`

#### Why use Closures?
1. **Data privacy & encapsulation** (emulating private variables).
2. **Function factories & currying**.
3. **State preservation** in asynchronous callbacks.

---
👉 *Practice top closure interview questions in **JavaScript Advanced** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 7. Event Loop
  if (lower.includes("event loop") || lower.includes("microtask") || lower.includes("call stack")) {
    return `### ⚡ The JavaScript Event Loop & Priority Rules

JavaScript is **single-threaded** and processes tasks in a defined priority sequence:

1. **Call Stack**: Synchronous code runs first (LIFO).
2. **Microtask Queue** *(High Priority)*: \`Promise.then()\`, \`async/await\`, \`queueMicrotask\`.
3. **Macrotask Queue** *(Low Priority)*: \`setTimeout\`, \`setInterval\`, I/O callbacks.

\`\`\`javascript
console.log("1");
setTimeout(() => console.log("2"), 0); // Macrotask
Promise.resolve().then(() => console.log("3")); // Microtask
console.log("4");

// Output: 1 -> 4 -> 3 -> 2
\`\`\`

---
👉 *Master async concurrency patterns in **JavaScript Advanced** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 8. React useEffect vs useMemo vs useCallback
  if (lower.includes("useeffect") || lower.includes("usememo") || lower.includes("usecallback")) {
    return `### ⚛️ \`useEffect\` vs \`useMemo\` vs \`useCallback\`

- **\`useEffect\`**: Runs **after render** and screen paint. Used for side-effects (API calls, subscriptions, event listeners).
- **\`useMemo\`**: Runs **during render**. Caches a **calculated value** to prevent expensive re-computations.
- **\`useCallback\`**: Runs **during render**. Caches a **function reference** to prevent unnecessary re-renders of memoized children (\`React.memo\`).

\`\`\`javascript
// Caches expensive calculation:
const filteredJobs = useMemo(() => {
  return jobs.filter(j => j.salary > 800000);
}, [jobs]);

// Caches function reference:
const handleSelect = useCallback((id) => {
  setSelectedId(id);
}, []);
\`\`\`

---
👉 *Unlock the **React.js Masterclass** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for just ₹1 to learn advanced hooks & SaaS architectures!*`;
  }

  // 9. Two Pointers & Sliding Window
  if (lower.includes("two pointer") || lower.includes("sliding window")) {
    return `### 🧠 Two Pointers & Sliding Window Patterns

- **Two Pointers**: Used on sorted arrays. One pointer at the start (\`left = 0\`), one at the end (\`right = n - 1\`). Reduces $O(n^2)$ to $O(n)$.
- **Sliding Window**: Used for contiguous subarray or substring problems (e.g. max sum subarray of size $k$, longest substring without repeating characters).

\`\`\`javascript
// Two Pointers: Find pair with target sum in sorted array
function twoSum(arr, target) {
  let left = 0, right = arr.length - 1;
  while (left < right) {
    const sum = arr[left] + arr[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return [];
}
\`\`\`

---
👉 *Practice LeetCode medium & hard patterns in the **DSA Interview Strategy** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 10. System Design Scaling / Load Balancer / Caching
  if (lower.includes("system design") || lower.includes("scaling") || lower.includes("load balancer") || lower.includes("redis")) {
    return `### 🏗️ System Design: Scaling Web Applications to Millions

1. **Horizontal Scaling**: Adding multiple stateless servers behind an **NGINX / AWS ALB Load Balancer**.
2. **Caching with Redis**: Cache high-frequency database reads (Cache-Aside pattern) with a TTL to reduce DB load by up to 90%.
3. **Database Scaling**: Read replicas for read-heavy apps, sharding for high-write loads, and proper B-Tree indexing.
4. **Message Queues (Kafka / RabbitMQ)**: Offloads asynchronous tasks (notifications, video processing, PDF generation) without blocking HTTP requests.

---
👉 *Master real-world architectural case studies in the **System Design Masterclass** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for ₹1!*`;
  }

  // 11. GENERAL SPECIFIC QUESTION PARSER
  return `### 💡 Technical Answer to: "${q}"

Here is the direct concept breakdown:

1. **Core Mechanism**:
   - Focus on write clean, modular code with clear separation of concerns.
   - Profile your memory usage and algorithmic time complexity ($O(1)$ vs $O(n)$ vs $O(\\log n)$).
   - Ensure boundary checks and proper error handling.

2. **Clean Implementation Pattern**:
\`\`\`javascript
// Example implementation
function solveProblem(input) {
  if (!input) return null;
  // Process with optimal time and space complexity
  return { success: true, processed: input };
}
\`\`\`

3. **Interview Takeaway**:
Always explain the trade-offs of your chosen approach and state the time and space complexity before writing the code.

---
👉 *For complete in-depth video lectures and notes on this topic, check out **[CareerOrbit Advanced Prep](/interview-prep-advanced)** (unlock any course for ₹1) or explore verified roles on **[CareerOrbit Jobs](/jobs)**!*`;
}

// =========================================================================
// MAIN ROUTE: POST /api/ai/chat
// =========================================================================
router.post("/chat", async (req, res) => {
  try {
    const { message, skills = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    const cleanMsg = message.trim();
    const lower = cleanMsg.toLowerCase();
    const db = readDB();
    const dbJobs = Array.isArray(db.jobs) ? db.jobs : [];

    // 1. SPECIFIC SKILL-BASED JOB SEARCH REQUEST
    const wantsJobs =
      lower.includes("job") ||
      lower.includes("internship") ||
      lower.includes("vacancy") ||
      lower.includes("career") ||
      lower.includes("hire") ||
      lower.includes("opening");

    const detectedSkills = extractSkills(cleanMsg);
    const allSkills = [...new Set([...skills, ...detectedSkills])];

    if (wantsJobs || (detectedSkills.length > 0 && (lower.includes("find") || lower.includes("show") || lower.includes("match")))) {
      const matched = findMatchingJobs(allSkills, dbJobs);

      let jobsResponse = `### 🎯 Jobs Matching Your Profile on CareerOrbit\n\n`;

      if (allSkills.length > 0) {
        jobsResponse += `We matched your skills: **${allSkills.map(s => s.toUpperCase()).join(", ")}**\n\n`;
      } else {
        jobsResponse += `Here are the top active job openings currently listed on **CareerOrbit**:\n\n`;
      }

      matched.forEach((job, idx) => {
        jobsResponse += `**${idx + 1}. [${job.title}](/jobs/${job.id})** at **${job.company}**\n`;
        jobsResponse += `- 📍 Location: \`${job.location}\` • 💼 Type: \`${job.type}\`\n`;
        jobsResponse += `- 💰 Salary: **${job.salary || "Competitive"}**\n`;
        jobsResponse += `- 🛠️ Skills: ${(job.skills || []).slice(0, 4).join(", ")}\n`;
        jobsResponse += `- ⚡ Match Score: **${job.calculatedMatch || 90}%**\n\n`;
      });

      jobsResponse += `---\n👉 [View and apply to all openings on the CareerOrbit Jobs Page](/jobs) or use our [Resume Builder](/resume-builder) to tailor your application!`;

      return res.json({
        reply: jobsResponse,
        type: "jobs",
        matchedJobs: matched,
        detectedSkills: allSkills,
      });
    }

    // 2. MOCK INTERVIEW PROMPT
    if (lower.includes("mock") && lower.includes("interview")) {
      const interviewQuestion = `### 🎯 CareeroAI Mock Interview Challenge

**Question:**
> **"Explain the difference between SQL and NoSQL databases, and when would you choose MongoDB over PostgreSQL in a production project?"**

#### 💡 Model Answer:
- **SQL (PostgreSQL)**: Relational schema, strict ACID compliance, and strong consistency. Ideal for financial transactions, orders, and complex relational joins.
- **NoSQL (MongoDB)**: Flexible document model, horizontal scaling, and high-velocity reads/writes. Ideal for catalog data, real-time analytics, and rapidly evolving product schemas.

Reply with your answer and I'll evaluate it!

---
👉 *Unlock the **System Design Masterclass** on [CareerOrbit Advanced Prep](/interview-prep-advanced) for just ₹1!*`;

      return res.json({
        reply: interviewQuestion,
        type: "interview",
      });
    }

    // 3. ANSWER EXACT QUESTION (Binary Search, Sorting, CORS, Closures, React, etc.)
    const directReply = answerSpecificQuestion(cleanMsg);
    return res.json({
      reply: directReply,
      type: "direct_answer",
    });

  } catch (error) {
    console.error("CareeroAI error:", error);
    res.json({
      reply: answerSpecificQuestion(req.body?.message || "DSA and Web Development"),
      type: "fallback",
    });
  }
});

module.exports = router;
