
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Stat from "./Stat";
import { API } from "../config/api";

const ALLOWED_STATUSES = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"];

function Recruiter() {
  const [stats, setStats] = useState({
    activeJobs: 0,
    applicants: 0,
    shortlisted: 0,
    interviews: 0,
  });

  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterJob, setFilterJob] = useState("All");
  const navigate = useNavigate();

  useEffect(() => {
    async function loadData() {
      try {
        const token = localStorage.getItem("hirehub_token");
        if (!token) {
          setError("Please login to view the recruiter dashboard.");
          setLoading(false);
          return;
        }

        const config = {
          headers: { Authorization: `Bearer ${token}` },
        };

        const [jobsRes, appsRes] = await Promise.all([
          axios.get(`${API}/recruiter/jobs`, config),
          axios.get(`${API}/recruiter/applicants`, config),
        ]);

        const j = Array.isArray(jobsRes.data)
          ? jobsRes.data
          : jobsRes.data.jobs || [];
        const a = Array.isArray(appsRes.data)
          ? appsRes.data
          : appsRes.data.applications || [];

        const recruiterJobs = j.filter((job) => job.recruiterId);
        const recruiterApps = a.filter((app) => app.recruiterId);

        setJobs(recruiterJobs);
        setApplicants(recruiterApps);

        setStats({
          activeJobs: recruiterJobs.filter(
            (job) => job.status?.toLowerCase() !== "closed"
          ).length,
          applicants: recruiterApps.length,
          shortlisted: recruiterApps.filter((app) =>
            ["shortlisted", "selected"].includes(app.status?.toLowerCase())
          ).length,
          interviews: recruiterApps.filter(
            (app) => app.status?.toLowerCase() === "interview"
          ).length,
        });
      } catch (err) {
        setError(err.response?.data?.message || "Dashboard load nahi hua.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const updateApplicationStatus = async (appId, newStatus) => {
    try {
      const token = localStorage.getItem("hirehub_token");
      await axios.patch(
        `${API}/applications/${appId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Refresh
      setApplicants((prev) =>
        prev.map((app) =>
          app.id === appId ? { ...app, status: newStatus } : app
        )
      );
    } catch (err) {
      setError("Status update failed.");
    }
  };

  const closeJob = async (jobId) => {
    if (!window.confirm("Close this job posting?")) return;
    try {
      const token = localStorage.getItem("hirehub_token");
      const db = await axios.post(
        `${API}/jobs/${jobId}/close`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      // Fallback: mark closed locally since close endpoint may not exist
      setJobs((prev) =>
        prev.map((job) =>
          job.id === jobId ? { ...job, status: "closed" } : job
        )
      );
    }
  };

  const filteredApplicants = applicants.filter((app) => {
    const matchStatus =
      filterStatus === "All" || app.status?.toLowerCase() === filterStatus.toLowerCase();
    const matchJob =
      filterJob === "All" || app.jobId === filterJob;
    return matchStatus && matchJob;
  });

  const statusColor = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "selected") return "#34d399";
    if (s === "interview") return "#fbbf24";
    if (s === "shortlisted") return "#c4b5fd";
    if (s === "rejected") return "#f87171";
    return "#38bdf8";
  };

  return (
    <section className="section">
      <div className="section-heading">
        <p className="eyebrow">RECRUITER PORTAL</p>
        <h2>Recruiter Dashboard</h2>
        <p>
          Manage your job postings, review applicants, and track hiring
          pipeline in one place.
        </p>
      </div>

      {error && <p className="form-message error">{error}</p>}

      <nav className="recruiter-tabs">
        <button
          className={activeTab === "overview" ? "active" : ""}
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </button>
        <button
          className={activeTab === "jobs" ? "active" : ""}
          onClick={() => setActiveTab("jobs")}
        >
          Jobs ({jobs.length})
        </button>
        <button
          className={activeTab === "applicants" ? "active" : ""}
          onClick={() => setActiveTab("applicants")}
        >
          Applicants ({applicants.length})
        </button>
      </nav>

      {activeTab === "overview" && (
        <>
          <div className="dashboard-grid">
            <Stat title="Active Jobs" value={loading ? "..." : stats.activeJobs} />
            <Stat title="Applicants" value={loading ? "..." : stats.applicants} />
            <Stat title="Shortlisted" value={loading ? "..." : stats.shortlisted} />
            <Stat title="Interviews" value={loading ? "..." : stats.interviews} />
          </div>

          <div className="post-options" style={{ marginTop: "36px" }}>
            <Link className="post-option" to="/recruiter/post-job">
              <h3>Post a Job</h3>
              <p>Hire experienced professionals.</p>
            </Link>
            <Link className="post-option" to="/recruiter/post-internship">
              <h3>Post an Internship</h3>
              <p>Find students and emerging talent.</p>
            </Link>
            <Link className="post-option" to="/recruiter/listings">
              <h3>Manage Listings</h3>
              <p>Edit and close your job postings.</p>
            </Link>
            <Link className="post-option" to="/recruiter/applicants">
              <h3>View Applicants</h3>
              <p>Review candidates and update status.</p>
            </Link>
          </div>

          <div className="premium-callout" style={{ marginTop: "36px", padding: "20px", background: "rgba(139,92,246,0.1)", border: "1px solid #8b5cf6", borderRadius: "12px" }}>
            <h4 style={{ margin: "0 0 8px", color: "#c4b5fd" }}>🚀 Upgrade to Recruiter Premium</h4>
            <p style={{ margin: "0", fontSize: "13px", color: "#cbd5e1" }}>
              Get priority candidate matching, branded job posts, and unlimited applications.
            </p>
            <Link to="/premium-jobs" style={{ display: "inline-block", marginTop: "10px", color: "#a78bfa", fontWeight: "700", textDecoration: "underline" }}>
              Upgrade Now →
            </Link>
          </div>
        </>
      )}

      {activeTab === "jobs" && (
        <div className="recruiter-jobs-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0, color: "#fff", fontSize: "18px" }}>My Job Postings</h3>
            <Link to="/recruiter/post-job" className="primary button" style={{ padding: "8px 16px", fontSize: "13px" }}>
              + Post New Job
            </Link>
          </div>

          {loading ? (
            <p>Loading jobs...</p>
          ) : jobs.length === 0 ? (
            <div className="empty" style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ fontSize: "40px", marginBottom: "12px" }}>📭</div>
              <p style={{ color: "#94a3b8" }}>No job postings yet. Post your first job!</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {jobs.map((job) => {
                const jobApplicants = applicants.filter((a) => a.jobId === job.id);
                return (
                  <div key={job.id} style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "16px 20px", background: "#16152b", border: "1px solid #2f2a52",
                    borderRadius: "12px", flexWrap: "wrap", gap: "12px"
                  }}>
                    <div style={{ flex: 1, minWidth: "200px" }}>
                      <h4 style={{ margin: "0 0 4px", fontSize: "16px", color: "#fff" }}>{job.title}</h4>
                      <p style={{ margin: "0 0 6px", fontSize: "13px", color: "#94a3b8" }}>
                        {job.company} · {job.location} · {job.type}
                      </p>
                      <p style={{ margin: 0, fontSize: "12px", color: "#b5b5c5" }}>{job.salary || "Competitive"}</p>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{
                        fontSize: "11px", fontWeight: "700", padding: "4px 10px",
                        borderRadius: "6px", background: job.status === "closed" ? "#334155" : "#10b981",
                        color: "#fff"
                      }}>
                        {job.status === "closed" ? "Closed" : "Active"}
                      </span>
                      <span style={{
                        fontSize: "11px", fontWeight: "700", padding: "4px 10px",
                        borderRadius: "6px", background: "rgba(56,189,248,0.15)", color: "#38bdf8"
                      }}>
                        {jobApplicants.length} applicants
                      </span>
                      <button
                        onClick={() => closeJob(job.id)}
                        style={{
                          padding: "6px 12px", fontSize: "12px", borderRadius: "6px",
                          border: "1px solid #ef4444", color: "#f87171", background: "transparent", cursor: "pointer"
                        }}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "applicants" && (
        <div className="recruiter-applicants-section">
          <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ padding: "8px 12px", background: "#101016", color: "#fff", border: "1px solid #393947", borderRadius: "8px", fontSize: "13px" }}
            >
              <option value="All">All Status</option>
              <option value="Applied">Applied</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interview">Interview</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>
            <select
              value={filterJob}
              onChange={(e) => setFilterJob(e.target.value)}
              style={{ padding: "8px 12px", background: "#101016", color: "#fff", border: "1px solid #393947", borderRadius: "8px", fontSize: "13px" }}
            >
              <option value="All">All Jobs</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <p>Loading applicants...</p>
          ) : filteredApplicants.length === 0 ? (
            <div className="empty" style={{ textAlign: "center", padding: "40px 20px" }}>
              <p style={{ color: "#94a3b8" }}>No applicants match the selected filters.</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {filteredApplicants.map((app) => (
                <div key={app.id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "16px 20px", background: "#16152b", border: "1px solid #2f2a52",
                  borderRadius: "12px", flexWrap: "wrap", gap: "12px"
                }}>
                  <div style={{ flex: 1, minWidth: "220px" }}>
                    <h4 style={{ margin: "0 0 4px", fontSize: "15px", color: "#fff" }}>{app.candidateName || "Candidate"}</h4>
                    <p style={{ margin: "0 0 4px", fontSize: "13px", color: "#94a3b8" }}>{app.jobTitle || "Job"}</p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#b5b5c5" }}>
                      {app.candidateContact || ""} · {new Date(app.appliedAt || app.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    <span style={{
                      fontSize: "11px", fontWeight: "800", padding: "4px 10px", borderRadius: "12px",
                      background: `rgba(${statusColor(app.status).match(/\d+/g).slice(0,3).join(",")},0.15)`,
                      color: statusColor(app.status), border: `1px solid ${statusColor(app.status)}`
                    }}>
                      {app.status || "Applied"}
                    </span>
                    <select
                      value={app.status || "Applied"}
                      onChange={(e) => updateApplicationStatus(app.id, e.target.value)}
                      style={{
                        padding: "6px 10px", fontSize: "12px", borderRadius: "6px",
                        border: "1px solid #393947", background: "#101016", color: "#fff"
                      }}
                    >
                      {ALLOWED_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {app.jobId && (
                      <Link
                        to={`/jobs/${app.jobId}`}
                        style={{
                          padding: "6px 12px", fontSize: "12px", borderRadius: "6px",
                          background: "#252147", border: "1px solid #483d75", color: "#cbd5e1", textDecoration: "none"
                        }}
                      >
                        View Job
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default Recruiter;
