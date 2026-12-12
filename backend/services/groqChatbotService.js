const axios = require("axios");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS_URL = "https://api.groq.com/openai/v1/models";
const MAX_HISTORY_TURNS = 12;
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEM_CHARS = 2500;

const PLACEHOLDER_KEYS = new Set([
  "",
  "demo-key",
  "your_groq_api_key",
  "your-groq-api-key",
  "replace_with_your_groq_api_key",
]);

const DEFAULT_MODELS = [
  process.env.GROQ_MODEL,
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
].filter(Boolean);

const NON_CHAT_MODEL_PATTERN = /(whisper|orpheus|guard|tts|transcribe|embedding|moderation|safeguard)/i;

/**
 * Returns a trimmed Groq API key if configured, or null if missing/placeholder.
 */
function getConfiguredApiKey() {
  const raw = String(process.env.GROQ_API_KEY || "").trim();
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
  const items = Array.isArray(value) ? value : String(value).split(",");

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
 * Keeps ONLY safe, non-private personalization context for the LLM.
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
 * Sanitizes recent conversation turns into OpenAI/Groq-compatible chat messages.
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
        ? "assistant"
        : null;

    const content = String(item.text || item.content || "")
      .trim()
      .slice(0, MAX_HISTORY_ITEM_CHARS);

    if (!role || !content) continue;

    // Drop leading assistant welcome message
    if (normalized.length === 0 && role !== "user") {
      continue;
    }

    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.content = `${prev.content}\n${content}`.slice(
        0,
        MAX_HISTORY_ITEM_CHARS
      );
    } else {
      normalized.push({ role, content });
    }
  }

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
 * Classifies Groq API / HTTP errors into clean, actionable status codes and user messages.
 */
function normalizeGroqError(err) {
  const status = err?.response?.status;
  const apiErrMsg = String(
    err?.response?.data?.error?.message || err?.message || "Unknown Groq error"
  );
  const lower = apiErrMsg.toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("invalid api key") ||
    lower.includes("unauthorized")
  ) {
    return {
      statusCode: 502,
      code: "GROQ_API_KEY_INVALID",
      message:
        "The configured Groq API key appears invalid or unauthorized. Please verify GROQ_API_KEY in backend/.env and restart the backend.",
    };
  }

  if (
    status === 429 ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return {
      statusCode: 429,
      code: "GROQ_RATE_LIMIT",
      message:
        "Groq API rate limit was reached. Please wait a few seconds and try again.",
    };
  }

  if (
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("network") ||
    lower.includes("timeout") ||
    err?.code === "ECONNABORTED"
  ) {
    return {
      statusCode: 503,
      code: "GROQ_NETWORK_ERROR",
      message:
        "Could not reach the Groq API service right now. Please check your internet connection and try again.",
    };
  }

  return {
    statusCode: 502,
    code: "GROQ_REQUEST_FAILED",
    message:
      "The AI assistant could not generate a response right now. Please try again in a moment.",
  };
}

/**
 * Sends a user message + session history + sanitized personalization context to Groq.
 */
async function generateChatReply({ message, history = [], userContext = {} }) {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    const error = new Error(
      "Groq API key is not configured. Add GROQ_API_KEY to backend/.env and restart the backend server."
    );
    error.statusCode = 503;
    error.code = "GROQ_API_KEY_MISSING";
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

  const systemInstruction = buildSystemInstruction(userContext);
  const chatHistory = sanitizeHistory(history);

  const messages = [
    { role: "system", content: systemInstruction },
    ...chatHistory,
    { role: "user", content: cleanMessage },
  ];

  let lastError = null;

  async function tryModel(modelName) {
    const response = await axios.post(
      GROQ_API_URL,
      {
        model: modelName,
        messages,
        temperature: 0.7,
        max_tokens: 1200,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        timeout: 25000,
      }
    );

    const rawReply = response?.data?.choices?.[0]?.message?.content;
    const cleanedReply = String(rawReply || "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .trim();

    if (!cleanedReply) {
      throw new Error("Groq returned an empty response.");
    }

    return {
      reply: cleanedReply,
      model: modelName,
    };
  }

  function isModelNotFoundError(err) {
    const status = err?.response?.status;
    const apiCode = String(err?.response?.data?.error?.code || "").toLowerCase();
    const apiMsg = String(err?.response?.data?.error?.message || "").toLowerCase();
    return (
      status === 404 ||
      apiCode === "model_not_found" ||
      apiMsg.includes("model_not_found") ||
      apiMsg.includes("does not exist") ||
      apiMsg.includes("decommissioned")
    );
  }

  for (const modelName of DEFAULT_MODELS) {
    try {
      return await tryModel(modelName);
    } catch (err) {
      lastError = err;
      if (isModelNotFoundError(err)) {
        continue;
      }

      const mapped = normalizeGroqError(err);
      const customErr = new Error(mapped.message);
      customErr.statusCode = mapped.statusCode;
      customErr.code = mapped.code;
      throw customErr;
    }
  }

  // Fallback: discover currently enabled chat models from Groq account
  try {
    const modelsRes = await axios.get(GROQ_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 10000,
    });
    const candidates = (modelsRes?.data?.data || [])
      .map((m) => m.id)
      .filter((id) => id && !NON_CHAT_MODEL_PATTERN.test(id) && !DEFAULT_MODELS.includes(id));

    for (const modelName of candidates) {
      try {
        return await tryModel(modelName);
      } catch (err) {
        lastError = err;
        if (!isModelNotFoundError(err)) {
          break;
        }
      }
    }
  } catch (discoverErr) {
    lastError = discoverErr;
  }

  const mapped = normalizeGroqError(lastError);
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
