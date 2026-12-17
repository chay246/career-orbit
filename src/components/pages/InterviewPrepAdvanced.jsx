import { useEffect, useState } from "react";
import axios from "axios";
import RazorpayCheckout from "../RazorpayCheckout";
import { courseNotesData } from "../../data/courseNotesData";
import { API } from "../../config/api";
import {
  getCourseAccessTokens,
  saveCourseAccessToken,
} from "../../utils/courseAccess";

const advancedCourses = [
  {
    id: "nodejs",
    title: "Node.js Complete Guide",
    subtitle: "Backend and API Engineering",
    price: 1, // Testing mode: ₹1
    icon: "🟩",
    level: "Intermediate to Advanced",
    duration: "4 Video Lectures • 4 In-Depth Modules",
    notes: [
      "Node.js fundamentals, V8 & Event Loop",
      "Express.js and custom middleware pipeline",
      "REST APIs, validation & error handling",
      "MongoDB database integration & indexes",
      "JWT authentication and security practices",
      "Production deployment and real-world project",
    ],
    strategy:
      "Watch the video lectures first, code along with the modules, build a production API after each topic, and finish with a secure authentication system.",
  },
  {
    id: "react",
    title: "React.js Masterclass",
    subtitle: "Frontend Development Strategy",
    price: 1, // Testing mode: ₹1
    icon: "⚛️",
    level: "Beginner to Advanced",
    duration: "4 Video Lectures • 4 In-Depth Modules",
    notes: [
      "Components, props and JSX internals",
      "Virtual DOM diffing & Fiber reconciler",
      "Advanced hooks (useMemo, useCallback, useRef)",
      "Global state: Redux Toolkit & Context API",
      "Code splitting, lazy loading & performance",
      "Building a production SaaS dashboard",
    ],
    strategy:
      "Master component composition, understand why re-renders occur, and build modular stateful dashboards.",
  },
  {
    id: "javascript",
    title: "JavaScript Advanced",
    subtitle: "Master Modern JavaScript",
    price: 1, // Testing mode: ₹1
    icon: "🟨",
    level: "Intermediate",
    duration: "4 Video Lectures • 3 In-Depth Modules",
    notes: [
      "Execution contexts, call stack & hoisting",
      "Lexical scoping, closures & currying",
      "Promises, async/await, and event loop microtasks",
      "Prototypal inheritance & 'this' keyword rules",
      "DOM events, debouncing & throttling",
      "Top product company output questions",
    ],
    strategy:
      "Practise output-based questions daily, explain the reason behind each output, and write examples without looking at notes.",
  },
  {
    id: "system-design",
    title: "System Design",
    subtitle: "Architecture and Scalability",
    price: 1, // Testing mode: ₹1
    icon: "🏗️",
    level: "Advanced",
    duration: "4 Video Lectures • 3 In-Depth Modules",
    notes: [
      "Horizontal vs vertical scaling & reverse proxies",
      "Load balancing algorithms & consistent hashing",
      "Caching strategies (Redis) & eviction policies",
      "Database sharding, replication & CAP theorem",
      "Message queues & asynchronous job processing",
      "TinyURL & real-time chat architecture case studies",
    ],
    strategy:
      "Start with requirements, estimate traffic, draw the architecture, identify bottlenecks, and explain trade-offs.",
  },
  {
    id: "dsa",
    title: "DSA Interview Strategy",
    subtitle: "Problem Solving and Placement Prep",
    price: 1, // Testing mode: ₹1
    icon: "🧠",
    level: "All Levels",
    duration: "4 Video Lectures • 2 In-Depth Modules",
    notes: [
      "Time & space complexity analysis (Big-O)",
      "Two pointers & sliding window patterns",
      "Binary trees, BST & tree traversals (BFS/DFS)",
      "Dynamic programming patterns & memoization",
      "Graph algorithms (Dijkstra, topological sort)",
      "FAANG coding interview problem breakdowns",
    ],
    strategy:
      "Solve problems from brute force to optimized solutions, dry-run with examples, and revise mistakes every week.",
  },
];

export default function InterviewPrepAdvanced() {
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [paymentCourse, setPaymentCourse] = useState(null);
  const [unlockedCourses, setUnlockedCourses] = useState([]);
  const [purchasedRecords, setPurchasedRecords] = useState([]);
  const [unlockedViewTab, setUnlockedViewTab] = useState("videos"); // videos | notes | interview | strategy
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [accessDeniedMessage, setAccessDeniedMessage] = useState("");
  const [accessEmail, setAccessEmail] = useState("");
  const [accessId, setAccessId] = useState("");
  const [verifyCourseId, setVerifyCourseId] = useState("nodejs");
  const [accessLoginBusy, setAccessLoginBusy] = useState(false);

  const loadAccess = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("hirehub_token");
      const accessTokens = Object.values(getCourseAccessTokens()).filter(Boolean);
      const tokens = [...new Set([token, ...accessTokens].filter(Boolean))];
      if (tokens.length === 0) {
        setUnlockedCourses([]);
        setPurchasedRecords([]);
        return;
      }

      const accessResults = await Promise.all(
        tokens.map((accessToken) =>
          axios
            .get(`${API}/courses/my-courses`, {
              headers: { Authorization: `Bearer ${accessToken}` },
            })
            .then((response) => response.data)
            .catch(() => null)
        )
      );

      const loadedIds = accessResults.flatMap((data) =>
        Array.isArray(data?.courseIds) ? data.courseIds : []
      );
      setUnlockedCourses([...new Set(loadedIds)]);

      if (token) {
        try {
          const purchasesRes = await axios.get(`${API}/payments/my-purchases`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setPurchasedRecords(
            Array.isArray(purchasesRes.data?.entitlements)
              ? purchasesRes.data.entitlements
              : []
          );
          if (purchasesRes.data?.email && !accessEmail) {
            setAccessEmail(purchasesRes.data.email);
          }
        } catch {
          setPurchasedRecords([]);
        }
      } else {
        setPurchasedRecords([]);
      }

      if (accessResults.every((result) => result === null)) {
        setMessage("Course access could not be loaded. Please sign in again.");
      }
    } catch (error) {
      console.error("Course access could not be loaded.", error);
      setMessage("Course access could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Load purchased courses from backend + re-sync on login/logout
  useEffect(() => {
    loadAccess();
    window.addEventListener("authChange", loadAccess);
    window.addEventListener("storage", loadAccess);
    return () => {
      window.removeEventListener("authChange", loadAccess);
      window.removeEventListener("storage", loadAccess);
    };
  }, []);

  const openCourseVerified = async (course) => {
    setAccessDeniedMessage("");
    setMessage("");

    const token =
      localStorage.getItem("hirehub_token") ||
      getCourseAccessTokens()[course.id];

    if (!token) {
      setSelectedCourse(course);
      return;
    }

    try {
      const res = await axios.get(`${API}/courses/${course.id}/access`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.hasAccess) {
        setSelectedCourse(course);
        setUnlockedViewTab("videos");
        setActiveVideoIndex(0);
      } else {
        setAccessDeniedMessage(
          `Access denied for ${course.title}. Please purchase using your verified email account.`
        );
      }
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 401) {
        setAccessDeniedMessage(
          err.response?.data?.message ||
            "Access denied. This course is not unlocked for your logged-in email account."
        );
        setUnlockedCourses((prev) => prev.filter((id) => id !== course.id));
      } else {
        setMessage("Could not verify course entitlement. Please try again.");
      }
    }
  };

  const loginWithAccessId = async (event) => {
    event.preventDefault();
    setAccessLoginBusy(true);
    setMessage("");
    setAccessDeniedMessage("");

    try {
      const userJwt = localStorage.getItem("hirehub_token");
      if (userJwt) {
        const { data } = await axios.post(
          `${API}/payments/verify-access-token`,
          {
            courseId: verifyCourseId,
            accessToken: accessId.trim(),
          },
          { headers: { Authorization: `Bearer ${userJwt}` } }
        );
        const course = advancedCourses.find((item) => item.id === data.courseId);
        await loadAccess();
        if (course) {
          setSelectedCourse(course);
          setUnlockedViewTab("videos");
          setActiveVideoIndex(0);
        }
        setMessage(`Purchase access token verified for ${data.verifiedEmail}.`);
        return;
      }

      const { data } = await axios.post(`${API}/courses/access-login`, {
        email: accessEmail.trim().toLowerCase(),
        accessId: accessId.trim(),
        courseId: verifyCourseId,
      });
      const course = advancedCourses.find((item) => item.id === data.courseId);
      if (!course) {
        setMessage("This Access Token belongs to Premium Jobs. Open that page to use it.");
        return;
      }

      saveCourseAccessToken(data.courseId, data.accessToken);
      setUnlockedCourses((current) =>
        current.includes(data.courseId) ? current : [...current, data.courseId]
      );
      setSelectedCourse(course);
      setUnlockedViewTab("videos");
      setActiveVideoIndex(0);
      setMessage("Access verified. Your purchased course is ready.");
    } catch (error) {
      const errMsg =
        error.response?.data?.message ||
        "Access denied. Email or Purchase Access Token is invalid.";
      if (error.response?.status === 403 || error.response?.status === 401) {
        setAccessDeniedMessage(errMsg);
      } else {
        setMessage(errMsg);
      }
    } finally {
      setAccessLoginBusy(false);
    }
  };

  const unlockCourse = async (course) => {
    if (!course) return;
    await loadAccess();
    setMessage(
      `🎉 ${course.title} payment verified! Lifetime access is now tied to your email account.`
    );
    await openCourseVerified(course);
  };

  return (
    <section className="advanced-courses">
      <div className="courses-hero">
        <span className="courses-tag">PAID COURSE PLATFORM</span>
        <h1>Crack Tech Interviews with Confidence</h1>
        <p>
          Master full stack web development, system architecture, and algorithmic problem
          solving with high-definition video lectures, detailed notes, complete code
          implementations, and top company interview questions.
        </p>

        <div className="courses-badge-row">
          <span>⚡ ₹1 Testing Fee Active</span>
          <span>🎥 Video Lectures + Notes Included</span>
          <span>🔒 Lifetime Access Tied to Your Email</span>
        </div>
      </div>

      {message && (
        <div className="courses-message-banner">
          {message}
        </div>
      )}

      {accessDeniedMessage && (
        <div
          className="courses-message-banner"
          role="alert"
          style={{
            background: "rgba(127, 29, 29, 0.35)",
            border: "1px solid #ef4444",
            color: "#fecaca",
          }}
        >
          🚫 <strong>Access Denied:</strong> {accessDeniedMessage}
        </div>
      )}

      {purchasedRecords.length > 0 && (
        <div
          style={{
            marginBottom: "28px",
            padding: "20px 24px",
            borderRadius: "16px",
            background: "#13182e",
            border: "1px solid #2b3868",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", color: "#fff" }}>
              🎓 My Purchased Courses ({purchasedRecords.length})
            </h2>
            <span style={{ fontSize: "12px", color: "#34d399", fontWeight: 700 }}>
              ✓ Email-Verified Lifetime Access
            </span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
            {purchasedRecords.map((item) => {
              const matchedCourse = advancedCourses.find((c) => c.id === item.courseId);
              return (
                <div
                  key={item.paymentId || item.courseId}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "12px",
                    background: "#1a203d",
                    border: "1px solid #354275",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <strong style={{ color: "#fff", fontSize: "15px" }}>
                    {item.courseName || matchedCourse?.title || item.courseId}
                  </strong>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    Verified Email: {item.verifiedEmail}
                  </span>
                  <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
                    Paid: {item.currency || "INR"} {item.amountPaid} • {new Date(item.purchaseDate).toLocaleDateString("en-IN")}
                  </span>
                  <span style={{ fontSize: "11px", color: "#7dd3fc" }}>
                    Ref: {item.paymentId}
                  </span>
                  {matchedCourse && (
                    <button
                      type="button"
                      className="course-action unlocked-action"
                      style={{ marginTop: "8px" }}
                      onClick={() => openCourseVerified(matchedCourse)}
                    >
                      Open Course →
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <form className="course-access-login" onSubmit={loginWithAccessId}>
        <div>
          <h2>Verify Purchase Access Token</h2>
          <p>
            Signed-in users unlock courses automatically via email. You can also verify a Purchase Access Token (linked strictly to your logged-in email).
          </p>
        </div>
        <label>
          Course
          <select
            value={verifyCourseId}
            onChange={(event) => setVerifyCourseId(event.target.value)}
          >
            {advancedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        {!localStorage.getItem("hirehub_token") && (
          <label>
            Purchase email
            <input
              type="email"
              autoComplete="email"
              value={accessEmail}
              onChange={(event) => setAccessEmail(event.target.value)}
              required
            />
          </label>
        )}
        <label>
          Purchase Access Token
          <input
            type="text"
            autoComplete="off"
            value={accessId}
            onChange={(event) => setAccessId(event.target.value)}
            placeholder="CO-..."
            required
          />
        </label>
        <button type="submit" disabled={accessLoginBusy}>
          {accessLoginBusy ? "Verifying..." : "Verify & Open Course"}
        </button>
      </form>

      {/* Course Grid */}
      <div className="premium-course-grid">
        {advancedCourses.map((course) => {
          const unlocked = unlockedCourses.includes(course.id);

          return (
            <article
              key={course.id}
              className={`course-card ${unlocked ? "unlocked" : "locked"}`}
            >
              <div className="course-card-top">
                <span className="course-icon">{course.icon}</span>
                <span className={`status-pill ${unlocked ? "unlocked" : "locked"}`}>
                  {unlocked ? "✓ Unlocked" : "🔒 Premium (₹1)"}
                </span>
              </div>

              <h3>{course.title}</h3>
              <p className="course-subtitle">{course.subtitle}</p>

              <div className="course-meta">
                <span>📊 {course.level}</span>
                <span>⏱️ {course.duration}</span>
              </div>

              <div className="course-price-row">
                <span className="price-tag">₹{course.price}</span>
                <span className="price-info">
                  {unlocked ? "Lifetime Access Active" : "Testing Special: Only ₹1"}
                </span>
              </div>

              {unlocked ? (
                <button
                  className="course-action unlocked-action"
                  onClick={() => openCourseVerified(course)}
                >
                  🎥 Open Course (Videos & Notes) →
                </button>
              ) : (
                <div className="course-card-actions">
                  <button
                    className="course-preview-btn"
                    onClick={() => {
                      setSelectedCourse(course);
                      setMessage("");
                    }}
                  >
                    Preview
                  </button>
                  <button
                    className="course-action unlock-now-btn"
                    onClick={() => {
                      setSelectedCourse(null);
                      setPaymentCourse(course);
                      setMessage("");
                    }}
                  >
                    ⚡ Buy Course — ₹{course.price} (UPI / Card)
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* COURSE DETAILS / UNLOCKED LEARNING DASHBOARD MODAL */}
      {selectedCourse && (
        <div
          className="course-modal-backdrop"
          onClick={() => setSelectedCourse(null)}
        >
          <section
            className="course-modal course-player-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="course-modal-close"
              onClick={() => setSelectedCourse(null)}
              aria-label="Close course details"
            >
              ×
            </button>

            <span className="courses-eyebrow">
              {unlockedCourses.includes(selectedCourse.id)
                ? "YOUR UNLOCKED PREMIUM COURSE"
                : "PREMIUM COURSE PREVIEW"}
            </span>

            <h2 id="course-modal-title">{selectedCourse.title}</h2>
            <p className="course-modal-subtitle">
              {selectedCourse.subtitle} • {selectedCourse.level}
            </p>

            {unlockedCourses.includes(selectedCourse.id) ? (
              /* UNLOCKED: FULL LEARNING DASHBOARD (VIDEOS + NOTES + Q&A) */
              <div className="course-unlocked-container">
                <div className="unlocked-hero-banner">
                  <div className="unlocked-hero-left">
                    <span className="unlocked-pill-badge">✓ FULL COURSE UNLOCKED</span>
                    <h3>Complete Learning Platform: Videos, In-Depth Notes & Interview Q&A</h3>
                    <p>All video lectures, architecture diagrams, source code snippets, and top interview questions are available below.</p>
                  </div>
                  <button
                    type="button"
                    className="unlocked-print-btn"
                    onClick={() => window.print()}
                  >
                    🖨️ Print / Save Notes
                  </button>
                </div>

                {/* Unlocked Navigation Tabs */}
                <div className="unlocked-tab-switcher">
                  <button
                    type="button"
                    className={`unlocked-switch-btn ${unlockedViewTab === "videos" ? "active" : ""}`}
                    onClick={() => setUnlockedViewTab("videos")}
                  >
                    🎥 Video Lectures
                  </button>
                  <button
                    type="button"
                    className={`unlocked-switch-btn ${unlockedViewTab === "notes" ? "active" : ""}`}
                    onClick={() => setUnlockedViewTab("notes")}
                  >
                    📚 In-Depth Modules & Notes
                  </button>
                  <button
                    type="button"
                    className={`unlocked-switch-btn ${unlockedViewTab === "interview" ? "active" : ""}`}
                    onClick={() => setUnlockedViewTab("interview")}
                  >
                    🎯 Top Interview Q&A
                  </button>
                  <button
                    type="button"
                    className={`unlocked-switch-btn ${unlockedViewTab === "strategy" ? "active" : ""}`}
                    onClick={() => setUnlockedViewTab("strategy")}
                  >
                    🚀 Learning Strategy
                  </button>
                </div>

                {/* TAB 1: VIDEO LECTURES WITH INTERACTIVE PLAYER */}
                {unlockedViewTab === "videos" && (
                  <div className="unlocked-tab-content video-tab-layout">
                    {courseNotesData[selectedCourse.id]?.videos ? (
                      <div className="course-video-player-container">
                        {/* Main Video Screen */}
                        <div className="main-video-player-box">
                          {(() => {
                            const currentVid =
                              courseNotesData[selectedCourse.id].videos[activeVideoIndex] ||
                              courseNotesData[selectedCourse.id].videos[0];
                            return (
                              <>
                                <div className="video-iframe-responsive">
                                  <iframe
                                    src={`https://www.youtube-nocookie.com/embed/${currentVid.embedId}?rel=0&modestbranding=1`}
                                    title={currentVid.title}
                                    className="course-video-iframe"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                </div>
                                <div className="video-player-meta">
                                  <div className="video-title-row">
                                    <h4>{currentVid.title}</h4>
                                    <span className="video-duration-pill">⏱️ {currentVid.duration}</span>
                                  </div>
                                  <p className="video-summary-desc">{currentVid.summary}</p>
                                  <div className="video-instructor-tag">
                                    👨‍🏫 Instructor: <strong>{currentVid.instructor}</strong>
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        {/* Video Lecture Playlist */}
                        <div className="course-video-playlist-box">
                          <div className="playlist-header">
                            <h5>Course Curriculum ({courseNotesData[selectedCourse.id].videos.length} Lectures)</h5>
                            <span>✓ All Unlocked</span>
                          </div>
                          <div className="playlist-items-list">
                            {courseNotesData[selectedCourse.id].videos.map((vid, vIdx) => (
                              <div
                                key={vid.id}
                                className={`playlist-item-card ${activeVideoIndex === vIdx ? "active" : ""}`}
                                onClick={() => setActiveVideoIndex(vIdx)}
                              >
                                <span className="playlist-play-icon">
                                  {activeVideoIndex === vIdx ? "▶️" : "🎬"}
                                </span>
                                <div className="playlist-item-info">
                                  <strong>{vid.title}</strong>
                                  <span>{vid.duration}</span>
                                </div>
                                {activeVideoIndex === vIdx && (
                                  <span className="now-playing-badge">Playing</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p>No video lectures available for this course yet.</p>
                    )}
                  </div>
                )}

                {/* TAB 2: IN-DEPTH MODULES WITH CODE */}
                {unlockedViewTab === "notes" && (
                  <div className="unlocked-tab-content">
                    {courseNotesData[selectedCourse.id]?.modules ? (
                      courseNotesData[selectedCourse.id].modules.map((mod, index) => (
                        <div key={index} className="full-module-card">
                          <div className="module-card-header">
                            <span className="module-num-badge">Module {index + 1}</span>
                            <h4>{mod.title}</h4>
                          </div>
                          <p className="module-summary-tagline">{mod.summary}</p>
                          <div className="module-text-body">
                            <pre className="module-pre-text">{mod.content}</pre>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="course-modal-content">
                        <h3>📒 Course Outline</h3>
                        <ul>
                          {selectedCourse.notes.map((note) => (
                            <li key={note}>{note}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: INTERVIEW QUESTIONS & ANSWERS */}
                {unlockedViewTab === "interview" && (
                  <div className="unlocked-tab-content">
                    {courseNotesData[selectedCourse.id]?.interviewQA?.map((item, index) => (
                      <div key={index} className="qa-card-box">
                        <div className="qa-question-row">
                          <span className="qa-badge">Q{index + 1}</span>
                          <strong>{item.q}</strong>
                        </div>
                        <div className="qa-answer-row">
                          <span className="ans-label">Model Answer:</span>
                          <p>{item.a}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 4: LEARNING STRATEGY */}
                {unlockedViewTab === "strategy" && (
                  <div className="unlocked-tab-content">
                    <div className="strategy-detailed-card">
                      <h4>🎯 Recommended Interview Prep Strategy</h4>
                      <p>{selectedCourse.strategy}</p>
                      <div className="strategy-milestones">
                        <div>📅 Week 1: Master Core Fundamentals & Syntax</div>
                        <div>📅 Week 2: Build Real-World Project & Practice Middleware/State</div>
                        <div>📅 Week 3: Mock Interviews & Output-Based Questions</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* LOCKED: PREVIEW & "PLEASE PAYMENT FIRST" NOTICE */
              <>
                <div className="course-locked-notice-card">
                  <div className="locked-notice-icon">🔒</div>
                  <div>
                    <h4>Please complete payment first to unlock full access</h4>
                    <p>
                      This premium course is currently locked. To view the complete <strong>Video Lectures</strong>, detailed module notes, code implementations, and interview solutions, please complete the ₹1 test payment.
                    </p>
                  </div>
                </div>

                <div className="course-modal-content">
                  <h3>📒 Course Syllabus Preview</h3>
                  <ul>
                    {selectedCourse.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>

                  <h3>🚀 Learning Strategy</h3>
                  <p>{selectedCourse.strategy}</p>
                </div>

                <div className="course-purchase-box">
                  <div>
                    <div>
                      <span>Unlock Complete Course</span>
                      <p className="payment-methods-subtext">
                        🎥 Includes 4 Video Lectures + In-Depth Notes + Interview Q&A
                      </p>
                    </div>
                    <strong>₹{selectedCourse.price}</strong>
                  </div>

                  <div className="course-payment-choices">
                    <button
                      className="course-action"
                      onClick={() => {
                        const c = selectedCourse;
                        setSelectedCourse(null);
                        setPaymentCourse(c);
                      }}
                    >
                      ⚡ Buy Course via Razorpay (UPI / QR / Card)
                    </button>
                  </div>

                  <small>
                    Unlocks immediately after server-side Razorpay signature &amp; capture verification. Lifetime access is permanently tied to your verified email.
                  </small>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* RAZORPAY PAYMENT CHECKOUT MODAL */}
      {paymentCourse && (
        <RazorpayCheckout
          course={paymentCourse}
          onClose={() => setPaymentCourse(null)}
          onSuccess={() => {
            const c = paymentCourse;
            setPaymentCourse(null);
            unlockCourse(c);
          }}
        />
      )}
    </section>
  );
}
