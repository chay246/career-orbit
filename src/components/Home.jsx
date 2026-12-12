import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../config/api";

const FAQ_ITEMS = [
  {
    question: "How do I get started with CareerOrbit?",
    answer: "Create an account, complete your profile, and explore jobs matched to your skills and experience.",
  },
  {
    question: "How are job recommendations matched to my profile?",
    answer: "CareerOrbit uses the skills in your profile to surface relevant opportunities. Keep your skills and experience up to date for better matches.",
  },
  {
    question: "Can I practice for interviews on CareerOrbit?",
    answer: "Yes. Use Interview Prep for practice material or start a Mock Interview to answer questions for a role, module, and difficulty level.",
  },
  {
    question: "Do I need to upload a resume for a mock interview?",
    answer: "No. Resume upload is optional. You can choose a role, module, and difficulty and start practicing without one.",
  },
  {
    question: "Can I update my profile after signing up?",
    answer: "Yes. Visit your profile or dashboard to update your skills and other career details.",
  },
];

function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hirehub_user") || "null");
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("hirehub_token"));
  const [suggestedJobs, setSuggestedJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("hirehub_user");
    const storedToken = localStorage.getItem("hirehub_token");
    setUser(storedUser ? JSON.parse(storedUser) : null);
    setToken(storedToken);
  }, []);

  useEffect(() => {
    const storedProfile = localStorage.getItem("hirehub_profile");
    setProfile(storedProfile ? JSON.parse(storedProfile) : null);
  }, []);

  const loadSuggestedJobs = async () => {
    if (!token) return;
    setJobsLoading(true);
    try {
      const res = await axios.get(`${API}/jobs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const allJobs = res.data.jobs || [];

      const userSkills = profile
        ? (profile.skills || "").split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      let filtered = allJobs;
      if (userSkills.length > 0) {
        filtered = allJobs.filter((job) => {
          const jobSkills = (job.skills || []).map((s) => s.toLowerCase());
          return userSkills.some((s) => jobSkills.includes(s.toLowerCase()));
        });
      }

      setSuggestedJobs(filtered.slice(0, 6));
    } catch (err) {
      console.error("Suggested jobs error:", err.message);
    } finally {
      setJobsLoading(false);
    }
  };

  useEffect(() => {
    loadSuggestedJobs();
  }, [token, profile]);

  const handleGetStarted = () => {
    if (!token || !user) {
      navigate("/register");
      return;
    }
    if (!profile) {
      navigate("/onboarding");
      return;
    }
    navigate("/jobs");
  };

  const companies = ["NovaTech", "CodeCraft", "PixelWorks", "DataLoop"];

  return (
    <>
      <section className="unique-hero">
        <div className="hero-left">
          <div className="availability">
            <span></span> 2,400+ fresh opportunities this week
          </div>

          <h1>
            Turn your <em>skills</em>
            <br />
            into your next move.
          </h1>

          <p>
            CareerOrbit helps students and developers discover roles that
            actually fit what they know — not just what a keyword filter finds.
          </p>

          <div className="hero-actions">
            <button
              className="primary hero-primary"
              onClick={handleGetStarted}
            >
              Start with CareerOrbit <span>↗</span>
            </button>

            {token && user ? (
              <Link className="hero-text-link" to="/dashboard">
                Go to Dashboard →
              </Link>
            ) : (
              <Link className="hero-text-link" to="/login">
                Already have an account? Sign in →
              </Link>
            )}
          </div>

          <div className="hero-proof">
            <div>
              <b>91%</b>
              <span>average profile match</span>
            </div>
            <i></i>
            <div>
              <b>10K+</b>
              <span>active opportunities</span>
            </div>
            <i></i>
            <div>
              <b>500+</b>
              <span>hiring companies</span>
            </div>
          </div>
        </div>

        <div className="orbit-board">
          <div className="board-main">
            <div className="board-top">
              <span>YOUR CAREER SIGNAL</span>
              <b>LIVE</b>
            </div>

            <div className="signal-ring">
              <div className="signal-core">
                92<small>%</small>
                <label>FIT</label>
              </div>
              <div className="ring-dot dot-one"></div>
              <div className="ring-dot dot-two"></div>
            </div>

            <div className="signal-caption">
              <b>Full Stack Developer</b>
              <span>NovaTech · Bengaluru</span>
            </div>

            <div className="skill-pills">
              <span>React ✓</span>
              <span>Node.js ✓</span>
              <span>MongoDB ✓</span>
              <span>Express +</span>
            </div>
          </div>

          <div className="float-card float-one">
            <span className="float-icon">↗</span>
            <div>
              <b>12</b>
              <small>new matches</small>
            </div>
          </div>

          <div className="float-card float-two">
            <span className="float-icon">★</span>
            <div>
              <b>8.7</b>
              <small>profile strength</small>
            </div>
          </div>
        </div>
      </section>

      {!token && (
        <section className="intent-bar" style={{ marginTop: "40px", textAlign: "center" }}>
          <div
            style={{
              maxWidth: "600px",
              margin: "0 auto",
              padding: "32px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #f3e7e9, #e3eeff)",
            }}
          >
            <h2 style={{ margin: "0 0 12px", color: "#764ba2" }}>Get Started in 30 Seconds</h2>
            <p style={{ color: "#4a5568", margin: "0 0 20px" }}>
              Create your account, add your resume details, and get job
              suggestions matched to your skills.
            </p>
            <button
              onClick={() => navigate("/register")}
              className="primary intent-btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              Create Account <span>→</span>
            </button>
          </div>
        </section>
      )}

      {token && user && !profile && (
        <section className="intent-bar" style={{ marginTop: "40px", textAlign: "center" }}>
          <div
            style={{
              maxWidth: "600px",
              margin: "0 auto",
              padding: "32px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #e3eeff, #f3e7e9)",
            }}
          >
            <h2 style={{ margin: "0 0 12px", color: "#2c5282" }}>Complete Your Profile</h2>
            <p style={{ color: "#4a5568", margin: "0 0 20px" }}>
              Hi {user.name}! Add your education, skills, projects and resume
              so we can suggest the best jobs for you.
            </p>
            <button
              onClick={() => navigate("/onboarding")}
              className="primary intent-btn"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              Fill Resume Details <span>→</span>
            </button>
          </div>
        </section>
      )}

      {token && user && profile && (
        <section className="intent-bar" style={{ marginTop: "40px" }}>
          <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 20px" }}>
            <h2 style={{ marginBottom: "16px", color: "#1a202c" }}>
              🎯 Jobs Suggested for You
            </h2>
            <p style={{ color: "#4a5568", marginBottom: "20px" }}>
              Based on your profile skills:{" "}
              <strong style={{ color: "#2c5282" }}>
                {(profile.skills || "").split(",").map((s) => s.trim()).filter(Boolean).join(", ") || "Add skills in your profile"}
              </strong>
            </p>

            {jobsLoading ? (
              <p>Loading suggested jobs...</p>
            ) : suggestedJobs.length > 0 ? (
              <div className="job-grid" style={{ marginTop: "1rem" }}>
                {suggestedJobs.map((job) => (
                  <div
                    key={job.id || job._id}
                    style={{
                      padding: "20px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      background: "#fff",
                      marginBottom: "12px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <h3 style={{ margin: "0 0 6px", color: "#1a202c" }}>{job.title}</h3>
                        <p style={{ margin: "0 0 4px", color: "#4a5568", fontSize: "14px" }}>
                          {job.company} • {job.location}
                        </p>
                        <p style={{ margin: "0 0 8px", color: "#718096", fontSize: "13px" }}>
                          {job.salary || "Competitive"}
                        </p>
                        {job.skills && Array.isArray(job.skills) && job.skills.length > 0 && (
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {job.skills.slice(0, 4).map((skill) => (
                              <span
                                key={skill}
                                style={{
                                  fontSize: "11px",
                                  padding: "4px 8px",
                                  background: "#e6fffa",
                                  color: "#0c7489",
                                  borderRadius: "4px",
                                  border: "1px solid #b2f5ea",
                                }}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <Link
                        to={`/jobs/${job.id || job._id}`}
                        style={{
                          background: "#2c5282",
                          color: "white",
                          border: "none",
                          padding: "8px 16px",
                          borderRadius: "6px",
                          textDecoration: "none",
                          fontSize: "13px",
                          fontWeight: "600",
                        }}
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px",
                  color: "#718096",
                }}
              >
                <p>No matching jobs found. Update your skills in your profile to see more suggestions.</p>
                <button
                  onClick={() => navigate("/onboarding")}
                  style={{
                    background: "#2c5282",
                    color: "white",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "6px",
                    cursor: "pointer",
                  }}
                >
                  Update Profile
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="unique-section">
        <div className="section-heading">
          <p className="eyebrow">ONE PROFILE. BETTER MATCHES.</p>
          <h2>CareerOrbit understands the person behind the resume.</h2>
          <p>
            Your education, projects, skills and CV come together to create
            a profile recruiters can actually use.
          </p>
        </div>

        <div className="journey">
          <div className="journey-card">
            <span>01</span>
            <div className="journey-line"></div>
            <h3>Build your signal</h3>
            <p>Add your education, skills, projects and CV once.</p>
          </div>

          <div className="journey-card featured">
            <span>02</span>
            <div className="journey-line"></div>
            <h3>See your fit</h3>
            <p>
              Compare your profile against real job requirements and see
              why you match.
            </p>
            <div className="mini-match">
              <b>87%</b>
              <span>skill match</span>
            </div>
          </div>

          <div className="journey-card">
            <span>03</span>
            <div className="journey-line"></div>
            <h3>Apply with confidence</h3>
            <p>
              Know your strengths and missing skills before you send
              an application.
            </p>
          </div>
        </div>
      </section>

      <section className="companies-section">
        <div>
          <p className="eyebrow">HIRING ECOSYSTEM</p>
          <h2>
            Opportunities from teams
            <br />
            building what's next.
          </h2>
        </div>

        <div className="company-stack">
          {companies.map((company, index) => (
            <div key={company} className="company-tile">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <b>{company}</b>
              <small>
                {["Technology", "Software", "Product", "Data"][index]}
              </small>
              <strong>↗</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="unique-cta">
        <div className="cta-shape"></div>
        <div>
          <p className="eyebrow">YOUR NEXT MOVE</p>
          <h2>Stop applying blindly.</h2>
          <p>Build your profile. Understand your fit. Apply smarter.</p>
        </div>
        <button className="primary cta-button" onClick={handleGetStarted}>
          Start with Careerorbit ↗
        </button>
      </section>
      <section className="interview-banner">
      <div className="interview-banner-content">
        <span className="interview-banner-tag">
          CAREERORBIT ACADEMY
        </span>

        <h2>Ready for Your Next Interview?</h2>

        <p>
          Practice technical interview questions, test your skills
          with MCQs, and prepare for your dream job.
        </p>

        <Link to="/interview-prep" className="interview-banner-btn">
          Start Interview Preparation →
        </Link>
      </div>

      <div className="interview-banner-icon">
        🎯
      </div>
    </section>

      <section className="faq-section" aria-labelledby="faq-title">
        <div className="faq-inner">
          <div className="faq-heading">
            <p className="eyebrow">NEED A HAND?</p>
            <h2 id="faq-title">Frequently asked questions</h2>
            <p>Quick answers to help you get moving with CareerOrbit.</p>
          </div>
          <div className="faq-list">
            {FAQ_ITEMS.map((item) => (
              <details className="faq-item" key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

    </>
  );
}

export default Home;
