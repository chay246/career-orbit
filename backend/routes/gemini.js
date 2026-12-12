const express = require("express");
const {
  generateChatReply,
  sanitizeUserContext,
} = require("../services/groqChatbotService");
const { createChatbotRateLimiter } = require("../middleware/chatbotRateLimiter");

const router = express.Router();

const legacyRateLimiter = createChatbotRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
});

// POST /api/ai/gemini - Legacy Gemini AI endpoint wired to shared Gemini service
router.post("/gemini", legacyRateLimiter, async (req, res) => {
  try {
    const { message, history = [], userProfile = {} } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message is required.",
        code: "EMPTY_MESSAGE",
      });
    }

    if (!Array.isArray(history)) {
      return res.status(400).json({
        error: "History must be an array.",
        code: "INVALID_HISTORY",
      });
    }

    const safeContext = sanitizeUserContext(userProfile);
    const { reply, model } = await generateChatReply({
      message: message.trim(),
      history,
      userContext: safeContext,
    });

    return res.json({
      reply,
      model,
      type: "gemini_ai",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const code = error.code || "GEMINI_ERROR";
    console.error(`Gemini route error [${code}]:`, error.message);

    return res.status(statusCode).json({
      error: error.message || "AI service temporarily unavailable.",
      code,
      timestamp: new Date().toISOString(),
    });
  }
});

// GET /api/ai/voice-config - Supported voice input languages
router.get("/voice-config", (req, res) => {
  res.json({
    languages: [
      { code: "en-US", name: "English (US)" },
      { code: "en-IN", name: "English (India)" },
      { code: "hi-IN", name: "Hindi (India)" },
      { code: "bn-IN", name: "Bengali (India)" },
      { code: "te-IN", name: "Telugu (India)" },
      { code: "ta-IN", name: "Tamil (India)" },
      { code: "mr-IN", name: "Marathi (India)" },
      { code: "gu-IN", name: "Gujarati (India)" },
    ],
    defaultLanguage: "en-IN",
  });
});

// POST /api/ai/voice-chat - Voice-to-text AI chat endpoint backed by Gemini
router.post("/voice-chat", legacyRateLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const message = body.message;
    const language = body.language || "en-IN";
    const history = Array.isArray(body.history) ? body.history : [];
    const userProfile = body.userProfile || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Voice message is required.",
        code: "EMPTY_MESSAGE",
      });
    }

    const languageMap = {
      "en-US": "English",
      "en-IN": "English (Indian)",
      "hi-IN": "Hindi",
      "bn-IN": "Bengali",
      "te-IN": "Telugu",
      "ta-IN": "Tamil",
      "mr-IN": "Marathi",
      "gu-IN": "Gujarati",
    };

    const detectedLang =
      userProfile.preferredLanguage || languageMap[language] || "English";

    const safeContext = sanitizeUserContext({
      ...userProfile,
      preferredLanguage: detectedLang,
    });

    const { reply, model } = await generateChatReply({
      message: message.trim(),
      history,
      userContext: safeContext,
    });

    return res.json({
      reply,
      model,
      type: "voice_ai",
      language: detectedLang,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const code = error.code || "VOICE_GEMINI_ERROR";
    console.error(`Voice chat error [${code}]:`, error.message);

    return res.status(statusCode).json({
      error: error.message || "AI service temporarily unavailable.",
      code,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;
