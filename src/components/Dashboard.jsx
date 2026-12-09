import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import Stat from "./Stat";
import { API } from "../config/api";

function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("hirehub_token");

    if (!token) {
      setLoading(false);
      setError("Please log in to view your dashboard.");
      return;
    }

    axios
      .get(`${API}/applications/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((response) => {
        const apps = Array.isArray(response.data.applications)
          ? response.data.applications
          : [];
        setApplications(apps);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message || "Applications load nahi hui."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <section className="section">Loading your dashboard...</section>;
  }

  const shortlisted = applications.filter(
    (a) => a.status?.toLowerCase() === "shortlisted"
  ).length;

  const interviews = applications.filter(
    (a) => a.status?.toLowerCase() === "interview"
  ).length;

  const selected = applications.filter(
    (a) => a.status?.toLowerCase() === "selected"
  ).length;

  const rejected = applications.filter(
    (a) => a.status?.toLowerCase() === "rejected"
  ).length;

  const getStatusBadgeStyle = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "selected") {
      return { background: "rgba(16, 185, 129, 0.2)", color: "#34d399", border: "1px solid #10b981" };
    }
    if (s === "interview") {
      return { background: "rgba(245, 158, 11, 0.2)", color: "#fbbf24", border: "1px solid #f59e0b" };
    }
    if (s === "shortlisted") {
      return { background: "rgba(139, 92, 246, 0.2)", color: "#c4b5fd", border: "1px solid #8b5cf6" };
    }
    if (s === "rejected") {
      return { background: "rgba(239, 68, 68, 0.2)", color: "#f87171", border: "1px solid #ef4444" };
    }
    return { background: "rgba(56, 189, 248, 0.2)", color: "#38bdf8", border: "1px solid #0284c7" };
  };

  return (
    <section className="section">
      <div className="section-heading">
        <p className="eyebrow">CANDIDATE PORTAL</p>
        <h2>My Dashboard</h2>
        <p>Track your job applications, interview schedules, and hiring status in real time.</p>
      </div>

      {error && <p className="form-message error">{error}</p>}

      <div className="dashboard-grid">
        <Stat title="Total Applied" value={applications.length} />
        <Stat title="Shortlisted" value={shortlisted} />
        <Stat title="Interviews" value={interviews} />
        <Stat title="Selected" value={selected} />
      </div>

      <div style={{ marginTop: "36px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, fontSize: "20px", color: "#fff" }}>
            Applied Opportunities ({applications.length})
          </h3>
          <Link to="/jobs" className="primary small" style={{ textDecoration: "none" }}>
            + Explore More Jobs
          </Link>
        </div>

        {applications.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {applications.map((app) => {
              const appId = app.id || app._id;
              const dateStr = app.appliedAt || app.createdAt;
              const formattedDate = dateStr
                ? new Date(dateStr).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "Recently";

              return (
                <div
                  key={appId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "20px 24px",
                    background: "#16152b",
                    border: "1px solid #2f2a52",
                    borderRadius: "16px",
                    boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)",
                    gap: "16px",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <div
                      style={{
                        width: "48px",
                        height: "48px",
                        borderRadius: "12px",
                        background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "20px",
                        fontWeight: "800",
                        color: "#fff",
                      }}
                    >
                      {(app.company || app.jobTitle || "J")[0].toUpperCase()}
                    </div>

                    <div>
                      <h4 style={{ margin: "0 0 4px", fontSize: "17px", color: "#fff" }}>
                        {app.jobTitle || "Software Role"}
                      </h4>
                      <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8" }}>
                        {app.company} {app.location ? `· ${app.location}` : ""} {app.salary ? `· ${app.salary}` : ""}
                      </p>
                      <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", display: "inline-block" }}>
                        📅 Applied on {formattedDate}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "6px 14px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: "800",
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                          ...getStatusBadgeStyle(app.status),
                        }}
                      >
                        ● {app.status || "Applied"}
                      </span>

                      {app.interview && (
                        <div style={{ marginTop: "4px", fontSize: "11px", color: "#fbbf24" }}>
                          🕒 {app.interview.date} at {app.interview.time} ({app.interview.mode || "Online"})
                        </div>
                      )}
                    </div>

                    {app.jobId && (
                      <Link
                        to={`/jobs/${app.jobId}`}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          background: "#252147",
                          border: "1px solid #483d75",
                          color: "#cbd5e1",
                          fontSize: "13px",
                          textDecoration: "none",
                          fontWeight: "600",
                        }}
                      >
                        View Job →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              padding: "48px 24px",
              textAlign: "center",
              background: "#141328",
              border: "1px dashed #3a3363",
              borderRadius: "16px",
              color: "#94a3b8",
            }}
          >
            <div style={{ fontSize: "40px", marginBottom: "12px" }}>📂</div>
            <h4 style={{ color: "#fff", margin: "0 0 6px", fontSize: "18px" }}>
              No applications submitted yet
            </h4>
            <p style={{ margin: "0 0 16px", fontSize: "13px" }}>
              Browse active jobs, filter by your skillset, and apply in one click!
            </p>
            <Link to="/jobs" className="primary button" style={{ display: "inline-block" }}>
              Browse Verified Jobs
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export default Dashboard;
