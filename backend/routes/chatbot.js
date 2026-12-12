const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const {
  MAX_MESSAGE_CHARS,
  getConfiguredApiKey,
  sanitizeUserContext,
  generateChatReply,
} = require("../services/groqChatbotService");
const { createChatbotRateLimiter } = require("../middleware/chatbotRateLimiter");

const router = express.Router();

const SECRET = process.env.JWT_SECRET || "hirehub-dev-secret-change-this";
const dbFile = path.join(__dirname, "..", "data", "db.json");

const chatRateLimiter = createChatbotRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
});

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(dbFile, "utf8"));
  } catch {
    return { users: [], profiles: {} };
  }
}

/**
 * Optional auth middleware: attaches decoded token if valid, otherwise keeps req.user = null.
 * Never blocks guest users from using the chatbot.
 */
function optionalAuth(req, res, next) {
  const authHeader = String(req.headers.authorization || "");
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    req.user = jwt.verify(token, SECRET);
  } catch {
    req.user = null;
  }
  return next();
}

/**
 * Reads only non-private personalization fields for the authenticated user.
 */
function resolveAuthenticatedContext(decodedUser, clientContext = {}) {
  const safeClient = sanitizeUserContext(clientContext);

  if (!decodedUser?.id) {
    return safeClient;
  }

  const db = readDB();
  const user = (db.users || []).find(
    (u) => String(u.id) === String(decodedUser.id)
  );
  const profile = db.profiles?.[String(decodedUser.id)] || null;

  const educationParts = [
    profile?.education?.degree,
    profile?.education?.subject,
  ]
    .map((v) => String(v || "").trim())
    .filter(Boolean);

  // Merge DB-backed attributes (authoritative for logged-in account) with client preferences
  return sanitizeUserContext({
    name: user?.name || safeClient.name,
    role: user?.role || decodedUser.role || safeClient.role,
    skills: profile?.skills || safeClient.skills,
    careerInterests:
      profile?.careerInterests || safeClient.careerInterests,
    preferredLanguage:
      safeClient.preferredLanguage || profile?.preferredLanguage,
    education:
      educationParts.length > 0
        ? educationParts.join(" in ")
        : safeClient.education,
  });
}

// GET /api/chatbot/status - Check whether Gemini API is configured & return safe profile context
router.get("/status", optionalAuth, (req, res) => {
  const configured = Boolean(getConfiguredApiKey());
  const personalization = resolveAuthenticatedContext(req.user, {});

  res.json({
    configured,
    authenticated: Boolean(req.user?.id),
    personalization,
  });
});

// POST /api/chatbot/message - Main personalized conversational Gemini endpoint
router.post("/message", optionalAuth, chatRateLimiter, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return res.status(400).json({
        error: "Invalid request payload.",
        code: "INVALID_PAYLOAD",
      });
    }

    const { message, history = [], userContext = {} } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please enter a message before sending.",
        code: "EMPTY_MESSAGE",
      });
    }

    if (message.trim().length > MAX_MESSAGE_CHARS) {
      return res.status(400).json({
        error: `Message is too long (maximum ${MAX_MESSAGE_CHARS} characters).`,
        code: "MESSAGE_TOO_LONG",
      });
    }

    if (history !== undefined && !Array.isArray(history)) {
      return res.status(400).json({
        error: "Conversation history must be an array.",
        code: "INVALID_HISTORY",
      });
    }

    if (
      userContext !== undefined &&
      (typeof userContext !== "object" || Array.isArray(userContext) || userContext === null)
    ) {
      return res.status(400).json({
        error: "userContext must be an object.",
        code: "INVALID_CONTEXT",
      });
    }

    const resolvedContext = resolveAuthenticatedContext(req.user, userContext);

    const { reply, model } = await generateChatReply({
      message: message.trim(),
      history,
      userContext: resolvedContext,
    });

    return res.json({
      reply,
      model,
      personalizationApplied: Object.keys(resolvedContext).length > 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const code = error.code || "CHATBOT_ERROR";
    const message =
      error.message ||
      "Unable to generate an AI response right now. Please try again.";

    console.error(`Chatbot error [${code}]:`, message);

    return res.status(statusCode).json({
      error: message,
      code,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
