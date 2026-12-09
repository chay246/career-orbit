import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API } from "../config/api";

const QUICK_ACTIONS = [
  { label: "⚛️ Explain React Hooks", prompt: "Explain React useEffect vs useMemo with a simple example" },
  { label: "⚡ Binary Search TC", prompt: "What is the time and space complexity of Binary Search?" },
  { label: "🌐 Express CORS & APIs", prompt: "How does CORS work in Node.js and Express?" },
  { label: "🗄️ DBMS Normalization", prompt: "Explain 1NF, 2NF, and 3NF in DBMS for beginners" },
  { label: "📄 ATS Resume Tips", prompt: "How can I make my software developer resume ATS-friendly?" },
  { label: "🎯 Interview Strategy", prompt: "Give me a structured preparation plan for a Full Stack interview" },
];

const LANGUAGE_OPTIONS = [
  { value: "", label: "Auto (Match my message)" },
  { value: "English", label: "English" },
  { value: "Hinglish", label: "Hinglish" },
  { value: "Hindi", label: "Hindi (हिन्दी)" },
  { value: "Bengali", label: "Bengali (বাংলা)" },
  { value: "Tamil", label: "Tamil (தமிழ்)" },
  { value: "Telugu", label: "Telugu (తెలుగు)" },
  { value: "Marathi", label: "Marathi (मराठी)" },
  { value: "Gujarati", label: "Gujarati (ગુજરાતી)" },
];

const SPEECH_LANG_MAP = {
  "": "en-IN",
  English: "en-IN",
  Hinglish: "en-IN",
  Hindi: "hi-IN",
  Bengali: "bn-IN",
  Tamil: "ta-IN",
  Telugu: "te-IN",
  Marathi: "mr-IN",
  Gujarati: "gu-IN",
};

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeSkillList(rawSkills) {
  if (!rawSkills) return [];
  if (Array.isArray(rawSkills)) {
    return rawSkills.map((s) => String(s || "").trim()).filter(Boolean);
  }
  return String(rawSkills)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function readLocalPersonalization() {
  const user = safeJsonParse(localStorage.getItem("hirehub_user"), null);
  const profile = safeJsonParse(localStorage.getItem("hirehub_profile"), null);
  const prefsKey = `careero_prefs_${user?.id || "guest"}`;
  const prefs = safeJsonParse(localStorage.getItem(prefsKey), {});

  const profileSkills = normalizeSkillList(profile?.skills);
  const prefSkills = normalizeSkillList(prefs?.skills);
  const mergedSkills = [...new Set([...profileSkills, ...prefSkills])];

  const educationParts = [
    profile?.education?.degree,
    profile?.education?.subject,
  ]
    .map((v) => String(v || "").trim())
    .filter(Boolean);

  return {
    isLoggedIn: Boolean(localStorage.getItem("hirehub_token") && user),
    userId: user?.id || "guest",
    name: user?.name ? String(user.name).trim() : "",
    role: user?.role ? String(user.role).trim() : "",
    skills: mergedSkills,
    careerInterests: String(
      prefs?.careerInterests || profile?.careerInterests || ""
    ).trim(),
    preferredLanguage: String(
      prefs?.preferredLanguage || profile?.preferredLanguage || ""
    ).trim(),
    education: educationParts.join(" in "),
  };
}

function buildWelcomeMessage(context) {
  const greeting = context.name ? `Hi **${context.name}**!` : "Hi there!";

  const details = [];
  if (context.role) details.push(`Role: \`${context.role}\``);
  if (context.skills?.length > 0) {
    details.push(`Skills: **${context.skills.slice(0, 6).join(", ")}**`);
  }
  if (context.careerInterests) {
    details.push(`Interests: **${context.careerInterests}**`);
  }

  const contextNote =
    details.length > 0
      ? `\n\n✨ *Personalized with your profile (${details.join(" • ")})*`
      : "";

  return {
    sender: "bot",
    isWelcome: true,
    text: `### 👋 ${greeting} I'm **CareeroAI**

Ask me anything about **coding (React, Node.js, JS)**, **DSA**, **CS subjects**, **interview prep**, **resume & career guidance**, or **general educational topics** — and feel free to ask follow-up questions!${contextNote}`,
  };
}

export default function CareeroAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState("normal"); // "normal" | "large" | "fullscreen"
  const [showPrefs, setShowPrefs] = useState(false);
  const [localContext, setLocalContext] = useState(() => readLocalPersonalization());
  const [serverContext, setServerContext] = useState(null);
  const [geminiConfigured, setGeminiConfigured] = useState(true);

  const mergedContext = useMemo(() => {
    const skills = [
      ...new Set([
        ...normalizeSkillList(serverContext?.skills),
        ...normalizeSkillList(localContext?.skills),
      ]),
    ];

    return {
      isLoggedIn: localContext.isLoggedIn,
      userId: localContext.userId,
      name: serverContext?.name || localContext.name || "",
      role: serverContext?.role || localContext.role || "",
      skills,
      careerInterests:
        localContext.careerInterests ||
        (Array.isArray(serverContext?.careerInterests)
          ? serverContext.careerInterests.join(", ")
          : serverContext?.careerInterests || ""),
      preferredLanguage:
        localContext.preferredLanguage || serverContext?.preferredLanguage || "",
      education: serverContext?.education || localContext.education || "",
    };
  }, [localContext, serverContext]);

  const [messages, setMessages] = useState(() => [
    buildWelcomeMessage(readLocalPersonalization()),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  // Editable preferences form state
  const [prefLanguage, setPrefLanguage] = useState(localContext.preferredLanguage);
  const [prefInterests, setPrefInterests] = useState(localContext.careerInterests);
  const [prefSkills, setPrefSkills] = useState(localContext.skills.join(", "));

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const syncServerContext = async () => {
    const token = localStorage.getItem("hirehub_token");
    try {
      const res = await axios.get(`${API}/chatbot/status`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setGeminiConfigured(res.data?.configured !== false);
      if (res.data?.personalization) {
        setServerContext(res.data.personalization);
      }
    } catch {
      // Backend might be offline; errors will be shown gracefully on send
    }
  };

  // Sync personalization when auth/profile changes across tabs or login/logout
  useEffect(() => {
    const handleSync = () => {
      const updated = readLocalPersonalization();
      setLocalContext(updated);
      setPrefLanguage(updated.preferredLanguage);
      setPrefInterests(updated.careerInterests);
      setPrefSkills(updated.skills.join(", "));
      setServerContext(null);
      syncServerContext();
    };

    handleSync();
    window.addEventListener("authChange", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("authChange", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  // Update welcome bubble dynamically if user has not sent messages yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.isWelcome) {
        return [buildWelcomeMessage(mergedContext)];
      }
      return prev;
    });
  }, [mergedContext]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [messages, isOpen, loading]);

  // Refreshed status when panel opens
  useEffect(() => {
    if (isOpen) {
      syncServerContext();
    }
  }, [isOpen]);

  // Allow Escape key to exit full-screen mode cleanly
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && viewMode === "fullscreen") {
        setViewMode("normal");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewMode]);

  const sendMessage = async (textOverride) => {
    const query = String(textOverride !== undefined ? textOverride : input).trim();
    if (!query || loading) return;

    const historyForApi = messages
      .filter((m) => !m.isWelcome && !m.isError)
      .slice(-12)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "model",
        text: m.text,
      }));

    const userMessage = { sender: "user", text: query };
    setMessages((prev) => [...prev, userMessage]);
    if (textOverride === undefined) {
      setInput("");
    } else {
      setInput("");
    }
    setVoiceError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("hirehub_token");
      const userContextPayload = {};

      if (mergedContext.name) userContextPayload.name = mergedContext.name;
      if (mergedContext.role) userContextPayload.role = mergedContext.role;
      if (mergedContext.skills?.length) userContextPayload.skills = mergedContext.skills;
      if (mergedContext.careerInterests) {
        userContextPayload.careerInterests = mergedContext.careerInterests;
      }
      if (mergedContext.preferredLanguage) {
        userContextPayload.preferredLanguage = mergedContext.preferredLanguage;
      }
      if (mergedContext.education) {
        userContextPayload.education = mergedContext.education;
      }

      const res = await axios.post(
        `${API}/chatbot/message`,
        {
          message: query,
          history: historyForApi,
          userContext: userContextPayload,
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          timeout: 30000,
        }
      );

      const botReply = res.data?.reply;
      if (!botReply) {
        throw new Error("AI assistant returned an empty response.");
      }

      setMessages((prev) => [...prev, { sender: "bot", text: botReply }]);
    } catch (err) {
      const serverMsg = err.response?.data?.error || err.response?.data?.message;
      const code = err.response?.data?.code;
      const status = err.response?.status;

      let displayError = serverMsg;
      if (!displayError) {
        if (err.code === "ERR_NETWORK") {
          displayError =
            "Unable to reach the CareerOrbit backend server (`http://localhost:5000`). Please start the backend server (`cd backend && npm start`).";
        } else if (status === 404) {
          displayError =
            "The chatbot endpoint (`/api/chatbot/message`) was not found on your running backend (404). Please **restart** your backend server (`cd backend && npm start`) so the new Gemini routes load.";
        } else if (err.code === "ECONNABORTED") {
          displayError =
            "The request to Groq AI timed out. Please try again.";
        } else {
          displayError =
            `Something went wrong while contacting Groq AI${status ? ` (HTTP ${status})` : ""}. Please check your backend terminal logs and try again.`;
        }
      }

      if (code === "GROQ_API_KEY_MISSING" || code === "GEMINI_API_KEY_MISSING") {
        setGeminiConfigured(false);
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          isError: true,
          text: `### ⚠️ Unable to Respond\n\n${displayError}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferences = (e) => {
    e.preventDefault();
    const prefsKey = `careero_prefs_${mergedContext.userId || "guest"}`;
    const payload = {
      preferredLanguage: prefLanguage.trim(),
      careerInterests: prefInterests.trim(),
      skills: prefSkills.trim(),
    };
    localStorage.setItem(prefsKey, JSON.stringify(payload));
    setLocalContext(readLocalPersonalization());
    setShowPrefs(false);
  };

  const handleClearChat = () => {
    setMessages([buildWelcomeMessage(mergedContext)]);
    setVoiceError("");
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError("Voice input is supported in Chrome or Edge browsers.");
      return;
    }

    if (voiceActive && recognitionRef.current) {
      recognitionRef.current.stop();
      setVoiceActive(false);
      return;
    }

    setVoiceError("");
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = SPEECH_LANG_MAP[mergedContext.preferredLanguage] || "en-IN";

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setVoiceActive(false);
      if (transcript) {
        sendMessage(transcript);
      }
    };

    recognition.onerror = (event) => {
      setVoiceActive(false);
      if (event.error === "not-allowed") {
        setVoiceError("Microphone permission denied. Please type your question.");
      } else if (event.error !== "aborted") {
        setVoiceError("Could not capture voice cleanly. Please try again.");
      }
    };

    recognition.onend = () => {
      setVoiceActive(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setVoiceActive(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const renderInlineFormatting = (text) => {
    const regex = /(\[.*?\]\(.*?\)|\*\*.*?\*\*|`.*?`|\\\(.*?\\\)|\$[^$\n]+?\$)/g;
    const segments = text.split(regex);

    return segments.map((seg, sIdx) => {
      if (!seg) return null;

      const linkMatch = seg.match(/^\[(.*?)\]\((.*?)\)$/);
      if (linkMatch) {
        const [, linkText, linkUrl] = linkMatch;
        const isInternal = linkUrl.startsWith("/");
        return isInternal ? (
          <Link
            key={sIdx}
            to={linkUrl}
            className="careero-chat-link"
            onClick={() => {
              if (window.innerWidth < 768) setIsOpen(false);
            }}
          >
            {linkText}
          </Link>
        ) : (
          <a
            key={sIdx}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="careero-chat-link"
          >
            {linkText}
          </a>
        );
      }

      if (seg.startsWith("**") && seg.endsWith("**") && seg.length >= 4) {
        return (
          <strong key={sIdx} className="careero-bold">
            {renderInlineFormatting(seg.slice(2, -2))}
          </strong>
        );
      }

      if (seg.startsWith("\\(") && seg.endsWith("\\)") && seg.length >= 4) {
        const inner = seg.slice(2, -2).replace(/\\log/g, "log").trim();
        return (
          <code key={sIdx} className="careero-inline-code">
            {inner}
          </code>
        );
      }

      if (
        (seg.startsWith("`") && seg.endsWith("`") && seg.length >= 2) ||
        (seg.startsWith("$") && seg.endsWith("$") && seg.length >= 2)
      ) {
        return (
          <code key={sIdx} className="careero-inline-code">
            {seg.slice(1, -1)}
          </code>
        );
      }

      return seg;
    });
  };

  const renderFormattedContent = (content) => {
    if (!content) return null;
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, pIdx) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const rawLines = part.slice(3, -3).trim().split("\n");
        const firstLine = rawLines[0]?.trim() || "";
        const hasLang = /^[a-zA-Z0-9#+_-]{1,15}$/.test(firstLine);
        const lang = hasLang ? firstLine : "code";
        const codeText = hasLang ? rawLines.slice(1).join("\n") : rawLines.join("\n");

        return (
          <div key={pIdx} className="careero-code-block">
            <div className="code-header-bar">
              <span>{lang}</span>
              <button
                type="button"
                className="copy-code-btn"
                onClick={() => navigator?.clipboard?.writeText(codeText)}
              >
                Copy
              </button>
            </div>
            <pre>
              <code>{codeText}</code>
            </pre>
          </div>
        );
      }

      const lines = part.split("\n");
      return (
        <div key={pIdx} className="careero-text-block">
          {lines.map((line, lIdx) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={lIdx} style={{ height: "6px" }} />;

            if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
              if (/^\|[\s:|-]+\|$/.test(trimmed)) return null;
              const cells = trimmed.split("|").slice(1, -1);
              return (
                <div
                  key={lIdx}
                  className="careero-table-row"
                  style={{
                    display: "flex",
                    gap: "10px",
                    margin: "4px 0",
                    background: "rgba(255,255,255,0.04)",
                    padding: "5px 8px",
                    borderRadius: "6px",
                    fontSize: "12.5px",
                  }}
                >
                  {cells.map((c, cIdx) => (
                    <span key={cIdx} style={{ flex: 1 }}>
                      {renderInlineFormatting(c.trim())}
                    </span>
                  ))}
                </div>
              );
            }

            if (trimmed === "---") {
              return (
                <hr
                  key={lIdx}
                  style={{ border: "none", borderTop: "1px solid #372e61", margin: "10px 0" }}
                />
              );
            }

            if (trimmed.startsWith("### ")) {
              return (
                <h4 key={lIdx} className="careero-h3">
                  {renderInlineFormatting(trimmed.slice(4))}
                </h4>
              );
            }

            if (trimmed.startsWith("#### ") || trimmed.startsWith("## ")) {
              const offset = trimmed.startsWith("#### ") ? 5 : 3;
              return (
                <h5 key={lIdx} className="careero-h4">
                  {renderInlineFormatting(trimmed.slice(offset))}
                </h5>
              );
            }

            if (trimmed.startsWith("> ")) {
              return (
                <blockquote key={lIdx} className="careero-quote">
                  {renderInlineFormatting(trimmed.slice(2))}
                </blockquote>
              );
            }

            if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
              return (
                <div key={lIdx} className="careero-bullet">
                  <span className="bullet-dot">•</span>
                  <span>{renderInlineFormatting(trimmed.slice(2))}</span>
                </div>
              );
            }

            const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
            if (numMatch) {
              return (
                <div key={lIdx} className="careero-numbered">
                  <span className="num-badge">{numMatch[1]}.</span>
                  <span>{renderInlineFormatting(numMatch[2])}</span>
                </div>
              );
            }

            return (
              <p key={lIdx} className="careero-p">
                {renderInlineFormatting(trimmed)}
              </p>
            );
          })}
        </div>
      );
    });
  };

  return (
    <div className={`careero-ai-root ${isOpen && viewMode === "fullscreen" ? "is-fullscreen-root" : ""}`}>
      {isOpen && (
        <div
          className={`careero-window ${
            viewMode === "fullscreen"
              ? "careero-window-fullscreen"
              : viewMode === "large"
              ? "careero-window-large"
              : ""
          }`}
          role="dialog"
          aria-label="CareeroAI Chatbot"
        >
          <div className="careero-header">
            <div className="header-info-box">
              <div className="header-avatar">
                <span>🤖</span>
                <span
                  className="online-indicator"
                  style={{ background: geminiConfigured ? "#10b981" : "#f59e0b" }}
                />
              </div>
              <div className="header-titles">
                <div className="title-row">
                  <h3>CareeroAI</h3>
                  <span className="pro-badge">Groq AI</span>
                </div>
                <p>
                  {mergedContext.name
                    ? `Personalized for ${mergedContext.name}`
                    : "Career & Learning Copilot"}
                </p>
              </div>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className={`hdr-btn ${showPrefs ? "active-hdr-btn" : ""}`}
                onClick={() => setShowPrefs((prev) => !prev)}
                title="Personalization preferences"
                aria-label="Personalization preferences"
              >
                ⚙️
              </button>
              <button
                type="button"
                className={`hdr-btn ${viewMode === "large" ? "active-hdr-btn" : ""}`}
                onClick={() =>
                  setViewMode((prev) => (prev === "large" ? "normal" : "large"))
                }
                title={viewMode === "large" ? "Compact size" : "Expand chat size"}
                aria-label={viewMode === "large" ? "Compact size" : "Expand chat size"}
              >
                {viewMode === "large" ? "⤡" : "⤢"}
              </button>
              <button
                type="button"
                className={`hdr-btn ${viewMode === "fullscreen" ? "active-hdr-btn" : ""}`}
                onClick={() =>
                  setViewMode((prev) =>
                    prev === "fullscreen" ? "normal" : "fullscreen"
                  )
                }
                title={viewMode === "fullscreen" ? "Exit Full Screen (Esc)" : "Full Screen"}
                aria-label={viewMode === "fullscreen" ? "Exit Full Screen" : "Full Screen"}
              >
                {viewMode === "fullscreen" ? "🗗" : "⛶"}
              </button>
              <button
                type="button"
                className="hdr-btn"
                onClick={handleClearChat}
                title="Clear chat"
                aria-label="Clear chat"
              >
                🔄
              </button>
              <button
                type="button"
                className="hdr-btn close-btn"
                onClick={() => {
                  setIsOpen(false);
                  if (viewMode === "fullscreen") setViewMode("normal");
                }}
                title="Close CareeroAI"
                aria-label="Close CareeroAI"
              >
                ×
              </button>
            </div>
          </div>

          {!geminiConfigured && (
            <div className="careero-config-banner">
              ⚠️ Set <code>GROQ_API_KEY</code> in <code>backend/.env</code> to activate live AI answers.
            </div>
          )}

          {showPrefs && (
            <form className="careero-prefs-panel" onSubmit={handleSavePreferences}>
              <div className="prefs-title">Personalize Your AI Context</div>
              <label className="prefs-field">
                <span>Preferred Language</span>
                <select
                  value={prefLanguage}
                  onChange={(e) => setPrefLanguage(e.target.value)}
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="prefs-field">
                <span>Career Interests</span>
                <input
                  type="text"
                  value={prefInterests}
                  onChange={(e) => setPrefInterests(e.target.value)}
                  placeholder="e.g., Full Stack, Backend, DSA, Cloud"
                />
              </label>
              <label className="prefs-field">
                <span>Skills (comma separated)</span>
                <input
                  type="text"
                  value={prefSkills}
                  onChange={(e) => setPrefSkills(e.target.value)}
                  placeholder="e.g., React, Node.js, JavaScript"
                />
              </label>
              <div className="prefs-actions">
                <button
                  type="button"
                  className="prefs-cancel-btn"
                  onClick={() => setShowPrefs(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="prefs-save-btn">
                  Save Context
                </button>
              </div>
            </form>
          )}

          <div className="careero-quick-bar">
            <div className="quick-scroll-inner">
              {QUICK_ACTIONS.map((action, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="quick-chip"
                  disabled={loading}
                  onClick={() => sendMessage(action.prompt)}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>

          <div className="careero-messages-container">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`careero-msg-row ${msg.sender === "user" ? "user-row" : "bot-row"}`}
              >
                {msg.sender === "bot" && (
                  <div className="msg-bot-avatar">🤖</div>
                )}
                <div
                  className={`careero-bubble ${
                    msg.sender === "user"
                      ? "user-bubble"
                      : msg.isError
                      ? "bot-bubble error-bubble"
                      : "bot-bubble"
                  }`}
                >
                  {msg.sender === "bot"
                    ? renderFormattedContent(msg.text)
                    : msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="careero-msg-row bot-row">
                <div className="msg-bot-avatar">🤖</div>
                <div className="careero-bubble bot-bubble typing-bubble">
                  <div className="typing-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="typing-text">CareeroAI is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="careero-footer">
            {voiceError && <div className="careero-voice-error">{voiceError}</div>}
            <form
              className="careero-input-form"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  voiceActive
                    ? "Listening... speak your question"
                    : "Ask about coding, DSA, interviews, or career..."
                }
                className="careero-input"
                disabled={loading}
              />
              <button
                type="button"
                className={`careero-mic-inline-btn ${voiceActive ? "active" : ""}`}
                onClick={toggleVoiceInput}
                disabled={loading}
                title={voiceActive ? "Stop voice input" : "Ask with voice"}
                aria-label="Voice input"
              >
                {voiceActive ? "⏹" : "🎤"}
              </button>
              <button
                type="submit"
                className="careero-send-btn"
                disabled={loading || !input.trim()}
                aria-label="Send message"
              >
                ➤
              </button>
            </form>
            <div className="careero-footer-footnote">
              <span>⚡ Powered by <strong>Groq AI</strong></span>
              <span>•</span>
              <span>{mergedContext.preferredLanguage || "Context-aware"}</span>
            </div>
          </div>
        </div>
      )}

      {/* Always-accessible floating toggle button in the bottom-right corner (hidden while fullscreen) */}
      {!(isOpen && viewMode === "fullscreen") && (
        <button
          type="button"
          className={`careero-trigger-btn ${isOpen ? "is-open" : ""}`}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Close CareeroAI Assistant" : "Open CareeroAI Assistant"}
          aria-expanded={isOpen}
        >
          <div className="trigger-pulse-glow" />
          <div className="trigger-icon-wrap">
            <span className="trigger-robot-icon">{isOpen ? "✕" : "🤖"}</span>
            {!isOpen && <span className="trigger-sparkle">✨</span>}
          </div>
          <div className="trigger-text-wrap">
            <span className="trigger-name">{isOpen ? "Close Chat" : "CareeroAI"}</span>
            <span className="trigger-status">
              {isOpen ? "Click to minimize" : "AI Career Copilot"}
            </span>
          </div>
        </button>
      )}
    </div>
  );
}
