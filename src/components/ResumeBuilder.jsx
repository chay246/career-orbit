import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import jsPDF from "jspdf";

const initialResume = {
  fullName: "",
  professionalTitle: "",
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  github: "",
  portfolio: "",
  summary: "",
  template: "modern",
  atsKeywords: "",
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certifications: [],
  languages: [],
  achievements: [],
};

const initialEntry = { id: Date.now(), title: "", organization: "", duration: "", description: "", location: "" };
const initialSkill = { id: Date.now(), name: "", level: "Intermediate" };
const initialEducation = { id: Date.now(), degree: "", institution: "", year: "", cgpa: "", location: "" };

const TEMPLATES = [
  { id: "modern", name: "Modern", description: "Clean, ATS-friendly with accent colors" },
  { id: "classic", name: "Classic", description: "Traditional black & white, conservative" },
  { id: "creative", name: "Creative", description: "Bold design for design/creative roles" },
];

const TEMPLATE_THEMES = {
  modern: {
    accent: "#4f46e5",
    accentAlt: "#6366f1",
    accentSoft: "#eef2ff",
    border: "#c7d2fe",
    rgb: [79, 70, 229],
    rgbAlt: [99, 102, 241],
    nameSize: 24,
    titleSize: 13,
  },
  classic: {
    accent: "#475569",
    accentAlt: "#64748b",
    accentSoft: "#f1f5f9",
    border: "#cbd5e1",
    rgb: [71, 85, 105],
    rgbAlt: [100, 116, 139],
    nameSize: 20,
    titleSize: 11,
  },
  creative: {
    accent: "#a855f7",
    accentAlt: "#ec4899",
    accentSoft: "#faf5ff",
    border: "#e9d5ff",
    rgb: [168, 85, 247],
    rgbAlt: [236, 72, 153],
    nameSize: 23,
    titleSize: 12,
  },
};

const SECTION_ICONS = {
  summary: "👤",
  experience: "💼",
  education: "🎓",
  skills: "🛠️",
  projects: "📁",
  certifications: "🏅",
  languages: "🌐",
  achievements: "🏆",
};

// Website-style skill options, grouped so students can pick instead of type.
const SKILL_GROUPS = [
  {
    label: "Frontend",
    options: ["React", "Angular", "Vue.js", "JavaScript", "TypeScript", "HTML5", "CSS3", "Tailwind CSS", "Bootstrap", "Redux Toolkit", "Next.js"],
  },
  {
    label: "Backend",
    options: ["Node.js", "Express.js", "Python", "Java", "C++", "C#", "PHP", "Go", "Spring Boot", "Django", "Flask", "REST APIs", "GraphQL"],
  },
  {
    label: "Databases",
    options: ["SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "SQLite", "Oracle", "DynamoDB"],
  },
  {
    label: "DevOps & Tools",
    options: ["Git", "GitHub", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "CI/CD", "Jenkins", "Linux", "Nginx", "Postman", "Figma"],
  },
  {
    label: "Testing",
    options: ["Jest", "Cypress", "Selenium", "Playwright", "Unit Testing", "TDD"],
  },
  {
    label: "Data & AI",
    options: ["Pandas", "NumPy", "TensorFlow", "PyTorch", "Machine Learning", "Data Analysis", "Power BI"],
  },
  {
    label: "Professional",
    options: ["Communication", "Leadership", "Problem Solving", "Teamwork", "Agile", "Scrum"],
  },
];

const ALL_SKILLS = SKILL_GROUPS.flatMap((group) => group.options);

const ACTION_VERBS = [
  "Developed", "Designed", "Implemented", "Led", "Managed", "Created",
  "Optimized", "Built", "Deployed", "Reduced", "Increased", "Improved",
  "Automated", "Architected", "Collaborated", "Delivered",
];

const ACTION_VERB_SET = new Set(ACTION_VERBS.map((verb) => verb.toLowerCase()));

const WEAK_PHRASES = [
  { phrase: "worked on", replacement: "Developed" },
  { phrase: "responsible for", replacement: "Owned" },
  { phrase: "helped with", replacement: "Collaborated on" },
  { phrase: "made", replacement: "Built" },
  { phrase: "fixed", replacement: "Resolved" },
];

const RICH_PLACEHOLDER =
  "Tip: use **bold**, *italic*, ==highlight==, • bullets and strong verbs (e.g. Developed a feature that reduced load time by 30%)";

// Weights add up to 100.
const ATS_WEIGHTS = {
  contact: 12,
  title: 6,
  summary: 10,
  keywords: 12,
  skills: 10,
  quantified: 10,
  verbs: 8,
  bullets: 10,
  education: 6,
  projects: 4,
  completeness: 6,
  length: 6,
};

function generateId() {
  return Date.now() + Math.random();
}

function addEntry(arr, initial) {
  return [...arr, { ...initial, id: generateId() }];
}

function removeEntry(arr, id) {
  return arr.filter((item) => item.id !== id);
}

function updateEntry(arr, id, values) {
  return arr.map((item) => (item.id === id ? { ...item, ...values } : item));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Plain text for PDF export and ATS analysis: removes every formatting token. */
function stripMarkdown(text) {
  return String(text ?? "")
    .replace(/\*\*/g, "")
    .replace(/==/g, "")
    .replace(/\*/g, "")
    .replace(/^[ \t]*•[ \t]*/gm, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** Renders markdown-like tokens as React nodes (never as raw HTML). */
function renderRich(text) {
  const value = String(text ?? "");
  const tokenPattern = /(\*\*[^*]*\*\*|\*[^*]*\*|==[^=]*==)/g;

  return value.split("\n").map((line, lineIndex) => {
    const parts = line.split(tokenPattern).filter((part) => part !== "");

    return (
      <span key={`rich-line-${lineIndex}`}>
        {lineIndex > 0 ? <br /> : null}
        {parts.map((part, index) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={`token-${index}`}>{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith("==") && part.endsWith("==")) {
            return <mark key={`token-${index}`} className="rich-highlight">{part.slice(2, -2)}</mark>;
          }
          if (part.startsWith("*") && part.endsWith("*")) {
            return <em key={`token-${index}`}>{part.slice(1, -1)}</em>;
          }
          return part;
        })}
      </span>
    );
  });
}

/** Textarea + formatting toolbar that acts on the current selection/cursor. */
function RichTextField({
  value = "",
  onChange,
  placeholder = RICH_PLACEHOLDER,
  rows = 3,
  className = "entry-input",
}) {
  const textareaRef = useRef(null);
  const pendingSelection = useRef(null);
  const [verb, setVerb] = useState(ACTION_VERBS[0]);

  useEffect(() => {
    if (!pendingSelection.current || !textareaRef.current) return;
    const { start, end } = pendingSelection.current;
    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(start, end);
    pendingSelection.current = null;
  }, [value]);

  const applyFormat = (formatter) => {
    const element = textareaRef.current;
    const start = element ? element.selectionStart : value.length;
    const end = element ? element.selectionEnd : start;
    const result = formatter(value.slice(start, end), start, end, value);
    pendingSelection.current = { start: result.start, end: result.end };
    onChange(result.next);
  };

  const wrapSelection = (before, after, fallback) => (selected, start, end, current) => {
    const inner = selected || fallback;
    const next = `${current.slice(0, start)}${before}${inner}${after}${current.slice(end)}`;
    return {
      next,
      start: start + before.length,
      end: start + before.length + inner.length,
    };
  };

  const insertBullet = (selected, start, end, current) => {
    const lineStart = current.lastIndexOf("\n", start > 0 ? start - 1 : 0) + 1;
    const block = current.slice(lineStart, end);
    const lines = block.split("\n");
    const formattedLines = lines.map((line) =>
      line.trimStart().startsWith("• ") ? line : `• ${line}`
    );
    const formatted = formattedLines.join("\n");
    const next = `${current.slice(0, lineStart)}${formatted}${current.slice(end)}`;
    return {
      next,
      start: lineStart,
      end: lineStart + formattedLines[0].length,
    };
  };

  const insertVerb = (selected, start, end, current) => {
    const insertion = `${verb} `;
    const next = `${current.slice(0, start)}${insertion}${current.slice(end)}`;
    return { next, start: start + insertion.length, end: start + insertion.length };
  };

  return (
    <div className="rich-text-field">
      <div className="rich-toolbar" role="toolbar" aria-label="Text formatting">
        <button
          type="button"
          className="rich-toolbar-btn"
          title="Bold — wraps the selection in **text**"
          onClick={() => applyFormat(wrapSelection("**", "**", "bold text"))}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className="rich-toolbar-btn"
          title="Italic — wraps the selection in *text*"
          onClick={() => applyFormat(wrapSelection("*", "*", "italic text"))}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className="rich-toolbar-btn"
          title="Bullet — inserts • at the start of the line"
          onClick={() => applyFormat(insertBullet)}
        >
          •
        </button>
        <button
          type="button"
          className="rich-toolbar-btn"
          title="Highlight — wraps the selection in ==text=="
          onClick={() => applyFormat(wrapSelection("==", "==", "highlighted"))}
        >
          ✨
        </button>
        <div className="rich-verb-picker">
          <select
            className="rich-verb-select"
            title="Choose an action verb"
            value={verb}
            onChange={(event) => setVerb(event.target.value)}
          >
            {ACTION_VERBS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <button
            type="button"
            className="rich-toolbar-btn rich-verb-btn"
            title={`Insert action verb: ${verb}`}
            onClick={() => applyFormat(insertVerb)}
          >
            ⚡
          </button>
        </div>
      </div>
      <textarea
        ref={textareaRef}
        className={`${className} rich-text-input`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        placeholder={placeholder}
      />
      <span className="rich-text-hint">**bold** · *italic* · ==highlight== · • bullet</span>
    </div>
  );
}

/** Searchable, grouped skill picker with selectable options (like job sites). */
function SkillPicker({ selectedNames, onSelect }) {
  const [query, setQuery] = useState("");
  const cleanQuery = query.trim();
  const lowerQuery = cleanQuery.toLowerCase();

  const selectedSet = useMemo(
    () => new Set(selectedNames.map((name) => String(name || "").trim().toLowerCase()).filter(Boolean)),
    [selectedNames]
  );

  const visibleGroups = useMemo(() => {
    if (!lowerQuery) return SKILL_GROUPS;
    return SKILL_GROUPS
      .map((group) => ({
        ...group,
        options: group.options.filter((option) => option.toLowerCase().includes(lowerQuery)),
      }))
      .filter((group) => group.options.length > 0);
  }, [lowerQuery]);

  const hasExactOption = ALL_SKILLS.some((option) => option.toLowerCase() === lowerQuery);

  const handleCustom = () => {
    if (!cleanQuery || hasExactOption) return;
    onSelect(cleanQuery);
    setQuery("");
  };

  return (
    <div className="skill-picker">
      <label className="skill-picker-label" htmlFor="skill-search">
        🎯 Choose skills from options (or search your own)
      </label>
      <input
        id="skill-search"
        className="resume-input skill-search-input"
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search e.g. React, SQL, Docker..."
        list="careerorbit-skill-options"
      />

      <datalist id="careerorbit-skill-options">
        {ALL_SKILLS.map((option) => <option key={option} value={option} />)}
      </datalist>

      <div className="skill-groups">
        {visibleGroups.map((group) => (
          <div className="skill-group" key={group.label}>
            <span className="skill-group-label">{group.label}</span>
            <div className="skill-chips">
              {group.options.map((option) => {
                const isSelected = selectedSet.has(option.toLowerCase());
                return (
                  <button
                    type="button"
                    key={option}
                    className={`skill-chip ${isSelected ? "selected" : ""}`}
                    disabled={isSelected}
                    title={isSelected ? `${option} already added` : `Add ${option}`}
                    onClick={() => onSelect(option)}
                  >
                    {isSelected ? "✓" : "+"} {option}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {cleanQuery && !hasExactOption && (
          <button type="button" className="skill-chip skill-chip-custom" onClick={handleCustom}>
            + Add “{cleanQuery}”
          </button>
        )}
      </div>

      <p className="skill-picker-hint">
        Click a skill to add it. Selected skills show below with a level dropdown.
      </p>
    </div>
  );
}

function PreviewSection({ title, icon, theme, children }) {
  return (
    <section className="resume-paper-section">
      <h3
        className="resume-section-title"
        style={{ color: theme.accent, borderBottomColor: theme.border }}
      >
        <span className="resume-section-icon" aria-hidden="true">{icon}</span> {title}
      </h3>
      {children}
    </section>
  );
}

function collectTextLocations(resume) {
  const locations = [
    { section: null, field: "summary", label: "Professional Summary", text: resume.summary || "" },
  ];

  ["experience", "projects", "certifications", "achievements"].forEach((section) => {
    (resume[section] || []).forEach((entry) => {
      locations.push({
        section,
        id: entry.id,
        field: "description",
        label: entry.title || section.charAt(0).toUpperCase() + section.slice(1),
        text: entry.description || "",
      });
    });
  });

  return locations;
}

function resumeHaystack(resume) {
  const parts = [
    resume.fullName,
    resume.professionalTitle,
    resume.summary,
    ...(resume.experience || []).flatMap((item) => [item.title, item.organization, item.description, item.location]),
    ...(resume.education || []).flatMap((item) => [item.degree, item.institution, item.description]),
    ...(resume.skills || []).map((item) => item.name),
    ...(resume.projects || []).flatMap((item) => [item.title, item.organization, item.description]),
    ...(resume.certifications || []).flatMap((item) => [item.title, item.organization, item.description]),
    ...(resume.languages || []).map((item) => item.title),
    ...(resume.achievements || []).flatMap((item) => [item.title, item.description]),
  ];

  return parts.filter(Boolean).join(" ").toLowerCase();
}

function analyzeResume(resume) {
  const checks = [];
  const push = (id, label, score, max, detail) =>
    checks.push({ id, label, detail, max, score: Math.max(0, Math.min(max, score)) });

  // 1. Contact information (12)
  let contact = 0;
  if (String(resume.fullName || "").trim()) contact += 4;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(resume.email || "").trim())) contact += 4;
  if (String(resume.phone || "").trim()) contact += 2;
  if (String(resume.location || "").trim()) contact += 1;
  if ([resume.linkedin, resume.github, resume.portfolio].some((item) => String(item || "").trim())) contact += 1;
  push("contact", "Contact Information", contact, ATS_WEIGHTS.contact, "Name, email, phone, location and links");

  // 2. Professional title (6)
  const hasTitle = Boolean(String(resume.professionalTitle || "").trim());
  push("title", "Professional Title", hasTitle ? ATS_WEIGHTS.title : 0, ATS_WEIGHTS.title, hasTitle ? "Target role declared" : "Add a target job title");

  // 3. Summary length (10)
  const summaryLength = stripMarkdown(resume.summary).length;
  const summaryScore = summaryLength >= 180 ? 10 : summaryLength >= 80 ? 7 : summaryLength >= 40 ? 4 : 0;
  push("summary", "Summary Quality", summaryScore, ATS_WEIGHTS.summary, `${summaryLength} characters`);

  // 4. Keyword coverage (12)
  const keywords = String(resume.atsKeywords || "")
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  const haystack = resumeHaystack(resume);
  const matchedKeywords = keywords.filter((keyword) => haystack.includes(keyword.toLowerCase()));
  const keywordScore = keywords.length ? Math.round((matchedKeywords.length / keywords.length) * ATS_WEIGHTS.keywords) : 0;
  push(
    "keywords",
    "Keyword Coverage",
    keywordScore,
    ATS_WEIGHTS.keywords,
    keywords.length ? `${matchedKeywords.length}/${keywords.length} target keywords found` : "No target keywords set"
  );

  // 5. Skills depth (10)
  const skillCount = (resume.skills || []).filter((item) => String(item.name || "").trim()).length;
  const skillsScore = skillCount >= 8 ? 10 : skillCount >= 5 ? 8 : skillCount >= 3 ? 6 : skillCount >= 1 ? 4 : 0;
  push("skills", "Skills Depth", skillsScore, ATS_WEIGHTS.skills, `${skillCount} skills listed`);

  // 6. Quantified achievements (10)
  const descriptions = collectTextLocations(resume)
    .map((location) => stripMarkdown(location.text))
    .filter(Boolean);
  const quantifiedCount = descriptions.filter((text) => /%|\d+/.test(text)).length;
  const quantifiedScore = quantifiedCount >= 3 ? 10 : quantifiedCount === 2 ? 7 : quantifiedCount === 1 ? 4 : 0;
  push("quantified", "Quantified Results", quantifiedScore, ATS_WEIGHTS.quantified, `${quantifiedCount} sections contain metrics`);

  // 7. Action verbs (8)
  const verbEntries = descriptions.filter((text) => text.length > 8);
  const verbHits = verbEntries.filter((text) =>
    ACTION_VERB_SET.has(text.split(/\s+/)[0].replace(/[^a-z]/gi, "").toLowerCase())
  ).length;
  const verbScore = verbEntries.length ? Math.round((verbHits / verbEntries.length) * ATS_WEIGHTS.verbs) : 0;
  push("verbs", "Action Verbs", verbScore, ATS_WEIGHTS.verbs, `${verbHits}/${verbEntries.length} descriptions start with a verb`);

  // 8. Experience bullets (10)
  const experiences = (resume.experience || []).filter((item) => item.title || item.organization || item.description);
  const bulletEntries = experiences.filter((item) => /(^|\n)[ \t]*•/.test(item.description || ""));
  const bulletScore = experiences.length ? Math.round((bulletEntries.length / experiences.length) * ATS_WEIGHTS.bullets) : 0;
  push("bullets", "Experience Bullets", bulletScore, ATS_WEIGHTS.bullets, `${bulletEntries.length}/${experiences.length} roles use bullets`);

  // 9. Education (6)
  const hasEducation = (resume.education || []).some((item) => item.degree || item.institution);
  push("education", "Education", hasEducation ? ATS_WEIGHTS.education : 0, ATS_WEIGHTS.education, hasEducation ? "Education details present" : "Add education details");

  // 10. Projects (4)
  const hasProjects = (resume.projects || []).some((item) => item.title || item.description);
  push("projects", "Projects", hasProjects ? ATS_WEIGHTS.projects : 0, ATS_WEIGHTS.projects, hasProjects ? "Projects included" : "Add a project");

  // 11. Section completeness (6)
  const filledSections = [
    summaryLength > 0,
    experiences.length > 0,
    hasEducation,
    skillCount > 0,
    hasProjects,
    (resume.certifications || []).some((item) => item.title || item.description),
    (resume.languages || []).some((item) => item.title),
    (resume.achievements || []).some((item) => item.title || item.description),
  ].filter(Boolean).length;
  push(
    "completeness",
    "Section Completeness",
    Math.round((filledSections / 8) * ATS_WEIGHTS.completeness),
    ATS_WEIGHTS.completeness,
    `${filledSections}/8 sections filled`
  );

  // 12. Resume length (6)
  const wordCount = haystack ? haystack.split(/\s+/).filter(Boolean).length : 0;
  const lengthScore = wordCount >= 250 && wordCount <= 900 ? 6 : wordCount >= 150 ? 4 : wordCount > 900 ? 3 : wordCount >= 60 ? 2 : 0;
  push("length", "Resume Length", lengthScore, ATS_WEIGHTS.length, `${wordCount} words`);

  const score = Math.min(100, Math.round(checks.reduce((total, check) => total + check.score, 0)));
  return { score, checks, keywords, matchedKeywords };
}

function updateTextAt(resume, location, text) {
  if (!location.id) return { ...resume, [location.field]: text };
  return {
    ...resume,
    [location.section]: (resume[location.section] || []).map((item) =>
      item.id === location.id ? { ...item, [location.field]: text } : item
    ),
  };
}

function prependVerb(raw, verb) {
  const text = String(raw || "");
  const bulletPrefix = text.match(/^[ \t]*•[ \t]*/);
  const prefix = bulletPrefix ? bulletPrefix[0] : "";
  return `${prefix}${verb} ${text.slice(prefix.length)}`;
}

/** Every suggestion carries a pure apply(resume) => newResume patch. */
function buildSuggestions(resume, analysis) {
  const suggestions = [];
  const add = (suggestion) =>
    suggestions.push({ ...suggestion, id: `ats-${suggestions.length + 1}-${suggestion.kind}` });

  const summaryText = stripMarkdown(resume.summary);
  if (summaryText.length < 120) {
    const skills = (resume.skills || []).map((item) => item.name).filter(Boolean).slice(0, 3).join(", ") || "your core skills";
    const focus = (analysis.keywords || []).slice(0, 3).join(", ") || "the target role";
    const replacement = `${String(resume.professionalTitle || "").trim() || "Results-driven professional"} skilled in ${skills}, with hands-on experience delivering measurable results aligned with ${focus}.`;
    add({
      kind: "summary",
      issue: summaryText ? `Professional Summary is only ${summaryText.length} characters (aim for 150+).` : "Professional Summary is empty.",
      current: summaryText || "none",
      replacement,
      reason: "A 2-3 sentence summary containing the role's keywords helps recruiters and ATS systems qualify you quickly.",
      apply: (prev) => ({ ...prev, summary: replacement }),
    });
  }

  if (!String(resume.professionalTitle || "").trim()) {
    add({
      kind: "title",
      issue: "No professional title is declared at the top of the resume.",
      current: "none",
      replacement: "Software Engineer",
      reason: "The headline is one of the first fields an ATS parses; make it match the job title you are targeting.",
      apply: (prev) => ({ ...prev, professionalTitle: "Software Engineer" }),
    });
  }

  (analysis.keywords || []).forEach((keyword) => {
    if ((analysis.matchedKeywords || []).includes(keyword)) return;
    add({
      kind: "keyword",
      issue: `Target keyword "${keyword}" is missing from your resume.`,
      current: "not present",
      replacement: keyword,
      reason: "Mirroring exact keywords from the job description is the strongest ATS match signal.",
      apply: (prev) => ({
        ...prev,
        skills: [...(prev.skills || []), { id: generateId(), name: keyword, level: "Intermediate" }],
      }),
    });
  });

  const locations = collectTextLocations(resume);

  locations.forEach((location) => {
    const raw = String(location.text || "");
    if (!raw.trim()) return;
    WEAK_PHRASES.forEach(({ phrase, replacement }) => {
      const pattern = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, "i");
      const match = raw.match(pattern);
      if (!match) return;
      add({
        kind: "weak",
        issue: `Weak phrase "${match[0]}" found in ${location.label}.`,
        current: match[0],
        replacement,
        reason: "Decisive verbs read as ownership and confidence instead of vague participation.",
        apply: (prev) => updateTextAt(prev, location, raw.replace(pattern, replacement)),
      });
    });
  });

  locations.forEach((location, index) => {
    const clean = stripMarkdown(location.text);
    if (clean.length <= 12) return;
    const firstWord = clean.split(/\s+/)[0];
    if (ACTION_VERB_SET.has(firstWord.replace(/[^a-z]/gi, "").toLowerCase())) return;
    const verb = index % 2 === 0 ? "Developed" : "Led";
    const firstLine = clean.split("\n")[0];
    const sample = firstLine.length > 70 ? `${firstLine.slice(0, 70)}...` : firstLine;
    add({
      kind: "verb",
      issue: `${location.label} starts with "${firstWord}" instead of an action verb.`,
      current: firstWord,
      replacement: `${verb} ${sample.charAt(0).toLowerCase()}${sample.slice(1)}`,
      reason: "Starting with a strong action verb makes your contribution clear in the first three words.",
      apply: (prev) => updateTextAt(prev, location, prependVerb(location.text, verb)),
    });
  });

  locations.forEach((location) => {
    const clean = stripMarkdown(location.text);
    if (!clean || clean.length < 10 || /%|\d+/.test(clean)) return;
    const firstSentence = clean.split(/[.!?]\s|\n/)[0];
    const sample = firstSentence.length > 80 ? `${firstSentence.slice(0, 80)}...` : firstSentence;
    add({
      kind: "metric",
      issue: `${location.label} contains no measurable result.`,
      current: sample,
      replacement: `${sample} — reduced processing time by 30%`,
      reason: "Numbers (%, time saved, revenue, volume) turn claims into evidence and stand out to recruiters.",
      apply: (prev) =>
        updateTextAt(prev, location, `${String(location.text || "").trimEnd()} Reduced processing time by 30%.`),
    });
  });

  return suggestions.slice(0, 12);
}

export default function ResumeBuilder() {
  const [resume, setResume] = useState(initialResume);
  const [error, setError] = useState("");
  const [atsReport, setAtsReport] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const pdfRef = useRef(null);
  const atsPanelRef = useRef(null);

  const analysis = useMemo(() => analyzeResume(resume), [resume]);
  const theme = TEMPLATE_THEMES[resume.template] || TEMPLATE_THEMES.modern;
  const suggestions = atsReport?.suggestions || [];

  useEffect(() => {
    if (!showSuggestions || !atsPanelRef.current) return;
    atsPanelRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showSuggestions, scrollTick]);

  const updateField = (name, value) => {
    setResume((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const addEducation = useCallback(() => setResume((p) => ({ ...p, education: addEntry(p.education, initialEducation) }), []));
  const removeEducation = useCallback((id) => setResume((p) => ({ ...p, education: removeEntry(p.education, id) }), []));
  const updateEducation = useCallback((id, values) => setResume((p) => ({ ...p, education: updateEntry(p.education, id, values) }), []));

  const addExperience = useCallback(() => setResume((p) => ({ ...p, experience: addEntry(p.experience, initialEntry) }), []));
  const removeExperience = useCallback((id) => setResume((p) => ({ ...p, experience: removeEntry(p.experience, id) }), []));
  const updateExperience = useCallback((id, values) => setResume((p) => ({ ...p, experience: updateEntry(p.experience, id, values) }), []));

  const addProject = useCallback(() => setResume((p) => ({ ...p, projects: addEntry(p.projects, initialEntry) }), []));
  const removeProject = useCallback((id) => setResume((p) => ({ ...p, projects: removeEntry(p.projects, id) }), []));
  const updateProject = useCallback((id, values) => setResume((p) => ({ ...p, projects: updateEntry(p.projects, id, values) }), []));

  const addSkill = useCallback(
    (values = {}) => setResume((p) => ({ ...p, skills: addEntry(p.skills, { ...initialSkill, ...values }) })),
    []
  );
  const removeSkill = useCallback((id) => setResume((p) => ({ ...p, skills: removeEntry(p.skills, id) }), []));
  const updateSkill = useCallback((id, values) => setResume((p) => ({ ...p, skills: updateEntry(p.skills, id, values) }), []));

  const selectSkill = useCallback((name) => {
    const clean = String(name || "").trim();
    if (!clean) return;
    setResume((p) => {
      const alreadyAdded = (p.skills || []).some(
        (item) => String(item.name || "").trim().toLowerCase() === clean.toLowerCase()
      );
      if (alreadyAdded) return p;
      return { ...p, skills: addEntry(p.skills, { ...initialSkill, name: clean }) };
    });
  }, []);

  const addCertification = useCallback(() => setResume((p) => ({ ...p, certifications: addEntry(p.certifications, initialEntry) }), []));
  const removeCertification = useCallback((id) => setResume((p) => ({ ...p, certifications: removeEntry(p.certifications, id) }), []));
  const updateCertification = useCallback((id, values) => setResume((p) => ({ ...p, certifications: updateEntry(p.certifications, id, values) }), []));

  const addLanguage = useCallback(() => setResume((p) => ({ ...p, languages: addEntry(p.languages, initialEntry) }), []));
  const removeLanguage = useCallback((id) => setResume((p) => ({ ...p, languages: removeEntry(p.languages, id) }), []));
  const updateLanguage = useCallback((id, values) => setResume((p) => ({ ...p, languages: updateEntry(p.languages, id, values) }), []));

  const addAchievement = useCallback(() => setResume((p) => ({ ...p, achievements: addEntry(p.achievements, initialEntry) }), []));
  const removeAchievement = useCallback((id) => setResume((p) => ({ ...p, achievements: removeEntry(p.achievements, id) }), []));
  const updateAchievement = useCallback((id, values) => setResume((p) => ({ ...p, achievements: updateEntry(p.achievements, id, values) }), []));

  const runAtsCheck = () => {
    const freshAnalysis = analyzeResume(resume);
    setAtsReport({
      checks: freshAnalysis.checks,
      suggestions: buildSuggestions(resume, freshAnalysis),
    });
    setShowSuggestions(true);
    setScrollTick((tick) => tick + 1);
  };

  const applySuggestion = (suggestion) => {
    setResume((prev) => suggestion.apply(prev));
    setAtsReport((prev) =>
      prev ? { ...prev, suggestions: prev.suggestions.filter((item) => item.id !== suggestion.id) } : prev
    );
    setError("");
  };

  const handleDownload = async (event) => {
    event.preventDefault();
    setError("");

    if (!resume.fullName || !resume.email) {
      setError("Full name and email are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resume.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;
      const accentColor = theme.rgb;
      let y = 18;

      const addPageIfNeeded = (height = 10) => {
        if (y + height > pageHeight - 15) {
          pdf.addPage();
          y = 18;
        }
      };

      const setText = (text, { size = 10, bold = false, color = [45, 55, 72], align = "left" } = {}) => {
        pdf.setFont("helvetica", bold ? "bold" : "normal");
        pdf.setFontSize(size);
        pdf.setTextColor(...color);
        const lines = pdf.splitTextToSize(String(text), contentWidth);
        addPageIfNeeded(lines.length * (size * 0.45) + 3);
        pdf.text(lines, margin, y, { align });
        y += lines.length * (size * 0.45) + 3;
      };

      const setSection = (title) => {
        addPageIfNeeded(16);
        y += 4;
        pdf.setFillColor(...accentColor);
        pdf.rect(margin, y - 2, 3, 10, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(12);
        pdf.setTextColor(...accentColor);
        pdf.text(title.toUpperCase(), margin + 6, y + 3);
        y += 12;
      };

      // Header — plain text only, no images or graphics.
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(theme.nameSize);
      pdf.setTextColor(...accentColor);
      const nameLines = pdf.splitTextToSize(stripMarkdown(resume.fullName), contentWidth);
      pdf.text(nameLines, margin, y);
      y += nameLines.length * 9 + 2;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(theme.titleSize);
      pdf.setTextColor(...theme.rgbAlt);
      pdf.text(stripMarkdown(resume.professionalTitle || "Professional"), margin, y);
      y += 7;

      const contactLine = [resume.email, resume.phone, resume.location].map(stripMarkdown).filter(Boolean).join(" | ");
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(100, 100, 100);
      pdf.text(contactLine, margin, y);
      y += 5;

      const links = [resume.linkedin, resume.github, resume.portfolio].map(stripMarkdown).filter(Boolean).join(" | ");
      if (links) {
        pdf.text(links, margin, y);
        y += 5;
      }

      pdf.setDrawColor(203, 213, 225);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 8;

      // Professional Summary
      const summary = stripMarkdown(resume.summary);
      if (summary) {
        setSection("Professional Summary");
        setText(summary);
      }

      // Experience
      if (resume.experience.some((item) => item.title || item.organization || item.description)) {
        setSection("Experience");
        resume.experience.forEach((exp) => {
          if (!exp.title && !exp.organization && !exp.description) return;
          addPageIfNeeded(20);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(11);
          pdf.setTextColor(30, 41, 59);
          pdf.text(stripMarkdown(exp.title), margin, y);
          y += 5;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(100, 100, 100);
          pdf.text(
            [exp.organization, exp.location, exp.duration].map(stripMarkdown).filter(Boolean).join(" | "),
            margin,
            y
          );
          y += 5;

          const description = stripMarkdown(exp.description);
          if (description) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9.5);
            pdf.setTextColor(60, 60, 70);
            const descLines = pdf.splitTextToSize(`• ${description}`, contentWidth - 10);
            pdf.text(descLines, margin + 6, y);
            y += descLines.length * 4.5 + 4;
          }
          y += 2;
        });
      }

      // Education
      if (resume.education.some((item) => item.degree || item.institution)) {
        setSection("Education");
        resume.education.forEach((edu) => {
          if (!edu.degree && !edu.institution) return;
          addPageIfNeeded(15);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10.5);
          pdf.setTextColor(30, 41, 59);
          pdf.text(stripMarkdown(edu.degree), margin, y);
          y += 4;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(100, 100, 100);
          pdf.text(
            `${stripMarkdown(edu.institution)} | ${stripMarkdown(edu.year)} | CGPA: ${stripMarkdown(edu.cgpa || "N/A")}`,
            margin,
            y
          );
          y += 7;
        });
      }

      // Skills
      if (resume.skills.length > 0) {
        setSection("Technical Skills");
        const skillsLine = resume.skills.map((item) => stripMarkdown(item.name)).filter(Boolean).join(", ");
        if (skillsLine) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9.5);
          pdf.setTextColor(60, 60, 70);
          const skillLines = pdf.splitTextToSize(skillsLine, contentWidth);
          pdf.text(skillLines, margin, y);
          y += skillLines.length * 4.5 + 5;
        }
      }

      // Projects
      if (resume.projects.some((item) => item.title || item.description)) {
        setSection("Projects");
        resume.projects.forEach((proj) => {
          if (!proj.title && !proj.description) return;
          addPageIfNeeded(15);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10.5);
          pdf.setTextColor(30, 41, 59);
          pdf.text(stripMarkdown(proj.title), margin, y);
          y += 4;
          const description = stripMarkdown(proj.description);
          if (description) {
            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);
            pdf.setTextColor(60, 60, 70);
            const descLines = pdf.splitTextToSize(`• ${description}`, contentWidth - 10);
            pdf.text(descLines, margin + 6, y);
            y += descLines.length * 4.5 + 5;
          }
        });
      }

      // Certifications
      if (resume.certifications.some((item) => item.title || item.description)) {
        setSection("Certifications");
        resume.certifications.forEach((cert) => {
          if (!cert.title && !cert.description) return;
          addPageIfNeeded(10);
          const detail = [stripMarkdown(cert.title), stripMarkdown(cert.organization), stripMarkdown(cert.description)]
            .filter(Boolean)
            .join(" - ");
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(60, 60, 70);
          const certLines = pdf.splitTextToSize(`• ${detail}`, contentWidth - 6);
          pdf.text(certLines, margin, y);
          y += certLines.length * 4.5 + 5;
        });
      }

      // Languages
      if (resume.languages.some((item) => item.title)) {
        setSection("Languages");
        const langs = resume.languages.map((item) => stripMarkdown(item.title)).filter(Boolean).join(", ");
        if (langs) {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(60, 60, 70);
          pdf.text(langs, margin, y);
          y += 6;
        }
      }

      // Achievements
      if (resume.achievements.some((item) => item.title || item.description)) {
        setSection("Achievements");
        resume.achievements.forEach((ach) => {
          if (!ach.title && !ach.description) return;
          addPageIfNeeded(10);
          const detail = [stripMarkdown(ach.title), stripMarkdown(ach.description)].filter(Boolean).join(" - ");
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(60, 60, 70);
          const achLines = pdf.splitTextToSize(`• ${detail}`, contentWidth - 6);
          pdf.text(achLines, margin, y);
          y += achLines.length * 4.5 + 5;
        });
      }

      // Footer
      y += 10;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(150, 150, 160);
      pdf.text(
        "Generated by CareerOrbit Resume Builder - ATS Optimized",
        margin,
        y,
        { align: "center" }
      );

      const safeName = resume.fullName.trim().replace(/[^a-z0-9]/gi, "_").replace(/^_+|_+$/g, "") || "Resume";
      pdf.save(`${safeName}_ATS_Resume.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("PDF could not be generated. Please try again.");
    }
  };

  const fieldRow = (label, name, type = "text", required = true, placeholder = "") => (
    <div className="resume-field" key={name}>
      <label style={{ display: "block", marginBottom: "6px", fontSize: "13px", fontWeight: "700", color: "#e2e8f0" }}>
        {label}{required && <span className="required-mark"> *</span>}
      </label>
      {type === "rich" ? (
        <RichTextField
          value={resume[name] || ""}
          onChange={(value) => updateField(name, value)}
          placeholder={placeholder || RICH_PLACEHOLDER}
          rows={3}
          className="resume-input"
        />
      ) : type === "textarea" ? (
        <textarea
          name={name}
          value={resume[name] || ""}
          onChange={(event) => updateField(name, event.target.value)}
          rows={3}
          placeholder={placeholder || `Enter ${label.toLowerCase()}`}
          className="resume-input"
        />
      ) : (
        <input
          name={name}
          type={type}
          value={resume[name] || ""}
          onChange={(event) => updateField(name, event.target.value)}
          placeholder={placeholder || `Enter ${label.toLowerCase()}`}
          className="resume-input"
        />
      )}
    </div>
  );

  const formSection = (title, icon, children) => (
    <div className="resume-section">
      <h3><span className="form-section-icon" aria-hidden="true">{icon}</span> {title}</h3>
      {children}
    </div>
  );

  const entryCard = (entry, index, type) => {
    const handlers = {
      education: { add: addEducation, remove: removeEducation, update: updateEducation, initial: initialEducation },
      experience: { add: addExperience, remove: removeExperience, update: updateExperience, initial: initialEntry },
      projects: { add: addProject, remove: removeProject, update: updateProject, initial: initialEntry },
      skills: { add: addSkill, remove: removeSkill, update: updateSkill, initial: initialSkill },
      certifications: { add: addCertification, remove: removeCertification, update: updateCertification, initial: initialEntry },
      languages: { add: addLanguage, remove: removeLanguage, update: updateLanguage, initial: initialEntry },
      achievements: { add: addAchievement, remove: removeAchievement, update: updateAchievement, initial: initialEntry },
    };

    const h = handlers[type];
    const richTypes = ["experience", "projects", "certifications", "achievements"];
    const fields = type === "skills"
      ? [
          {
            label: "Skill Name",
            name: "name",
            placeholder: "Choose from options or type custom",
            list: "careerorbit-skill-options",
          },
          { label: "Level", name: "level", type: "select", options: ["Beginner", "Intermediate", "Advanced", "Expert"] },
        ]
      : [
          { label: "Title", name: "title", placeholder: "e.g. Software Engineer" },
          { label: "Organization", name: "organization", placeholder: "e.g. Company Name" },
          { label: "Duration / Year", name: "duration", placeholder: "e.g. 2022-2024" },
          { label: "Location", name: "location", placeholder: "City, State" },
          {
            label: "Description",
            name: "description",
            type: richTypes.includes(type) ? "rich" : "textarea",
            rows: 3,
            placeholder: RICH_PLACEHOLDER,
          },
        ];

    return (
      <div key={entry.id} className="resume-entry-card">
        <button
          type="button"
          onClick={() => h.remove(entry.id)}
          className="remove-entry-btn"
          title="Remove"
        >
          ×
        </button>
        <button
          type="button"
          onClick={() => h.add()}
          className="add-entry-btn"
          title="Add another"
        >
          +
        </button>
        {fields.map((f) => (
          <div key={f.name} className="entry-field">
            <label style={{ display: "block", marginBottom: "4px", fontSize: "12px", color: "#94a3b8" }}>{f.label}</label>
            {f.type === "select" ? (
              <select
                value={entry[f.name] || ""}
                onChange={(event) => h.update(entry.id, { [f.name]: event.target.value })}
                className="entry-input"
              >
                <option value="">Select</option>
                {f.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : f.type === "rich" ? (
              <RichTextField
                value={entry[f.name] || ""}
                onChange={(value) => h.update(entry.id, { [f.name]: value })}
                placeholder={f.placeholder}
                rows={f.rows || 3}
                className="entry-input"
              />
            ) : f.type === "textarea" ? (
              <textarea
                value={entry[f.name] || ""}
                onChange={(event) => h.update(entry.id, { [f.name]: event.target.value })}
                rows={f.rows || 2}
                placeholder={f.placeholder}
                className="entry-input"
              />
            ) : (
              <input
                value={entry[f.name] || ""}
                onChange={(event) => h.update(entry.id, { [f.name]: event.target.value })}
                placeholder={f.placeholder}
                list={f.list}
                className="entry-input"
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  const previewLinks = [resume.linkedin, resume.github, resume.portfolio].filter(Boolean);
  const scoreColor = analysis.score >= 80 ? "#10b981" : analysis.score >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <section className="section resume-builder-page">
      <div className="section-heading">
        <p className="eyebrow">CAREER TOOLKIT</p>
        <h2>ATS Resume Builder</h2>
        <p>
          Create an ATS-friendly, professional resume that gets past
          applicant tracking systems and lands interviews.
        </p>
      </div>

      <div className="resume-builder-layout">
        <aside className="resume-builder-form">
          <div className="form-header">
            <h3>Resume Details</h3>
            <select
              value={resume.template}
              onChange={(event) => updateField("template", event.target.value)}
              className="template-select"
              title="Choose a resume template"
            >
              {TEMPLATES.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name} - {template.description}
                </option>
              ))}
            </select>
          </div>

          {fieldRow("Full Name", "fullName", "text", true, "e.g. Rahul Sharma")}
          {fieldRow("Professional Title", "professionalTitle", "text", false, "e.g. Software Developer")}
          {fieldRow("Email", "email", "email", true, "e.g. rahul@example.com")}
          {fieldRow("Phone", "phone", "tel", false, "e.g. +91 98765 43210")}
          {fieldRow("Location", "location", "text", false, "e.g. Bengaluru, Karnataka")}
          {fieldRow("LinkedIn URL", "linkedin", "url", false, "e.g. linkedin.com/in/rahul")}
          {fieldRow("GitHub URL", "github", "url", false, "e.g. github.com/rahul")}
          {fieldRow("Portfolio URL", "portfolio", "url", false, "e.g. rahul.dev")}

          {formSection("Professional Summary", SECTION_ICONS.summary,
            fieldRow("Summary", "summary", "rich", false, RICH_PLACEHOLDER)
          )}

          {formSection("ATS Target Keywords", "🎯",
            fieldRow("Target Job Keywords (comma separated)", "atsKeywords", "text", false, "e.g. React, Node.js, SQL, Agile")
          )}

          {formSection("Work Experience", SECTION_ICONS.experience,
            <>
              {resume.experience.map((entry) => entryCard(entry, 0, "experience"))}
              <button type="button" onClick={addExperience} className="add-section-btn">+ Add Experience</button>
            </>
          )}

          {formSection("Education", SECTION_ICONS.education,
            <>
              {resume.education.map((entry) => entryCard(entry, 0, "education"))}
              <button type="button" onClick={addEducation} className="add-section-btn">+ Add Education</button>
            </>
          )}

          {formSection("Technical Skills", SECTION_ICONS.skills,
            <>
              <SkillPicker
                selectedNames={resume.skills.map((item) => item.name)}
                onSelect={selectSkill}
              />
              {resume.skills.map((entry) => entryCard(entry, 0, "skills"))}
              <button type="button" onClick={() => addSkill()} className="add-section-btn">+ Add custom skill</button>
            </>
          )}

          {formSection("Projects", SECTION_ICONS.projects,
            <>
              {resume.projects.map((entry) => entryCard(entry, 0, "projects"))}
              <button type="button" onClick={addProject} className="add-section-btn">+ Add Project</button>
            </>
          )}

          {formSection("Certifications", SECTION_ICONS.certifications,
            <>
              {resume.certifications.map((entry) => entryCard(entry, 0, "certifications"))}
              <button type="button" onClick={addCertification} className="add-section-btn">+ Add Certification</button>
            </>
          )}

          {formSection("Languages", SECTION_ICONS.languages,
            <>
              {resume.languages.map((entry) => entryCard(entry, 0, "languages"))}
              <button type="button" onClick={addLanguage} className="add-section-btn">+ Add Language</button>
            </>
          )}

          {formSection("Achievements", SECTION_ICONS.achievements,
            <>
              {resume.achievements.map((entry) => entryCard(entry, 0, "achievements"))}
              <button type="button" onClick={addAchievement} className="add-section-btn">+ Add Achievement</button>
            </>
          )}

          {error && <div className="resume-error">{error}</div>}

          <button type="button" onClick={handleDownload} className="download-resume-btn">
            📄 Download ATS Resume PDF
          </button>
        </aside>

        <aside className="resume-builder-preview">
          <div className="preview-header">
            <h3>Live Preview</h3>
            <span className="ats-score-badge">ATS Score: {analysis.score}%</span>
          </div>

          <article className={`resume-paper resume-template-${resume.template}`}>
            <header
              className="resume-paper-header"
              style={{ borderBottomColor: theme.accent }}
            >
              <h1 style={{ color: theme.accent }}>{resume.fullName || "Your Full Name"}</h1>
              <h2 style={{ color: theme.accentAlt }}>{resume.professionalTitle || "Professional Title"}</h2>
              <div className="resume-paper-contact">
                {resume.email && <span className="resume-paper-contact-item">✉️ {resume.email}</span>}
                {resume.phone && <span className="resume-paper-contact-item">☎️ {resume.phone}</span>}
                {resume.location && <span className="resume-paper-contact-item">📍 {resume.location}</span>}
              </div>
              {previewLinks.length > 0 && (
                <div className="resume-paper-links">
                  {previewLinks.map((link, index) => (
                    <span className="resume-paper-link" key={`${link}-${index}`}>🔗 {link}</span>
                  ))}
                </div>
              )}
            </header>

            {resume.summary && (
              <PreviewSection title="Professional Summary" icon={SECTION_ICONS.summary} theme={theme}>
                <p className="resume-rich-text">{renderRich(resume.summary)}</p>
              </PreviewSection>
            )}

            <PreviewSection title="Experience" icon={SECTION_ICONS.experience} theme={theme}>
              {resume.experience.map((exp) => (
                <div key={exp.id} className="preview-entry">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <strong>{exp.title || "Job Title"}</strong>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>{exp.duration || ""}</span>
                  </div>
                  <p style={{ margin: "2px 0", fontSize: "12px", color: "#64748b" }}>
                    {exp.organization || "Company"} {exp.location ? `· ${exp.location}` : ""}
                  </p>
                  {exp.description && <p className="resume-rich-text">{renderRich(exp.description)}</p>}
                </div>
              ))}
              {!resume.experience.some((item) => item.title || item.description) && (
                <p style={{ color: "#94a3b8", fontSize: "12px", fontStyle: "italic" }}>Add your work experience above.</p>
              )}
            </PreviewSection>

            <PreviewSection title="Education" icon={SECTION_ICONS.education} theme={theme}>
              {resume.education.map((edu) => (
                <div key={edu.id} className="preview-entry">
                  <strong>{edu.degree || "Degree"}</strong>
                  <p style={{ margin: "2px 0", fontSize: "12px", color: "#64748b" }}>
                    {edu.institution || "Institution"} | {edu.year || ""} | CGPA: {edu.cgpa || "N/A"}
                  </p>
                  {edu.description && <p className="resume-rich-text">{renderRich(edu.description)}</p>}
                </div>
              ))}
              {!resume.education.some((item) => item.degree || item.institution) && (
                <p style={{ color: "#94a3b8", fontSize: "12px", fontStyle: "italic" }}>Add your education details above.</p>
              )}
            </PreviewSection>

            <PreviewSection title="Skills" icon={SECTION_ICONS.skills} theme={theme}>
              <p style={{ fontSize: "12px", color: "#334155" }}>
                {resume.skills.map((item) => item.name).filter(Boolean).join(", ") || "Add your skills above."}
              </p>
            </PreviewSection>

            <PreviewSection title="Projects" icon={SECTION_ICONS.projects} theme={theme}>
              {resume.projects.map((proj) => (
                <div key={proj.id} className="preview-entry">
                  <strong>{proj.title || "Project"}</strong>
                  {proj.description && <p className="resume-rich-text">{renderRich(proj.description)}</p>}
                </div>
              ))}
              {!resume.projects.some((item) => item.title || item.description) && (
                <p style={{ color: "#94a3b8", fontSize: "12px", fontStyle: "italic" }}>Add your projects above.</p>
              )}
            </PreviewSection>

            <PreviewSection title="Certifications" icon={SECTION_ICONS.certifications} theme={theme}>
              {resume.certifications.map((cert) => (
                <div key={cert.id} className="preview-entry">
                  <strong>{cert.title}</strong> {cert.organization && `- ${cert.organization}`}
                  {cert.description && <p className="resume-rich-text">{renderRich(cert.description)}</p>}
                </div>
              ))}
              {!resume.certifications.some((item) => item.title || item.description) && (
                <p style={{ color: "#94a3b8", fontSize: "12px", fontStyle: "italic" }}>Add your certifications above.</p>
              )}
            </PreviewSection>

            <PreviewSection title="Languages" icon={SECTION_ICONS.languages} theme={theme}>
              <p style={{ fontSize: "12px", color: "#334155" }}>
                {resume.languages.map((item) => item.title).filter(Boolean).join(", ") || "Add languages above."}
              </p>
            </PreviewSection>

            <PreviewSection title="Achievements" icon={SECTION_ICONS.achievements} theme={theme}>
              {resume.achievements.map((ach) => (
                <div key={ach.id} className="preview-entry">
                  <strong>{ach.title}</strong>
                  {ach.description && <p className="resume-rich-text">{renderRich(ach.description)}</p>}
                </div>
              ))}
              {!resume.achievements.some((item) => item.title || item.description) && (
                <p style={{ color: "#94a3b8", fontSize: "12px", fontStyle: "italic" }}>Add your achievements above.</p>
              )}
            </PreviewSection>
          </article>

          <div className="ats-insights">
            <h4>📊 ATS Optimization Insights</h4>
            <div className="ats-score-container">
              <div className="ats-score-circle">
                <span className="ats-score-value">{analysis.score}%</span>
              </div>
              <div className="ats-score-report">
                <div className="ats-progress-track">
                  <div
                    className="ats-progress-fill"
                    style={{ width: `${analysis.score}%`, backgroundColor: scoreColor }}
                  />
                </div>
                <div className="ats-category-list">
                  {analysis.checks.map((check) => (
                    <div className="ats-category-row" key={check.id} title={check.detail}>
                      <span className="ats-category-label">{check.label}</span>
                      <span className="ats-category-bar">
                        <span
                          className="ats-category-bar-fill"
                          style={{ width: `${Math.round((check.score / check.max) * 100)}%`, backgroundColor: scoreColor }}
                        />
                      </span>
                      <span className="ats-category-score">{Math.round(check.score)}/{check.max}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button type="button" className="ats-check-btn" onClick={runAtsCheck}>
              Check ATS &amp; Rewrite Suggestions
            </button>

            {showSuggestions && (
              <div className="ats-suggestion-panel" ref={atsPanelRef}>
                <div className="ats-suggestion-header">
                  <h4>✍️ Rewrite Suggestions ({suggestions.length})</h4>
                  <button
                    type="button"
                    className="ats-panel-close"
                    title="Close suggestions"
                    onClick={() => setShowSuggestions(false)}
                  >
                    ✕
                  </button>
                </div>
                {suggestions.length === 0 ? (
                  <p className="ats-no-suggestions">✅ No rewrite issues found. Your resume looks well optimized!</p>
                ) : (
                  <ul className="ats-suggestion-list">
                    {suggestions.map((suggestion) => (
                      <li className="ats-suggestion-card" key={suggestion.id}>
                        <p className="ats-suggestion-issue">{suggestion.issue}</p>
                        <p className="ats-suggestion-current">
                          Instead of: <code>{suggestion.current}</code>
                        </p>
                        <p className="ats-suggestion-replacement">
                          Use this → <strong>{suggestion.replacement}</strong>
                        </p>
                        <p className="ats-suggestion-reason">{suggestion.reason}</p>
                        <button
                          type="button"
                          className="ats-suggestion-apply"
                          onClick={() => applySuggestion(suggestion)}
                        >
                          Apply
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="ats-action-verbs">
              <h4>💡 Recommended Action Verbs</h4>
              <p style={{ fontSize: "11px", color: "#94a3b8", margin: "0 0 8px" }}>{ACTION_VERBS.join(", ")}</p>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
