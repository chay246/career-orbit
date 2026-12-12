import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  interviewQuestions,
  questionCategories,
  quizQuestions,
} from "../../data/interviewQuestionsData";
import { getInterviewProgressKey } from "../../utils/interviewProgress";

const levels = ["All", "Beginner", "Intermediate", "Advanced"];
const emptyProgress = {
  viewedQuestions: [],
  savedQuestions: [],
  attempts: [],
};

function getStoredProgress(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return {
      viewedQuestions: saved?.viewedQuestions || [],
      savedQuestions: saved?.savedQuestions || [],
      attempts: saved?.attempts || [],
    };
  } catch {
    return emptyProgress;
  }
}

export default function InterviewPrep() {
  const [progressKey] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("hirehub_user") || "null");
      return getInterviewProgressKey(user);
    } catch {
      return getInterviewProgressKey(null);
    }
  });
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [opened, setOpened] = useState([]);
  const [tab, setTab] = useState("questions");

  const [quizCategory, setQuizCategory] = useState("all");
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [progress, setProgress] = useState(() => getStoredProgress(progressKey));

  useEffect(() => {
    localStorage.setItem(progressKey, JSON.stringify(progress));
  }, [progress, progressKey]);

  const activeCategory = questionCategories.find(
    (item) => item.id === category
  );

  const categoryCounts = useMemo(() => {
    return questionCategories.reduce((counts, item) => {
      counts[item.id] =
        item.id === "all"
          ? interviewQuestions.length
          : interviewQuestions.filter((q) => q.category === item.id).length;
      return counts;
    }, {});
  }, []);

  const filteredQuestions = useMemo(() => {
    return interviewQuestions.filter((item) => {
      const matchesCategory = category === "all" || item.category === category;
      const matchesLevel = level === "All" || item.level === level;
      const matchesSaved =
        !savedOnly || progress.savedQuestions.includes(item.id);
      const text =
        `${item.question} ${item.answer} ${item.category} ` +
        `${(item.points || []).join(" ")} ${item.tip || ""}`.toLowerCase();

      return (
        matchesCategory &&
        matchesLevel &&
        matchesSaved &&
        text.includes(search.toLowerCase().trim())
      );
    });
  }, [category, level, savedOnly, search, progress.savedQuestions]);

  const quizList = useMemo(() => {
    return quizCategory === "all"
      ? quizQuestions
      : quizQuestions.filter((item) => item.category === quizCategory);
  }, [quizCategory]);

  const quizTopic = questionCategories.find(
    (item) => item.id === quizCategory
  );

  const score = quizList.reduce(
    (total, item, index) =>
      total + (selected[index] === item.answer ? 1 : 0),
    0
  );

  function toggleAnswer(id) {
    const isOpening = !opened.includes(id);

    setOpened((previous) =>
      isOpening
        ? [...previous, id]
        : previous.filter((item) => item !== id)
    );

    if (isOpening) {
      setProgress((previous) => ({
        ...previous,
        viewedQuestions: previous.viewedQuestions.includes(id)
          ? previous.viewedQuestions
          : [...previous.viewedQuestions, id],
      }));
    }
  }

  function toggleSaved(id) {
    setProgress((previous) => ({
      ...previous,
      savedQuestions: previous.savedQuestions.includes(id)
        ? previous.savedQuestions.filter((item) => item !== id)
        : [...previous.savedQuestions, id],
    }));
  }

  function startQuiz(nextCategory = quizCategory) {
    setQuizCategory(nextCategory);
    setQuizIndex(0);
    setSelected({});
    setSubmitted(false);
    setTab("quiz");
  }

  function submitQuiz() {
    setSubmitted(true);
    setProgress((previous) => ({
      ...previous,
      attempts: [
        ...previous.attempts,
        {
          category: quizCategory,
          score,
          total: quizList.length,
          date: new Date().toISOString(),
        },
      ].slice(-20),
    }));
  }

  const scoreMessage =
    score === quizList.length
      ? "Excellent! You nailed every question."
      : score >= quizList.length / 2
      ? "Good effort. Review the explanations below and try again."
      : "Keep going. Revise the topic, then give it another shot.";

  return (
    <div className="prep-page">
      <section className="prep-hero">
        <div className="prep-hero-content">
          <span className="prep-eyebrow">CAREERORBIT ACADEMY</span>

          <h1>
            Prepare smarter.
            <br />
            <span>Interview with confidence.</span>
          </h1>

          <p>
            Practice interview questions round by round — introduction,
            JavaScript, React, HR, technical, DSA and more — then test
            yourself with quick topic-wise MCQs.
          </p>

          <div className="prep-hero-actions">
            <button onClick={() => setTab("questions")}>
              Explore Questions
            </button>
            <button
              className="prep-secondary-btn"
              onClick={() => startQuiz()}
            >
              Start MCQ Practice
            </button>
          </div>
        </div>

        <div className="prep-stats">
          <div>
            <strong>{interviewQuestions.length}</strong>
            <span>Interview Questions</span>
          </div>
          <div>
            <strong>{questionCategories.length - 1}</strong>
            <span>Categories</span>
          </div>
          <div>
            <strong>{quizQuestions.length}</strong>
            <span>Practice MCQs</span>
          </div>
        </div>
      </section>

      <div className="prep-tabs">
        <button
          className={tab === "questions" ? "active" : ""}
          onClick={() => setTab("questions")}
        >
          Question Bank ({interviewQuestions.length})
        </button>

        <button
          className={tab === "quiz" ? "active" : ""}
          onClick={() => startQuiz()}
        >
          MCQ Practice ({quizQuestions.length})
        </button>
      </div>

      {tab === "questions" && (
        <section className="prep-content">
          <div className="prep-section-heading">
            <div>
              <h2>
                {category === "all"
                  ? "All Interview Questions"
                  : `${activeCategory.label} Questions`}
              </h2>
              <p>{activeCategory.description}</p>
            </div>
            <span>{filteredQuestions.length} questions found</span>
          </div>

          <input
            className="prep-search"
            type="search"
            placeholder="Search questions, topics or answers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="prep-filters" role="group" aria-label="Question categories">
            {questionCategories.map((item) => (
              <button
                key={item.id}
                className={category === item.id ? "active" : ""}
                onClick={() => {
                  setCategory(item.id);
                  setOpened([]);
                }}
              >
                <span>{item.icon}</span>
                {item.label}
                <small>{categoryCounts[item.id]}</small>
              </button>
            ))}
          </div>

          <div className="prep-level-filter">
            <label htmlFor="question-level">Level</label>
            <select
              id="question-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              {levels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={`prep-saved-toggle ${savedOnly ? "active" : ""}`}
              onClick={() => setSavedOnly((previous) => !previous)}
            >
              ⭐ Saved ({progress.savedQuestions.length})
            </button>

            {(level !== "All" || savedOnly || search) && (
              <button
                type="button"
                className="prep-clear-btn"
                onClick={() => {
                  setLevel("All");
                  setSavedOnly(false);
                  setSearch("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="prep-question-list" style={{ marginTop: "20px" }}>
            {filteredQuestions.map((item, index) => {
              const isOpen = opened.includes(item.id);
              const isSaved = progress.savedQuestions.includes(item.id);
              const itemCategory = questionCategories.find(
                (c) => c.id === item.category
              );

              return (
                <article className="prep-question" key={item.id}>
                  <div className="prep-question-top">
                    <span>
                      {itemCategory.icon} {itemCategory.label}
                    </span>
                    <span className={`prep-level-tag level-${item.level.toLowerCase()}`}>
                      {item.level}
                    </span>
                    {progress.viewedQuestions.includes(item.id) && (
                      <span className="prep-seen-tag">✓ Seen</span>
                    )}
                  </div>

                  <button
                    className="prep-question-title"
                    onClick={() => toggleAnswer(item.id)}
                    aria-expanded={isOpen}
                  >
                    <span>
                      {index + 1}. {item.question}
                    </span>
                    <span>{isOpen ? "−" : "+"}</span>
                  </button>

                  <div className="prep-question-actions">
                    <button
                      type="button"
                      className={`prep-save-btn ${isSaved ? "saved" : ""}`}
                      onClick={() => toggleSaved(item.id)}
                    >
                      {isSaved ? "★ Saved for revision" : "☆ Save for revision"}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="prep-answer">
                      <p>{item.answer}</p>

                      {item.points && (
                        <ul>
                          {item.points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      )}

                      {item.code && (
                        <pre className="prep-code">
                          <code>{item.code}</code>
                        </pre>
                      )}

                      {item.complexity && (
                        <div className="prep-complexity">
                          ⏱️ {item.complexity}
                        </div>
                      )}

                      {item.tip && <p className="prep-tip">💡 {item.tip}</p>}
                    </div>
                  )}
                </article>
              );
            })}

            {filteredQuestions.length === 0 && (
              <div className="prep-empty">
                No questions match these filters. Try another category, level or
                search term.
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "quiz" && (
        <section className="prep-content">
          <div className="prep-section-heading">
            <div>
              <h2>Check Your Knowledge</h2>
              <p>Pick a round or topic and test your concepts in a few minutes.</p>
            </div>
            <div className="prep-level-filter" style={{ margin: 0 }}>
              <label htmlFor="quiz-category">Topic</label>
              <select
                id="quiz-category"
                value={quizCategory}
                onChange={(e) => startQuiz(e.target.value)}
              >
                {questionCategories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="prep-mock-cta">
            <div>
              <span className="prep-mock-cta-label">REAL INTERVIEW PRACTICE</span>
              <h3>Take it to the next level with AI Mock Interview</h3>
              <p>
                MCQs se concepts check kar liye? Ab AI ke saath real interview practice karo —
                voice answers, question-wise marking aur instant feedback.
              </p>
            </div>
            <Link to="/mock-interview" className="prep-mock-cta-btn">
              Start Mock Interview →
            </Link>
          </div>

          {!submitted ? (
            <div className="prep-quiz-card">
              <div className="prep-quiz-progress">
                Question {quizIndex + 1} of {quizList.length} •{" "}
                {quizTopic.icon} {quizTopic.label}
              </div>

              <h3>{quizList[quizIndex].question}</h3>

              <div className="prep-options">
                {quizList[quizIndex].options.map((option, index) => (
                  <button
                    key={option}
                    className={
                      selected[quizIndex] === index ? "selected" : ""
                    }
                    onClick={() =>
                      setSelected((previous) => ({
                        ...previous,
                        [quizIndex]: index,
                      }))
                    }
                  >
                    <span>{String.fromCharCode(65 + index)}.</span>
                    {option}
                  </button>
                ))}
              </div>

              <div className="prep-quiz-actions">
                <button
                  className="prep-quiz-back"
                  disabled={quizIndex === 0}
                  onClick={() => setQuizIndex(quizIndex - 1)}
                >
                  Previous
                </button>
                <button
                  disabled={selected[quizIndex] === undefined}
                  onClick={() => {
                    if (quizIndex < quizList.length - 1) {
                      setQuizIndex(quizIndex + 1);
                    } else {
                      submitQuiz();
                    }
                  }}
                >
                  {quizIndex < quizList.length - 1
                    ? "Next Question"
                    : "Submit Test"}
                </button>
              </div>
            </div>
          ) : (
            <div className="prep-results">
              <span className="prep-eyebrow">QUIZ COMPLETED</span>
              <strong>
                {score} / {quizList.length}
              </strong>
              <p>{scoreMessage}</p>

              <div className="prep-result-review">
                {quizList.map((item, index) => (
                  <article
                    key={item.id}
                    className={
                      selected[index] === item.answer
                        ? "correct"
                        : "incorrect"
                    }
                  >
                    <h3>
                      {index + 1}. {item.question}
                    </h3>
                    <p>
                      <strong>Your answer: </strong>
                      {selected[index] !== undefined
                        ? item.options[selected[index]]
                        : "Not attempted"}
                    </p>
                    <p>
                      <strong>Correct answer: </strong>
                      {item.options[item.answer]}
                    </p>
                    <p>{item.explanation}</p>
                  </article>
                ))}
              </div>

              <div className="prep-hero-actions">
                <button onClick={() => startQuiz(quizCategory)}>Try Again</button>
                <button
                  className="prep-secondary-btn"
                  onClick={() => setTab("questions")}
                >
                  Back to Questions
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="prep-premium">
        <div>
          <span className="prep-premium-label">ADVANCED PREP</span>
          <h2>Go deeper with guided courses</h2>
          <p>
            Video lectures, in-depth notes, code implementations and top
            company interview Q&A for React, JavaScript, Node.js, DSA and
            System Design.
          </p>
        </div>
        <Link to="/interview-prep-advanced" className="prep-premium-link">
          Explore Courses →
        </Link>
      </div>
    </div>
  );
}
