const { GoogleGenerativeAI } = require("@google/generative-ai");

const MAX_HISTORY_TURNS = 12;
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEM_CHARS = 2500;

const PLACEHOLDER_KEYS = new Set([
  "",
  "demo-key",
  "your_gemini_api_key",
  "your-gemini-api-key",
  "replace_with_your_gemini_api_key",
]);

const DEFAULT_MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
].filter(Boolean);

/**
 * Returns a trimmed Gemini API key if properly configured, or null if missing/placeholder.
 */
function getConfiguredApiKey() {
  const raw = String(process.env.GEMINI_API_KEY || "").trim();
  if (!raw || PLACEHOLDER_KEYS.has(raw.toLowerCase())) {
    return null;
  }
  return raw;
}

/**
 * Normalizes comma-separated strings or arrays into a clean bounded string array.
 */
function normalizeList(value, maxItems = 15) {
  if (!value) return [];
  const items = Array.isArray(value)
    ? value
    : String(value).split(",");

  const seen = new Set();
  const result = [];
  for (const item of items) {
    const cleaned = String(item || "").trim().slice(0, 60);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
      if (result.length >= maxItems) break;
    }
  }
  return result;
}

/**
 * Keeps ONLY safe, non-private personalization context for Gemini.
 * Never includes email, phone, password, tokens, CV filenames, or internal IDs.
 */
function sanitizeUserContext(rawContext = {}) {
  if (!rawContext || typeof rawContext !== "object") {
    return {};
  }

  const context = {};

  if (typeof rawContext.name === "string" && rawContext.name.trim()) {
    context.name = rawContext.name.trim().slice(0, 60);
  }

  if (typeof rawContext.role === "string" && rawContext.role.trim()) {
    const normalizedRole = rawContext.role.trim().toLowerCase();
    if (["candidate", "recruiter", "student", "admin"].includes(normalizedRole)) {
      context.role = normalizedRole;
    }
  }

  const skills = normalizeList(rawContext.skills, 20);
  if (skills.length > 0) {
    context.skills = skills;
  }

  const careerInterests = normalizeList(rawContext.careerInterests, 10);
  if (careerInterests.length > 0) {
    context.careerInterests = careerInterests;
  }

  if (
    typeof rawContext.preferredLanguage === "string" &&
    rawContext.preferredLanguage.trim()
  ) {
    context.preferredLanguage = rawContext.preferredLanguage.trim().slice(0, 40);
  }

  if (typeof rawContext.education === "string" && rawContext.education.trim()) {
    context.education = rawContext.education.trim().slice(0, 120);
  }

  return context;
}

/**
 * Sanitizes recent conversation turns into strictly alternating Gemini chat history.
 */
function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];

  const normalized = [];

  for (const item of rawHistory.slice(-MAX_HISTORY_TURNS * 2)) {
    if (!item || typeof item !== "object") continue;

    const rawRole = String(item.role || item.sender || "").toLowerCase();
    const role =
      rawRole === "user"
        ? "user"
        : rawRole === "model" || rawRole === "bot" || rawRole === "assistant"
        ? "model"
        : null;

    const text = String(item.text || item.content || "")
      .trim()
      .slice(0, MAX_HISTORY_ITEM_CHARS);

    if (!role || !text) continue;

    // Gemini startChat requires history to begin with a "user" turn.
    if (normalized.length === 0 && role !== "user") {
      continue;
    }

    // Ensure strictly alternating user/model turns.
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${text}`.slice(
        0,
        MAX_HISTORY_ITEM_CHARS
      );
    } else {
      normalized.push({
        role,
        parts: [{ text }],
      });
    }
  }

  // History passed to startChat before sendMessage should end with a model turn.
  while (normalized.length > 0 && normalized[normalized.length - 1].role === "user") {
    normalized.pop();
  }

  return normalized.slice(-MAX_HISTORY_TURNS);
}

/**
 * Builds system instruction using ONLY actually available profile fields.
 */
function buildSystemInstruction(userContext) {
  const safe = sanitizeUserContext(userContext);
  const profileLines = [];

  if (safe.name) profileLines.push(`- Name: ${safe.name}`);
  if (safe.role) profileLines.push(`- Platform Role: ${safe.role}`);
  if (safe.education) profileLines.push(`- Education Background: ${safe.education}`);
  if (safe.skills?.length) profileLines.push(`- Known Skills: ${safe.skills.join(", ")}`);
  if (safe.careerInterests?.length) {
    profileLines.push(`- Career Interests: ${safe.careerInterests.join(", ")}`);
  }
  if (safe.preferredLanguage) {
    profileLines.push(`- Preferred Language: ${safe.preferredLanguage}`);
  }

  const profileSection =
    profileLines.length > 0
      ? `Available User Profile Context (use naturally when helpful, NEVER invent missing details):\n${profileLines.join("\n")}`
      : "No user profile details are available (guest or incomplete profile). Do NOT invent, assume, or guess a name, role, skills, or career interests.";

  return `You are CareeroAI, an intelligent, helpful, and encouraging AI career & learning assistant integrated into CareerOrbit (a Job Portal & Career Management Platform).

Core Responsibilities:
- Answer questions naturally and accurately across:
  1. Programming and coding (with clean, well-formatted code examples when relevant)
  2. React.js, JavaScript, Node.js, Express.js, databases, and full-stack development
  3. Data Structures and Algorithms (including time/space complexity and step-by-step logic)
  4. Computer Science subjects (OS, DBMS, CN, OOP, System Design)
  5. Interview preparation (technical, behavioral, mock questions, feedback)
  6. Resume improvement, ATS optimization, and career guidance
  7. Job search strategy and career development
  8. General educational questions and concept explanations
- Support follow-up questions seamlessly using the active chat session history.
- Provide beginner-friendly, step-by-step explanations when a concept is foundational or when the user seems to be learning, while remaining concise and technically sound.
- Use clean Markdown formatting (headings, bullet points, inline code, and fenced code blocks) so replies render cleanly in chat bubbles.
- Do not fabricate user profile details or claim access to private user records you were not given.
- If the user asks about CareerOrbit features, you can naturally mention relevant pages such as [Explore Jobs](/jobs), [Resume Builder](/resume-builder), [Interview Prep](/interview-prep), [Advanced Prep](/interview-prep-advanced), or [Mock Interview](/mock-interview) when genuinely relevant—never spam unrelated ads.
- ${safe.preferredLanguage ? `Prefer responding in ${safe.preferredLanguage} unless the user explicitly writes in or asks for another language.` : "Match the language and tone the user writes in (e.g., English, Hindi, or Hinglish)."}

${profileSection}`;
}

/**
 * Classifies Gemini SDK / HTTP errors into clean, actionable status codes and user messages.
 */
function normalizeGeminiError(err) {
  const rawMessage = String(err?.message || "Unknown Gemini error");
  const lower = rawMessage.toLowerCase();
  const status = err?.status || err?.response?.status;

  if (lower.includes("free tier is not available") || lower.includes("billing")) {
    return {
      statusCode: 502,
      code: "GEMINI_BILLING_OR_PROJECT_RESTRICTED",
      message:
        "Google Gemini API returned 403: the Gemini free tier is not available for the project linked to your GEMINI_API_KEY. Create a new free API key in Google AI Studio (aistudio.google.com/apikey) or enable billing on that project, then update backend/.env and restart the backend.",
    };
  }

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    status === 401 ||
    status === 403
  ) {
    return {
      statusCode: 502,
      code: "GEMINI_API_KEY_INVALID",
      message:
        "The configured Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in backend/.env and restart the backend.",
    };
  }

  if (status === 429 || lower.includes("quota") || lower.includes("rate limit") || lower.includes("resource_exhausted")) {
    return {
      statusCode: 429,
      code: "GEMINI_QUOTA_EXCEEDED",
      message:
        "Gemini API rate limit or quota was reached. Please wait a moment and try again.",
    };
  }

  if (lower.includes("safety") || lower.includes("blocked")) {
    return {
      statusCode: 400,
      code: "GEMINI_CONTENT_BLOCKED",
      message:
        "I couldn't generate a response for that phrasing due to safety guidelines. Please try rephrasing your question.",
    };
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("network") ||
    lower.includes("timeout")
  ) {
    return {
      statusCode: 503,
      code: "GEMINI_NETWORK_ERROR",
      message:
        "Could not reach the Gemini API service right now. Please check your internet connection and try again.",
    };
  }

  return {
    statusCode: 502,
    code: "GEMINI_REQUEST_FAILED",
    message:
      "The AI assistant could not generate a response right now. Please try again in a moment.",
  };
}

/**
 * Sends a user message + session history + sanitized personalization context to Gemini.
 */
async function generateChatReply({ message, history = [], userContext = {} }) {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    const error = new Error(
      "Gemini API key is not configured. Add GEMINI_API_KEY to backend/.env and restart the backend server."
    );
    error.statusCode = 503;
    error.code = "GEMINI_API_KEY_MISSING";
    throw error;
  }

  const cleanMessage = String(message || "").trim();
  if (!cleanMessage) {
    const error = new Error("Message cannot be empty.");
    error.statusCode = 400;
    error.code = "EMPTY_MESSAGE";
    throw error;
  }

  if (cleanMessage.length > MAX_MESSAGE_CHARS) {
    const error = new Error(
      `Message is too long. Please keep it under ${MAX_MESSAGE_CHARS} characters.`
    );
    error.statusCode = 400;
    error.code = "MESSAGE_TOO_LONG";
    throw error;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const systemInstruction = buildSystemInstruction(userContext);
  const chatHistory = sanitizeHistory(history);

  let lastError = null;

  for (const modelName of DEFAULT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1200,
        },
      });

      const chat = model.startChat({ history: chatHistory });
      const result = await chat.sendMessage(cleanMessage);
      const reply = result?.response?.text?.();

      if (!reply || !reply.trim()) {
        throw new Error("Gemini returned an empty response.");
      }

      return {
        reply: reply.trim(),
        model: modelName,
      };
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "").toLowerCase();
      const isModelNotFound =
        err?.status === 404 ||
        msg.includes("404") ||
        msg.includes("not found") ||
        msg.includes("not supported");

      if (isModelNotFound) {
        continue;
      }

      const mapped = normalizeGeminiError(err);
      const customErr = new Error(mapped.message);
      customErr.statusCode = mapped.statusCode;
      customErr.code = mapped.code;
      throw customErr;
    }
  }

  const mapped = normalizeGeminiError(lastError);
  const fallbackErr = new Error(mapped.message);
  fallbackErr.statusCode = mapped.statusCode;
  fallbackErr.code = mapped.code;
  throw fallbackErr;
}

module.exports = {
  MAX_HISTORY_TURNS,
  MAX_MESSAGE_CHARS,
  getConfiguredApiKey,
  sanitizeUserContext,
  sanitizeHistory,
  buildSystemInstruction,
  generateChatReply,
};
