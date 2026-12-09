// Single source of truth for the Interview Prep page.
// Adding a category here automatically adds it to the filters and the MCQ quiz.

export const questionCategories = [
  {
    id: "all",
    label: "All Questions",
    icon: "📚",
    description: "Every question across all rounds and topics, in one place.",
  },
  {
    id: "introduction",
    label: "Introduction",
    icon: "👋",
    description: "Nail the first two minutes with a clear, confident self-introduction.",
  },
  {
    id: "javascript",
    label: "JavaScript",
    icon: "🟨",
    description: "Closures, hoisting, async, event loop and output-based questions.",
  },
  {
    id: "react",
    label: "React",
    icon: "⚛️",
    description: "Components, hooks, state, re-renders and performance concepts.",
  },
  {
    id: "html-css",
    label: "HTML & CSS",
    icon: "🎨",
    description: "Semantics, box model, flexbox, grid, specificity and accessibility.",
  },
  {
    id: "technical",
    label: "Technical Round",
    icon: "💻",
    description: "HTTP, REST APIs, Node, databases, Git and engineering fundamentals.",
  },
  {
    id: "dsa",
    label: "DSA Problems",
    icon: "🧠",
    description: "Coding-round patterns with approach, complexity and sample solutions.",
  },
  {
    id: "system-design",
    label: "System Design",
    icon: "🏗️",
    description: "Scaling, caching, load balancing and architecture trade-offs.",
  },
  {
    id: "hr",
    label: "HR Round",
    icon: "💼",
    description: "Salary, gaps, relocation and other common HR questions.",
  },
  {
    id: "behavioral",
    label: "Behavioral",
    icon: "🎯",
    description: "STAR-format answers for situational and personality questions.",
  },
  {
    id: "project",
    label: "Project & Resume",
    icon: "📄",
    description: "Explain your projects, contribution and resume confidently.",
  },
];

const questionBank = {
  introduction: [
    {
      level: "Beginner",
      question: "Tell me about yourself.",
      answer:
        "Use the present → past → future structure. Start with what you do now, add one or two achievements from your past, then explain why this role is the right next step. Keep it between 60 and 90 seconds.",
      points: [
        "Present: your current role, final year, or recent training and key skills.",
        "Past: one project or experience that proves those skills with a result.",
        "Future: why this company and this role excite you.",
      ],
      tip: "Rehearse it, but never memorise it word for word.",
    },
    {
      level: "Beginner",
      question: "Why should we hire you?",
      answer:
        "Connect three things: the role's requirement, a proof point from your experience, and the value you will add in the first few months. Avoid comparing yourself negatively with others.",
      tip: "Example: You need someone who owns features end-to-end; I built and deployed two full-stack projects alone, so I can do that from week one.",
    },
    {
      level: "Beginner",
      question: "What are your greatest strengths?",
      answer:
        "Pick two strengths that match the job description and back each with a short example. For a developer role, good picks are problem solving, ownership, fast learning and clear communication.",
    },
    {
      level: "Beginner",
      question: "What is your biggest weakness?",
      answer:
        "Choose a real but fixable weakness, then show the concrete step you are taking to improve it. Never say 'I have no weakness' or use a fake weakness like perfectionism.",
      tip: "Example: I used to hesitate while presenting. I now demo my projects in weekly team meetings, and it has improved a lot.",
    },
    {
      level: "Beginner",
      question: "Where do you see yourself in five years?",
      answer:
        "Show ambition that aligns with the company. Say you want to become stronger in your craft, take ownership of features, and eventually guide projects or mentor juniors.",
    },
    {
      level: "Beginner",
      question: "Why do you want to join our company?",
      answer:
        "Research the company first. Mention a specific product, tech stack, recent news or value that genuinely interests you, then connect it to your own goals.",
      tip: "Generic answers like 'good company with good culture' sound unprepared.",
    },
    {
      level: "Beginner",
      question: "How would you describe yourself in three words?",
      answer:
        "Pick three traits and give a one-line proof for each. For example: curious (I learn a new concept every week), dependable (I never miss a deadline), and collaborative (I enjoy code reviews).",
    },
    {
      level: "Beginner",
      question: "What are your hobbies and interests?",
      answer:
        "Share one or two genuine hobbies, especially ones that show discipline, creativity or teamwork. Keep it short and be ready to discuss it naturally.",
    },
  ],

  javascript: [
    {
      level: "Beginner",
      question: "What is the difference between var, let and const?",
      answer:
        "var is function-scoped and can be redeclared. let and const are block-scoped and cannot be redeclared in the same scope. let can be reassigned; const cannot be reassigned after initialization.",
      code: `var x = 1;   // function scope\nlet y = 2;   // block scope\nconst z = 3; // block scope, cannot reassign`,
    },
    {
      level: "Beginner",
      question: "What is the difference between == and ===?",
      answer:
        "== compares values after type coercion, while === compares both value and type without coercion. Prefer === to avoid unexpected results, for example 0 == false is true but 0 === false is false.",
    },
    {
      level: "Beginner",
      question: "What is the difference between null and undefined?",
      answer:
        "undefined means a variable has been declared but not assigned a value. null is an explicit assignment meaning 'no value'. typeof null is 'object', which is a well-known JS quirk.",
    },
    {
      level: "Beginner",
      question: "What are the spread and rest operators?",
      answer:
        "Both use three dots. Spread expands iterables into individual elements, for example [...arr]. Rest collects multiple elements into a single array, for example function sum(...numbers).",
      code: `const copy = [...arr];\nfunction sum(...nums) { return nums.reduce((a, b) => a + b, 0); }`,
    },
    {
      level: "Intermediate",
      question: "What is a closure in JavaScript?",
      answer:
        "A closure is a function that remembers variables from its outer scope even after the outer function has finished executing. Closures power data privacy, function factories and callbacks.",
      code: `function counter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = counter();\nnext(); // 1\nnext(); // 2`,
    },
    {
      level: "Intermediate",
      question: "What is hoisting?",
      answer:
        "Declarations are moved to the top of their scope during the creation phase. var and function declarations are hoisted with a value, while let and const are hoisted but stay in the temporal dead zone until initialised.",
    },
    {
      level: "Intermediate",
      question: "Explain the JavaScript event loop.",
      answer:
        "The call stack runs synchronous code first. Async callbacks go to the task queue or microtask queue; once the stack is empty, microtasks (Promises) run before macrotasks (setTimeout). This is why Promise callbacks log before timers.",
      code: `console.log('1');\nsetTimeout(() => console.log('4'), 0);\nPromise.resolve().then(() => console.log('3'));\nconsole.log('2');\n// 1, 2, 3, 4`,
    },
    {
      level: "Intermediate",
      question: "Promises vs async/await: what is the difference?",
      answer:
        "async/await is syntax sugar over Promises. It makes asynchronous code read like synchronous code and simplifies error handling with try/catch. Under the hood both use the same microtask queue.",
    },
    {
      level: "Intermediate",
      question: "What does 'this' refer to in JavaScript?",
      answer:
        "The value of this depends on how a function is called. In a method it refers to the object, in a plain function it is undefined in strict mode, in arrow functions it is inherited lexically from the surrounding scope, and call/apply/bind can set it explicitly.",
    },
    {
      level: "Intermediate",
      question: "What is the difference between debouncing and throttling?",
      answer:
        "Debouncing runs a function only after a quiet period, useful for search inputs. Throttling runs it at most once per interval, useful for scroll or resize handlers.",
    },
    {
      level: "Advanced",
      question: "What are prototypes and prototypal inheritance?",
      answer:
        "Every JS object has an internal link to a prototype. When a property is not found on the object, JavaScript looks up the prototype chain. Classes are syntax sugar over this prototype system.",
    },
    {
      level: "Advanced",
      question: "What is the difference between microtasks and macrotasks?",
      answer:
        "Promise callbacks and queueMicrotask are microtasks; setTimeout, setInterval and I/O callbacks are macrotasks. After each macrotask, the engine drains the entire microtask queue before the next macrotask.",
      tip: "This is the key to most output-based interview questions.",
    },
  ],

  react: [
    {
      level: "Beginner",
      question: "What is React and why is it popular?",
      answer:
        "React is a JavaScript library for building user interfaces from reusable components. It is popular because of declarative UI, a component model, a large ecosystem and efficient updates through the virtual DOM.",
    },
    {
      level: "Beginner",
      question: "What is the useState hook?",
      answer:
        "useState lets a function component store local state. It returns the current value and a setter; calling the setter schedules a re-render with the updated value.",
      code: `const [count, setCount] = useState(0);\nsetCount(count + 1);`,
    },
    {
      level: "Beginner",
      question: "What is the difference between props and state?",
      answer:
        "Props are read-only data passed from a parent to a child. State is local data owned and managed inside a component. Changes to props come from above; changes to state come from within.",
    },
    {
      level: "Beginner",
      question: "Why do lists in React need keys?",
      answer:
        "Keys help React identify which items changed, were added or removed during reconciliation. Use a stable unique id, not the array index when the list can reorder.",
    },
    {
      level: "Intermediate",
      question: "How does useEffect work and why is the dependency array important?",
      answer:
        "useEffect runs side effects after render. The dependency array controls when it re-runs: no array means every render, an empty array means mount only, and listed values mean re-run when those values change. Return a cleanup function to remove listeners or timers.",
      code: `useEffect(() => {\n  const id = setInterval(tick, 1000);\n  return () => clearInterval(id);\n}, []);`,
    },
    {
      level: "Intermediate",
      question: "Explain the virtual DOM and reconciliation.",
      answer:
        "React keeps a lightweight copy of the UI in memory. On state change it builds a new tree, diffs it with the previous one, and applies only the changed parts to the real DOM. Keys and component types guide this diffing.",
    },
    {
      level: "Intermediate",
      question: "useMemo vs useCallback: when do you use them?",
      answer:
        "useMemo caches the result of an expensive calculation. useCallback caches a function reference, useful when passing callbacks to memoised children. Do not use them everywhere; they have their own cost.",
    },
    {
      level: "Intermediate",
      question: "Controlled vs uncontrolled components?",
      answer:
        "In a controlled component, React state is the single source of truth for the input value via value and onChange. In an uncontrolled component, the DOM holds the value and you read it with a ref.",
    },
    {
      level: "Intermediate",
      question: "How do you prevent unnecessary re-renders?",
      answer:
        "Wrap pure components with React.memo, stabilise callbacks with useCallback, memoise expensive values with useMemo, keep state as local as possible, and avoid creating new object or array props on every render.",
    },
    {
      level: "Advanced",
      question: "Context API vs Redux: which one should you use?",
      answer:
        "Context is built in and good for low-frequency global values like theme or auth user. Redux Toolkit is better for complex state with many updates, predictable actions and devtools. Context re-renders all consumers when the value changes.",
    },
    {
      level: "Advanced",
      question: "useEffect vs useLayoutEffect?",
      answer:
        "useLayoutEffect runs synchronously after DOM mutations but before the browser paints, so it can measure layout. useEffect runs after paint and is preferred unless you need layout measurements.",
    },
    {
      level: "Advanced",
      question: "What are error boundaries?",
      answer:
        "Error boundaries are class components that catch rendering errors in their child tree using getDerivedStateFromError and componentDidCatch. They show a fallback UI instead of crashing the whole app. Hooks cannot be error boundaries.",
    },
  ],

  "html-css": [
    {
      level: "Beginner",
      question: "What is the difference between div and span?",
      answer:
        "div is a block-level container that starts on a new line and takes full width. span is an inline element used to style or group a small part of text without breaking the flow.",
    },
    {
      level: "Beginner",
      question: "What is semantic HTML?",
      answer:
        "Semantic HTML uses meaningful tags such as header, nav, main, section, article and footer. It improves accessibility, SEO and code readability compared with using only divs.",
    },
    {
      level: "Beginner",
      question: "Explain the CSS box model.",
      answer:
        "Every element is a box made of content, padding, border and margin. With box-sizing: border-box, padding and border are included in the declared width and height, which makes layouts easier.",
    },
    {
      level: "Beginner",
      question: "Flexbox vs CSS Grid: when do you use each?",
      answer:
        "Flexbox is for one-dimensional layouts, a row or a column. Grid is for two-dimensional layouts with rows and columns. Use flex for navbars and button groups; use grid for page or card layouts.",
    },
    {
      level: "Beginner",
      question: "What are the values of the position property?",
      answer:
        "static is the default, relative shifts relative to its normal position, absolute is positioned relative to the nearest positioned ancestor, fixed is relative to the viewport, and sticky switches between relative and fixed while scrolling.",
    },
    {
      level: "Intermediate",
      question: "What is CSS specificity?",
      answer:
        "Specificity decides which rule wins when multiple rules target the same element. Inline styles beat ids, ids beat classes and attributes, which beat element selectors. Avoid !important unless there is no other option.",
    },
    {
      level: "Intermediate",
      question: "How do you make a website responsive?",
      answer:
        "Use fluid layouts with flexbox or grid, relative units, max-width containers, media queries for breakpoints, responsive images, and avoid fixed pixel widths for major layout blocks.",
      code: `@media (max-width: 768px) {\n  .container { flex-direction: column; }\n}`,
    },
    {
      level: "Intermediate",
      question: "Why is the alt attribute on images important?",
      answer:
        "alt text describes an image for screen readers and shows when the image fails to load. It is important for accessibility and SEO. For decorative images use alt='' so screen readers skip them.",
    },
  ],

  technical: [
    {
      level: "Beginner",
      question: "What happens when you type a URL and press Enter?",
      answer:
        "The browser checks its cache, resolves the domain through DNS, opens a TCP connection, does a TLS handshake for HTTPS, sends an HTTP request, receives the response, parses HTML/CSS/JS, and renders the page.",
    },
    {
      level: "Beginner",
      question: "What is the difference between GET and POST?",
      answer:
        "GET requests data and puts parameters in the URL; it is cached and should be safe and idempotent. POST submits data in the request body and is not cached by default. Neither is encrypted unless HTTPS is used.",
    },
    {
      level: "Beginner",
      question: "What do the status codes 200, 301, 400, 401, 404 and 500 mean?",
      answer:
        "200 OK, 301 permanent redirect, 400 bad request from the client, 401 unauthenticated, 404 resource not found, and 500 internal server error.",
    },
    {
      level: "Beginner",
      question: "What are REST APIs?",
      answer:
        "REST is an architectural style where resources are addressed by URLs and manipulated with standard HTTP methods like GET, POST, PUT, PATCH and DELETE. APIs are usually stateless and return JSON.",
    },
    {
      level: "Intermediate",
      question: "What is middleware in Express?",
      answer:
        "Middleware functions run during the request-response cycle and can modify the request, response, or end the cycle. They are used for logging, body parsing, authentication and error handling, and run in the order they are registered.",
    },
    {
      level: "Intermediate",
      question: "Explain the JWT authentication flow.",
      answer:
        "The user logs in, the server signs a JWT and sends it back, the client stores it and sends it in the Authorization header, and the server verifies the signature and expiry on each protected request. Never store sensitive data in a JWT payload.",
    },
    {
      level: "Intermediate",
      question: "What is CORS?",
      answer:
        "Cross-Origin Resource Sharing is a browser security mechanism. A server allows other origins by sending Access-Control-Allow-Origin headers. Preflight OPTIONS requests are sent for methods or headers considered non-simple.",
    },
    {
      level: "Intermediate",
      question: "SQL vs NoSQL databases?",
      answer:
        "SQL databases are relational, use fixed schemas and joins, and are good for structured transactional data. NoSQL databases are flexible, scale horizontally easily, and suit rapidly changing or hierarchical data.",
    },
    {
      level: "Intermediate",
      question: "What is database indexing?",
      answer:
        "An index is a data structure that speeds up reads on indexed columns, similar to a book index. It slows down writes and uses extra storage, so index only columns used often in filters and joins.",
    },
    {
      level: "Advanced",
      question: "git merge vs git rebase?",
      answer:
        "merge creates a new merge commit and keeps history branched. rebase replays commits on top of another branch for a linear history. Rebase is cleaner but rewrites commits, so avoid rebasing shared branches.",
    },
    {
      level: "Advanced",
      question: "What is caching and where would you use it?",
      answer:
        "Caching stores the result of an expensive operation so future requests are faster. Use browser caches, CDNs for static assets, server caches such as Redis for frequent reads, and always plan an invalidation strategy.",
    },
    {
      level: "Advanced",
      question: "What is Docker and why do developers use it?",
      answer:
        "Docker packages an app and its dependencies into an image that runs as a container. It solves 'works on my machine' problems, makes environments reproducible and simplifies deployment.",
    },
  ],

  dsa: [
    {
      level: "Beginner",
      question: "Two Sum: find two indices whose values add up to a target.",
      answer:
        "Use a hash map of value to index. For each number, check whether target minus the current number exists in the map; if yes, return the stored index and the current index. One pass solves it.",
      approach: [
        "Create an empty map.",
        "For each element, compute complement = target - current.",
        "If complement is in the map, return both indices; otherwise store current value and index.",
      ],
      complexity: "Time: O(n) • Space: O(n)",
      code: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    },
    {
      level: "Beginner",
      question: "Valid Anagram: check if two strings use the same characters.",
      answer:
        "If lengths differ, return false. Count characters of the first string in a frequency map, then decrement using the second string. All counts must end at zero.",
      complexity: "Time: O(n) • Space: O(k), k = unique characters",
    },
    {
      level: "Beginner",
      question: "Best Time to Buy and Sell Stock: maximum profit from one trade.",
      answer:
        "Track the minimum price seen so far and the best profit. For each price, profit = price - minPrice, update the answer, then update minPrice.",
      complexity: "Time: O(n) • Space: O(1)",
    },
    {
      level: "Intermediate",
      question: "Maximum Subarray Sum (Kadane's algorithm).",
      answer:
        "Keep a running sum of the best subarray ending at the current index. If the running sum becomes negative, restart from the current element. Track the maximum seen.",
      complexity: "Time: O(n) • Space: O(1)",
      code: `function maxSubArray(nums) {\n  let current = nums[0], best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    current = Math.max(nums[i], current + nums[i]);\n    best = Math.max(best, current);\n  }\n  return best;\n}`,
    },
    {
      level: "Intermediate",
      question: "How do you approach a DSA problem in an interview?",
      answer:
        "First restate the problem and ask clarifying questions. Work through a small example by hand, start with a brute force solution, state its complexity, then optimise using a known pattern. Discuss trade-offs before coding.",
      points: [
        "Clarify input size, edge cases and expected output.",
        "Dry run one example verbally.",
        "Brute force first, then optimise.",
        "Test with edge cases after coding.",
      ],
      tip: "Communicating your thinking is as important as the final code.",
    },
    {
      level: "Intermediate",
      question: "Reverse a singly linked list.",
      answer:
        "Iterate with three pointers: prev, current and next. Store next, point current.next to prev, move prev to current and current to next. At the end prev is the new head.",
      complexity: "Time: O(n) • Space: O(1)",
    },
    {
      level: "Intermediate",
      question: "Binary Search: find a target in a sorted array.",
      answer:
        "Maintain low and high pointers. Compute mid, compare arr[mid] with the target, and move one pointer. Stop when low exceeds high. Make sure the array is sorted first.",
      complexity: "Time: O(log n) • Space: O(1)",
    },
    {
      level: "Intermediate",
      question: "Valid Parentheses: check balanced brackets.",
      answer:
        "Use a stack. Push opening brackets; for a closing bracket, pop and verify it matches the expected opener. The string is valid if the stack is empty at the end.",
      complexity: "Time: O(n) • Space: O(n)",
    },
    {
      level: "Advanced",
      question: "Number of Islands: count connected land cells in a grid.",
      answer:
        "Iterate the grid. When you find an unvisited '1', increment the count and run DFS or BFS to mark all connected land as visited. Each BFS/DFS pass covers exactly one island.",
      complexity: "Time: O(rows * cols) • Space: O(rows * cols)",
    },
    {
      level: "Advanced",
      question: "House Robber: maximum money without robbing adjacent houses.",
      answer:
        "Dynamic programming: for each house choose max(rob current + best up to i-2, best up to i-1). Keep only two variables to store the last two states.",
      complexity: "Time: O(n) • Space: O(1)",
    },
    {
      level: "Advanced",
      question: "Merge two sorted arrays or linked lists efficiently.",
      answer:
        "Use two pointers, one in each structure, compare values, take the smaller and advance that pointer. Append whatever remains. This is O(n + m) and stable.",
      complexity: "Time: O(n + m) • Space: O(n + m) for a new array/list",
    },
    {
      level: "Advanced",
      question: "Which patterns should you know for coding rounds?",
      answer:
        "Two pointers, sliding window, fast and slow pointers, binary search, BFS/DFS, hash maps, heaps, greedy and dynamic programming. Practise recognising which pattern a problem resembles before writing code.",
    },
  ],

  "system-design": [
    {
      level: "Beginner",
      question: "Vertical vs horizontal scaling?",
      answer:
        "Vertical scaling adds more CPU/RAM to one machine; it is simple but has a hard limit. Horizontal scaling adds more machines and is the basis of highly available systems.",
    },
    {
      level: "Beginner",
      question: "What does a load balancer do?",
      answer:
        "It distributes incoming traffic across multiple servers using algorithms such as round robin, least connections or consistent hashing. It improves throughput, availability and fault tolerance.",
    },
    {
      level: "Intermediate",
      question: "How would you design a URL shortener like TinyURL?",
      answer:
        "Generate a unique short key with a hash or base62 counter, store the mapping in a database or key-value store, and redirect on lookup. Plan for cache, collisions, custom aliases, expiry and analytics.",
      points: [
        "Core flow: POST long URL → short key; GET short key → 301 redirect.",
        "Storage: key-value store for mappings, cache hot links with Redis.",
        "Scale: sharding by key, rate limiting, analytics queue.",
      ],
    },
    {
      level: "Intermediate",
      question: "Explain caching strategies and eviction policies.",
      answer:
        "Cache-aside, write-through and write-behind are common strategies. Eviction policies include LRU, LFU and FIFO. Choose based on read/write patterns and decide how to invalidate stale data.",
    },
    {
      level: "Intermediate",
      question: "What is the CAP theorem?",
      answer:
        "In a distributed system you cannot guarantee consistency, availability and partition tolerance all at once. Since partitions are unavoidable, you choose between consistency and availability during a network failure.",
    },
    {
      level: "Advanced",
      question: "Database replication vs sharding?",
      answer:
        "Replication copies the same data to multiple nodes for read scaling and availability. Sharding splits data into smaller datasets across nodes for write scaling. Replication duplicates; sharding partitions.",
    },
    {
      level: "Advanced",
      question: "Why use a message queue?",
      answer:
        "Queues decouple producers from consumers, absorb traffic spikes, and allow slow work such as email or image processing to run asynchronously. Common systems are Kafka, RabbitMQ and SQS.",
    },
    {
      level: "Advanced",
      question: "How would you design a real-time chat system?",
      answer:
        "Use WebSockets for client-server connections, a presence service for online status, a message store for history, and pub/sub to fan out messages across servers. Add pagination, retries and message delivery receipts.",
    },
  ],

  hr: [
    {
      level: "Beginner",
      question: "Why are you interested in this role?",
      answer:
        "Mention the exact skills the role needs, show one example where you used them, and explain what you want to learn next. Tie your answer to the job description, not to generic perks.",
    },
    {
      level: "Beginner",
      question: "What are your salary expectations?",
      answer:
        "Give a researched range for the role and location, and say you are open to discussion based on the overall package and growth. If asked first, ask for their budgeted range.",
      tip: "Example: Based on my research and experience, I am looking in the range of X to Y, but I am flexible for the right role.",
    },
    {
      level: "Beginner",
      question: "Why do you want to leave your current job or college?",
      answer:
        "Focus on what you are moving toward, not what you are running from. Talk about growth, responsibility and better alignment with your career goals. Never criticise your current employer or college.",
    },
    {
      level: "Beginner",
      question: "Are you comfortable with relocation and night shifts?",
      answer:
        "Be honest. If yes, say so clearly. If you have constraints, mention them politely and show flexibility where possible, for example hybrid work or a trial period.",
    },
    {
      level: "Beginner",
      question: "How do you handle pressure and tight deadlines?",
      answer:
        "Describe a method: break work into priorities, communicate early about risks, focus on the highest-impact task first, and keep the team updated. Add a short real example if possible.",
    },
    {
      level: "Intermediate",
      question: "There is a gap in your resume. Explain it.",
      answer:
        "State the reason briefly and factually, then focus on what you did during that time: upskilling, a course, family responsibility, health or job search. End with your readiness to return now.",
    },
    {
      level: "Intermediate",
      question: "Do you have any questions for us?",
      answer:
        "Always ask something specific. Good options: what does success look like in the first 90 days, how is the team structured, what is the tech stack, and what are the next steps in the process.",
    },
    {
      level: "Intermediate",
      question: "What do you know about our company?",
      answer:
        "Share two or three researched facts: the product, customers, recent funding or launch, and the engineering culture. Then connect one of them to your own interest.",
    },
    {
      level: "Intermediate",
      question: "Are you a team player?",
      answer:
        "Do not just say yes. Give a short example of helping a teammate, doing a code review, sharing documentation, or handling a disagreement respectfully.",
    },
    {
      level: "Intermediate",
      question: "How do you prioritise when everything seems urgent?",
      answer:
        "Clarify deadlines and impact with the stakeholder, separate must-do from nice-to-do, communicate trade-offs early, and deliver in small increments so progress is visible.",
    },
  ],

  behavioral: [
    {
      level: "Beginner",
      question: "Tell me about a challenging project you worked on.",
      answer:
        "Use the STAR format: Situation, Task, Action, Result. Describe the challenge, your specific role, the steps you took and a measurable outcome.",
      tip: "Spend most of your answer on Action; that is what interviewers actually evaluate.",
    },
    {
      level: "Beginner",
      question: "Tell me about a time you failed.",
      answer:
        "Own the mistake without over-explaining, what you learned, and the concrete change you made afterwards. End with how that lesson helped you later.",
    },
    {
      level: "Intermediate",
      question: "Describe a conflict with a teammate and how you handled it.",
      answer:
        "Stay factual and avoid blaming. Show that you listened, focused on the problem rather than the person, used data or requirements to decide, and kept the relationship professional.",
    },
    {
      level: "Intermediate",
      question: "Tell me about a time you took ownership.",
      answer:
        "Pick a situation where nobody was assigned the task and you stepped up, what you did to move it forward, and the result. Show initiative and accountability.",
    },
    {
      level: "Intermediate",
      question: "How do you learn something new quickly?",
      answer:
        "Describe your process: read official docs, build a small project, refer to examples, ask specific questions, and then teach or write about it to consolidate learning.",
    },
    {
      level: "Intermediate",
      question: "How do you handle criticism or feedback?",
      answer:
        "Say you separate the feedback from your ego, ask for specific examples, act on it and follow up. Give an instance where feedback improved your work.",
    },
    {
      level: "Advanced",
      question: "Tell me about a time you went beyond your assigned role.",
      answer:
        "Share an example where you noticed a problem outside your scope, took initiative with permission, and delivered value such as saved time, fewer bugs or better documentation.",
    },
    {
      level: "Advanced",
      question: "Describe a time you had to deliver with incomplete information.",
      answer:
        "Explain how you asked clarifying questions, made reasonable assumptions, documented them, built a small version, and validated it with stakeholders as soon as possible.",
    },
  ],

  project: [
    {
      level: "Beginner",
      question: "Walk me through your resume.",
      answer:
        "Do not read it line by line. Give a 2-minute guided tour: education, key skills, one or two projects, experience, and why you are here today. Connect each item to the role.",
    },
    {
      level: "Beginner",
      question: "Tell me about your best project.",
      answer:
        "Cover the problem it solves, the tech stack, your exact contribution, the hardest technical challenge and the final result. Add a demo or deployment link if you have one.",
      points: [
        "Problem and target users.",
        "Architecture and tech choices.",
        "Your contribution, not just the team's.",
        "Result: users, performance, or feedback.",
      ],
    },
    {
      level: "Beginner",
      question: "Why did you choose this tech stack?",
      answer:
        "Explain the trade-offs you considered: speed of development, scalability, ecosystem, familiarity and the nature of the problem. Being honest about limitations is better than claiming it was perfect.",
    },
    {
      level: "Intermediate",
      question: "What was your exact contribution to the project?",
      answer:
        "Be specific about modules you designed or built, decisions you made and problems you solved. Use 'I' for your work and 'we' for team work.",
    },
    {
      level: "Intermediate",
      question: "What would you improve if you rebuilt the project today?",
      answer:
        "Pick 2-3 realistic improvements: better state management, tests, authentication, performance, accessibility or deployment pipeline. Explain why each would matter.",
    },
    {
      level: "Intermediate",
      question: "How did you test your project?",
      answer:
        "Talk about manual test cases, unit or integration tests, API testing tools, edge cases and how you handled bugs. If you did not write automated tests, say what you would add now.",
    },
    {
      level: "Advanced",
      question: "Tell me about a difficult bug you fixed.",
      answer:
        "Use STAR: how you reproduced it, how you narrowed it down with logs or debugging, the root cause, the fix and how you prevented a repeat with tests or monitoring.",
    },
    {
      level: "Advanced",
      question: "How do you keep yourself updated with new technologies?",
      answer:
        "Mention a concrete routine: official docs, a few trusted newsletters or channels, side projects and open-source reading. Name one recent thing you learned and where you applied it.",
    },
  ],
};

export const interviewQuestions = Object.entries(questionBank).flatMap(
  ([category, items]) =>
    items.map((item, index) => ({
      id: `${category}-${index + 1}`,
      category,
      ...item,
    }))
);

const quizBank = {
  introduction: [
    {
      question: "What is the best length for a self-introduction?",
      options: ["10 seconds", "60-90 seconds", "5 minutes", "As long as possible"],
      answer: 1,
      explanation: "A focused 60-90 second introduction is long enough to show value and short enough to hold attention.",
    },
    {
      question: "Which structure works best for 'Tell me about yourself'?",
      options: ["Past → Present → Future", "Future → Past → Present", "Present → Past → Future", "Random order"],
      answer: 2,
      explanation: "Start with the present, support it with relevant past experience, then connect to the future role.",
    },
    {
      question: "What should you do when asked about a weakness?",
      options: ["Say you have none", "Name a fake weakness", "Show a real weakness and your improvement plan", "Change the topic"],
      answer: 2,
      explanation: "Honesty plus a concrete improvement plan shows self-awareness and maturity.",
    },
  ],
  javascript: [
    {
      question: "Which keyword declares a block-scoped variable that can be reassigned?",
      options: ["var", "let", "const", "global"],
      answer: 1,
      explanation: "let is block-scoped and reassignable. const is block-scoped but cannot be reassigned.",
    },
    {
      question: "What is the output of typeof null?",
      options: ["'null'", "'undefined'", "'object'", "'boolean'"],
      answer: 2,
      explanation: "typeof null returns 'object', a long-standing quirk in JavaScript.",
    },
    {
      question: "Which queue do Promise callbacks use?",
      options: ["Microtask queue", "Macrotask queue", "Render queue", "Callback stack"],
      answer: 0,
      explanation: "Promise callbacks are microtasks and run before macrotasks such as setTimeout.",
    },
    {
      question: "What does a closure remember?",
      options: ["Only its own arguments", "Variables from its outer scope", "The entire call stack", "Only global variables"],
      answer: 1,
      explanation: "A closure keeps access to variables from its outer lexical scope even after that scope returns.",
    },
    {
      question: "Which operator compares both value and type?",
      options: ["==", "===", "=", "??"],
      answer: 1,
      explanation: "=== performs a strict comparison without type coercion.",
    },
  ],
  react: [
    {
      question: "Which React hook stores component state?",
      options: ["useState", "useRoute", "useFetch", "useClass"],
      answer: 0,
      explanation: "useState stores state in function components.",
    },
    {
      question: "When does useEffect with an empty dependency array run?",
      options: ["On every render", "Only on mount", "Only on unmount", "Never"],
      answer: 1,
      explanation: "An empty dependency array means the effect runs once after the initial mount.",
    },
    {
      question: "Why are keys needed in React lists?",
      options: ["For styling", "To identify changed items during reconciliation", "To sort the list", "They are optional always"],
      answer: 1,
      explanation: "Keys help React track which items changed, were added, or removed.",
    },
    {
      question: "What does React.memo do?",
      options: ["Caches a function", "Memoises a component render", "Creates global state", "Handles errors"],
      answer: 1,
      explanation: "React.memo skips re-rendering a component when its props are unchanged.",
    },
    {
      question: "Which hook would you use to cache an expensive calculation?",
      options: ["useRef", "useCallback", "useMemo", "useEffect"],
      answer: 2,
      explanation: "useMemo caches the result of an expensive computation between renders.",
    },
  ],
  "html-css": [
    {
      question: "Which element is inline by default?",
      options: ["div", "section", "span", "p"],
      answer: 2,
      explanation: "span is an inline element; div, section and p are block-level.",
    },
    {
      question: "Which CSS property makes padding and border part of the declared width?",
      options: ["box-sizing: content-box", "box-sizing: border-box", "display: block", "position: relative"],
      answer: 1,
      explanation: "box-sizing: border-box includes padding and border in width and height.",
    },
    {
      question: "Which layout is best for a two-dimensional grid of cards?",
      options: ["Flexbox", "CSS Grid", "Float", "Inline-block"],
      answer: 1,
      explanation: "CSS Grid is designed for row and column based two-dimensional layouts.",
    },
    {
      question: "Which selector has the highest specificity?",
      options: ["Element selector", "Class selector", "ID selector", "Universal selector"],
      answer: 2,
      explanation: "ID selectors beat class and element selectors; inline styles beat all of them.",
    },
  ],
  technical: [
    {
      question: "Which HTTP method is used to fetch data without side effects?",
      options: ["POST", "PUT", "GET", "DELETE"],
      answer: 2,
      explanation: "GET is intended for safe, idempotent reads.",
    },
    {
      question: "Which status code means the resource was not found?",
      options: ["200", "400", "401", "404"],
      answer: 3,
      explanation: "404 means the server could not find the requested resource.",
    },
    {
      question: "What does a JWT contain?",
      options: ["Only a password", "Header, payload and signature", "Only a session id", "Only an email"],
      answer: 1,
      explanation: "A JWT has header, payload and signature parts separated by dots.",
    },
    {
      question: "What is the main purpose of CORS headers?",
      options: ["Encrypt data", "Allow controlled cross-origin requests", "Cache responses", "Compress images"],
      answer: 1,
      explanation: "CORS headers let a server permit requests from specific origins.",
    },
    {
      question: "Which command creates a new commit with staged changes?",
      options: ["git push", "git commit", "git clone", "git fetch"],
      answer: 1,
      explanation: "git commit records staged changes in the repository history.",
    },
  ],
  dsa: [
    {
      question: "What is the time complexity of binary search on a sorted array?",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      answer: 1,
      explanation: "Binary search halves the search space on every step, giving O(log n).",
    },
    {
      question: "Which data structure is used to check balanced parentheses?",
      options: ["Queue", "Stack", "Heap", "Hash map"],
      answer: 1,
      explanation: "A LIFO stack matches each closing bracket with the latest opening bracket.",
    },
    {
      question: "Which technique finds the maximum subarray sum in linear time?",
      options: ["Binary search", "Kadane's algorithm", "BFS", "Merge sort"],
      answer: 1,
      explanation: "Kadane's algorithm keeps a running best subarray ending at each position.",
    },
    {
      question: "Two Sum can be solved in O(n) using a...",
      options: ["Stack", "Hash map", "Binary tree", "Priority queue"],
      answer: 1,
      explanation: "A hash map stores previously seen values for O(1) complement lookup.",
    },
    {
      question: "What is the space complexity of iterative reverse linked list?",
      options: ["O(n)", "O(log n)", "O(1)", "O(n^2)"],
      answer: 2,
      explanation: "Only a few pointers are needed, so the extra space is constant.",
    },
  ],
  "system-design": [
    {
      question: "Which scaling adds more machines to a system?",
      options: ["Vertical scaling", "Horizontal scaling", "Database indexing", "Caching"],
      answer: 1,
      explanation: "Horizontal scaling means adding more servers; vertical means adding resources to one server.",
    },
    {
      question: "Which eviction policy removes the least recently used item?",
      options: ["FIFO", "LRU", "LFU", "Random"],
      answer: 1,
      explanation: "LRU stands for Least Recently Used.",
    },
    {
      question: "In CAP theorem, what does P stand for?",
      options: ["Performance", "Partition tolerance", "Persistence", "Parallelism"],
      answer: 1,
      explanation: "P is partition tolerance, meaning the system keeps working despite network partitions.",
    },
    {
      question: "Which component distributes traffic across servers?",
      options: ["Load balancer", "Message queue", "CDN", "ORM"],
      answer: 0,
      explanation: "A load balancer spreads requests across multiple backend servers.",
    },
  ],
  hr: [
    {
      question: "What is a good answer when asked about salary first?",
      options: ["Refuse to answer", "Ask for their budgeted range", "Say any amount", "Give an unrealistic number"],
      answer: 1,
      explanation: "Asking for their range keeps the discussion factual and avoids anchoring too low.",
    },
    {
      question: "When asked about a resume gap, you should...",
      options: ["Hide it", "Blame others", "Explain briefly and focus on what you did during it", "Change the topic"],
      answer: 2,
      explanation: "A short factual explanation plus constructive use of the time works best.",
    },
    {
      question: "What should 'Do you have questions for us?' not be answered with?",
      options: ["A question about the role", "A question about the team", "'No, nothing'", "A question about next steps"],
      answer: 2,
      explanation: "'No' can signal low interest; always prepare a couple of specific questions.",
    },
  ],
  behavioral: [
    {
      question: "What does the S in the STAR method stand for?",
      options: ["Solution", "Situation", "Skill", "Success"],
      answer: 1,
      explanation: "STAR means Situation, Task, Action, Result.",
    },
    {
      question: "In a conflict question, interviewers mainly evaluate...",
      options: ["Who was right", "Your communication and ownership", "Your technical depth", "Your salary expectation"],
      answer: 1,
      explanation: "They want to see how you handle disagreement professionally.",
    },
    {
      question: "In a 'time you failed' answer, the most important part is...",
      options: ["Blaming the team", "The mistake and what you learned", "A long excuse", "Avoiding the question"],
      answer: 1,
      explanation: "Ownership and the lesson learned matter more than the failure itself.",
    },
  ],
  project: [
    {
      question: "What should a project explanation always include?",
      options: ["Only the tech stack", "Problem, your contribution and result", "Only the team name", "Only the code"],
      answer: 1,
      explanation: "Interviewers care about the problem, what you personally did and the outcome.",
    },
    {
      question: "When asked what you would improve, a good response is...",
      options: ["Nothing, it is perfect", "Two or three realistic improvements with reasons", "Blame the client", "Change the topic"],
      answer: 1,
      explanation: "Showing you can critically evaluate your own work is a strong signal.",
    },
    {
      question: "How should you describe your contribution?",
      options: ["Only use 'we'", "Use 'I' for your own work and 'we' for the team", "Only use 'they'", "Do not mention it"],
      answer: 1,
      explanation: "Clear ownership language helps the interviewer understand your role.",
    },
  ],
};

export const quizQuestions = Object.entries(quizBank).flatMap(
  ([category, items]) =>
    items.map((item, index) => ({
      id: `${category}-q${index + 1}`,
      category,
      ...item,
    }))
);
