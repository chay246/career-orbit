import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { API } from "../config/api";
import { interviewQuestions } from "../data/interviewQuestionsData";
import { getInterviewProgressKey } from "../utils/interviewProgress";

function readStoredJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || fallback;
  } catch {
    return fallback;
  }
}

function formatDate(value) {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [mockInterviews, setMockInterviews] = useState([]);
  const [purchasedCourses, setPurchasedCourses] = useState([]);
  const [profile, setProfile] = useState(() => readStoredJson("hirehub_profile", null));
  const [user] = useState(() => readStoredJson("hirehub_user", null));
  const [prepProgress] = useState(() => readStoredJson(getInterviewProgressKey(user), {
    viewedQuestions: [],
    savedQuestions: [],
    attempts: [],
  }));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("hirehub_token");
    if (!token) {
      setLoading(false);
      setError("Please log in to view your student dashboard.");
      return;
    }

    const config = { headers: { Authorization: `Bearer ${token}` } };

    Promise.allSettled([
      axios.get(`${API}/applications/me`, config),
      axios.get(`${API}/profile/me`, config),
      axios.get(`${API}/mock-interview/history`, config),
      axios.get(`${API}/payments/my-purchases`, config),
    ]).then(([applicationsResult, profileResult, interviewsResult, purchasesResult]) => {
      if (applicationsResult.status === "fulfilled") {
        setApplications(Array.isArray(applicationsResult.value.data.applications)
          ? applicationsResult.value.data.applications
          : []);
      } else {
        setError(applicationsResult.reason.response?.data?.message || "Could not load your applications.");
      }

      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value.data.profile || null);
      } else {
        setProgressError("Profile progress could not be refreshed.");
      }

      if (interviewsResult.status === "fulfilled") {
        setMockInterviews(Array.isArray(interviewsResult.value.data.sessions)
          ? interviewsResult.value.data.sessions
          : []);
      } else {
        setProgressError("Interview progress could not be refreshed.");
      }

      if (purchasesResult.status === "fulfilled") {
        setPurchasedCourses(
          Array.isArray(purchasesResult.value.data?.entitlements)
            ? purchasesResult.value.data.entitlements
            : []
        );
      }
    }).finally(() => setLoading(false));
  }, []);

  const sortedApplications = useMemo(
    () => [...applications].sort(
      (a, b) => new Date(b.appliedAt || b.createdAt || 0) - new Date(a.appliedAt || a.createdAt || 0)
    ),
    [applications]
  );

  const interviewApplications = applications.filter(
    (application) => String(application.status || "").toLowerCase() === "interview"
  );
  const upcomingInterviews = interviewApplications
    .filter((application) => application.interview?.date)
    .map((application) => ({
      ...application,
      interviewDate: new Date(application.interview.date),
    }))
    .filter((application) => !Number.isNaN(application.interviewDate.getTime()))
    .filter((application) => application.interviewDate >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => a.interviewDate - b.interviewDate)
    .slice(0, 3);

  const completedMockInterviews = mockInterviews.filter(
    (interview) => interview.status === "completed" && Number.isFinite(Number(interview.overallScore))
  );
  const mockAverage = completedMockInterviews.length
    ? Math.round(completedMockInterviews.reduce((sum, interview) => sum + Number(interview.overallScore), 0) / completedMockInterviews.length)
    : null;

  const quizAttempts = Array.isArray(prepProgress.attempts) ? prepProgress.attempts : [];
  const quizAverage = quizAttempts.length
    ? Math.round(quizAttempts.reduce((sum, attempt) => (
      sum + (Number(attempt.total) > 0 ? (Number(attempt.score) / Number(attempt.total)) * 100 : 0)
    ), 0) / quizAttempts.length)
    : null;

  const viewedQuestionCount = Array.isArray(prepProgress.viewedQuestions)
    ? prepProgress.viewedQuestions.length
    : 0;
  const questionCoverage = interviewQuestions.length
    ? Math.min(100, Math.round((viewedQuestionCount / interviewQuestions.length) * 100))
    : 0;

  const completionItems = [
    { label: "Personal details", done: Boolean(user?.name || user?.fullName) },
    { label: "Academic qualification", done: Boolean(profile?.education?.college && profile?.education?.degree) },
    { label: "Skills", done: Boolean(profile?.skills?.trim()) },
    { label: "Experience or projects", done: Boolean(profile?.experience?.trim() || profile?.projects?.trim()) },
    { label: "Resume uploaded", done: Boolean(profile?.cv) },
  ];
  const profileCompletion = Math.round(
    (completionItems.filter((item) => item.done).length / completionItems.length) * 100
  );

  const scoreTrend = completedMockInterviews
    .slice()
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-6);

  const candidateName = user?.name || user?.fullName || "Student";
  const initials = candidateName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  if (loading) {
    return <section className="student-dashboard"><p className="dashboard-loading">Loading your dashboard...</p></section>;
  }

  return (
    <main className="student-dashboard">
      <header className="student-dashboard-header">
        <div>
          <p className="dashboard-kicker">CAREERORBIT · STUDENT SPACE</p>
          <h1>Welcome back, {candidateName}</h1>
          <p>Track applications, interview practice, and your career readiness in one place.</p>
        </div>
        <div className="dashboard-header-actions">
          <Link to="/interview-prep" className="dashboard-secondary-link">Interview Prep</Link>
          <Link to="/jobs" className="dashboard-primary-link">Explore Jobs <span aria-hidden="true">→</span></Link>
          <div className="dashboard-avatar" aria-label={`${candidateName}'s profile`}>{initials || "S"}</div>
        </div>
      </header>

      {error && <p className="dashboard-alert" role="alert">{error}</p>}
      {progressError && <p className="dashboard-alert dashboard-alert-muted" role="status">{progressError}</p>}

      {!localStorage.getItem("hirehub_token") ? (
        <section className="dashboard-empty-state">
          <h2>Sign in to see your progress</h2>
          <p>Your applications and learning activity will appear here after you log in.</p>
          <Link to="/login" className="dashboard-primary-link">Sign in</Link>
        </section>
      ) : (
        <>
          <section className="dashboard-summary-grid" aria-label="Career overview">
            <article className="dashboard-summary-card summary-applications">
              <span className="dashboard-summary-icon" aria-hidden="true">↗</span>
              <p>Jobs applied</p>
              <strong>{applications.length}</strong>
              <small>Applications tracked</small>
            </article>
            <article className="dashboard-summary-card summary-interviews">
              <span className="dashboard-summary-icon" aria-hidden="true">◷</span>
              <p>Interviews</p>
              <strong>{interviewApplications.length}</strong>
              <small>{upcomingInterviews.length} upcoming</small>
            </article>
            <article className="dashboard-summary-card summary-practice">
              <span className="dashboard-summary-icon" aria-hidden="true">◎</span>
              <p>Mock interviews</p>
              <strong>{completedMockInterviews.length}</strong>
              <small>{mockAverage === null ? "Complete one to track your score" : `${mockAverage}% average score`}</small>
            </article>
            <article className="dashboard-summary-card summary-quizzes">
              <span className="dashboard-summary-icon" aria-hidden="true">✓</span>
              <p>Quiz practice</p>
              <strong>{quizAverage === null ? "—" : `${quizAverage}%`}</strong>
              <small>{quizAttempts.length} {quizAttempts.length === 1 ? "attempt" : "attempts"}</small>
            </article>
          </section>

          <section className="dashboard-main-grid">
            <article className="dashboard-panel profile-progress-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p className="dashboard-kicker">PROFILE</p>
                  <h2>Your profile progress</h2>
                </div>
                <Link to="/onboarding" className="dashboard-text-link">Update profile →</Link>
              </div>

              <div className="profile-progress-content">
                <div
                  className="dashboard-progress-ring"
                  style={{ "--progress-angle": `${profileCompletion * 3.6}deg` }}
                  role="img"
                  aria-label={`Profile ${profileCompletion}% complete`}
                >
                  <span>{profileCompletion}%<small>complete</small></span>
                </div>
                <ul className="profile-checklist">
                  {completionItems.map((item) => (
                    <li key={item.label} className={item.done ? "is-complete" : ""}>
                      <span className="checklist-icon" aria-hidden="true">{item.done ? "✓" : "○"}</span>
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            <article className="dashboard-panel learning-progress-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p className="dashboard-kicker">LEARNING</p>
                  <h2>Student progress</h2>
                </div>
                <Link to="/interview-prep" className="dashboard-text-link">Continue learning →</Link>
              </div>

              <div className="learning-progress-row">
                <div className="learning-progress-label">
                  <span>Interview questions reviewed</span>
                  <strong>{viewedQuestionCount} / {interviewQuestions.length}</strong>
                </div>
                <div className="learning-progress-track" role="progressbar" aria-label="Interview questions reviewed" aria-valuenow={questionCoverage} aria-valuemin="0" aria-valuemax="100">
                  <span style={{ width: `${questionCoverage}%` }} />
                </div>
              </div>
              <div className="learning-progress-row">
                <div className="learning-progress-label">
                  <span>Quiz average</span>
                  <strong>{quizAverage === null ? "No attempts yet" : `${quizAverage}%`}</strong>
                </div>
                <div className="learning-progress-track" role="progressbar" aria-label="Quiz average score" aria-valuenow={quizAverage || 0} aria-valuemin="0" aria-valuemax="100">
                  <span style={{ width: `${quizAverage || 0}%` }} />
                </div>
              </div>
              <div className="score-trend-heading">
                <span>Mock interview score trend</span>
                <strong>{mockAverage === null ? "No completed interviews yet" : `${mockAverage}% average`}</strong>
              </div>
              {scoreTrend.length > 0 ? (
                <div className="score-trend-chart" aria-label="Recent mock interview scores">
                  {scoreTrend.map((interview) => (
                    <div className="score-trend-column" key={interview.id}>
                      <span className="score-trend-value">{interview.overallScore}</span>
                      <div className="score-trend-bar" style={{ height: `${Math.max(8, Number(interview.overallScore))}%` }} />
                      <small>{formatDate(interview.createdAt)}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-inline-empty">
                  Complete a mock interview to start tracking your scores.
                  <Link to="/mock-interview">Start practice →</Link>
                </div>
              )}
            </article>

            <article className="dashboard-panel applications-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p className="dashboard-kicker">JOB SEARCH</p>
                  <h2>Recent applications</h2>
                </div>
                <span className="dashboard-count">{applications.length} total</span>
              </div>
              {sortedApplications.length > 0 ? (
                <div className="dashboard-application-list">
                  {sortedApplications.slice(0, 5).map((application) => (
                    <div className="dashboard-application-row" key={application.id || application._id}>
                      <div className="application-company-mark">
                        {(application.company || application.jobTitle || "J")[0].toUpperCase()}
                      </div>
                      <div className="application-main">
                        <strong>{application.jobTitle || "Job application"}</strong>
                        <span>{application.company || "Company"}{application.location ? ` · ${application.location}` : ""}</span>
                      </div>
                      <span className={`dashboard-status status-${String(application.status || "applied").toLowerCase()}`}>
                        {application.status || "Applied"}
                      </span>
                      <time>{formatDate(application.appliedAt || application.createdAt)}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-inline-empty">
                  No applications yet. Explore opportunities that match your skills.
                  <Link to="/jobs">Browse jobs →</Link>
                </div>
              )}
            </article>

            <article className="dashboard-panel upcoming-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p className="dashboard-kicker">YOUR SCHEDULE</p>
                  <h2>Upcoming interviews</h2>
                </div>
                <span className="dashboard-count">{upcomingInterviews.length} upcoming</span>
              </div>
              {upcomingInterviews.length > 0 ? (
                <div className="upcoming-interview-list">
                  {upcomingInterviews.map((application) => (
                    <div className="upcoming-interview-card" key={application.id || application._id}>
                      <div className="interview-date-tile">
                        <strong>{application.interviewDate.toLocaleDateString("en-IN", { day: "2-digit" })}</strong>
                        <span>{application.interviewDate.toLocaleDateString("en-IN", { month: "short" })}</span>
                      </div>
                      <div className="upcoming-interview-details">
                        <strong>{application.jobTitle || "Job interview"}</strong>
                        <span>{application.company || "Company"} · {application.interview.mode || "Online"}</span>
                        <small>{application.interview.time || "Time not set"}</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-inline-empty">
                  No scheduled interviews yet. Keep practicing while applications progress.
                  <Link to="/interview-prep">Practice interview questions →</Link>
                </div>
              )}
            </article>

            <article className="dashboard-panel purchased-courses-panel">
              <div className="dashboard-panel-heading">
                <div>
                  <p className="dashboard-kicker">VERIFIED ENTITLEMENTS</p>
                  <h2>My purchased courses</h2>
                </div>
                <Link to="/interview-prep-advanced" className="dashboard-text-link">Browse courses →</Link>
              </div>
              {purchasedCourses.length > 0 ? (
                <div className="dashboard-application-list">
                  {purchasedCourses.map((purchase) => (
                    <div className="dashboard-application-row" key={purchase.paymentId || purchase.courseId}>
                      <div className="application-company-mark">🎓</div>
                      <div className="application-main">
                        <strong>{purchase.courseName || purchase.courseId}</strong>
                        <span>
                          {purchase.verifiedEmail} · {purchase.currency || "INR"} {purchase.amountPaid}
                        </span>
                      </div>
                      <Link
                        to={purchase.courseId === "premium-jobs" ? "/premium-jobs" : "/interview-prep-advanced"}
                        className="dashboard-status status-selected"
                        style={{ textDecoration: "none" }}
                      >
                        Open →
                      </Link>
                      <time>{formatDate(purchase.purchaseDate)}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-inline-empty">
                  No purchased courses yet. Unlock Advanced Prep courses or Premium Jobs for lifetime access.
                  <Link to="/interview-prep-advanced">Explore Advanced Prep →</Link>
                </div>
              )}
            </article>
          </section>
        </>
      )}
    </main>
  );
}

export default Dashboard;
