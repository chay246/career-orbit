import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { clearCourseAccessTokens } from "../utils/courseAccess";

const primaryLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/jobs", label: "Jobs" },
  { to: "/premium-jobs", label: "Premium Jobs" },
  { to: "/interview-prep", label: "Interview Prep" },
  { to: "/interview-prep-advanced", label: "Advanced Prep" },
  { to: "/resume-builder", label: "Resume Builder" },
  { to: "/mock-interview", label: "Mock Interview" },
];

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hirehub_user") || "null");
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("hirehub_token"));

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const mobileRef = useRef(null);

  useEffect(() => {
    const syncAuth = () => {
      try {
        setUser(JSON.parse(localStorage.getItem("hirehub_user") || "null"));
      } catch {
        setUser(null);
      }
      setToken(localStorage.getItem("hirehub_token"));
    };

    syncAuth();
    window.addEventListener("authChange", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("authChange", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [location]);

  // Close both menus on every route change.
  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [location]);

  // Dismiss menus on Escape or an outside click.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };

    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (mobileRef.current && !mobileRef.current.contains(event.target)) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const role = user?.role?.toLowerCase();
  const isCandidate = Boolean(token) && role === "candidate";

  function logout() {
    clearCourseAccessTokens();
    localStorage.removeItem("hirehub_token");
    localStorage.removeItem("hirehub_user");
    localStorage.removeItem("hirehub_profile");
    setUser(null);
    setToken(null);
    window.dispatchEvent(new Event("authChange"));
    navigate("/");
  }

  const displayName =
    user?.name ||
    user?.fullName ||
    user?.contact?.split("@")[0] ||
    "User";

  const firstLetter = (displayName || "U")[0].toUpperCase();

  const moreLinks = [
    { to: "/recruiter", label: "Recruiter" },
    ...(token ? [{ to: "/dashboard", label: "Dashboard" }] : []),
    ...(role === "admin" ? [{ to: "/admin", label: "Admin" }] : []),
  ];

  const renderLink = ({ to, label, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      className={({ isActive }) => (isActive ? "is-active" : undefined)}
      aria-current={({ isActive }) => (isActive ? "page" : undefined)}
      onClick={() => {
        setDropdownOpen(false);
        setMobileOpen(false);
      }}
    >
      {label}
    </NavLink>
  );

  return (
    <header className="nav-header">
      <nav className="nav">
        <Link className="brand" to="/">
          <svg
            className="brand-mark"
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="16" cy="16" r="5" fill="#5b4df0" />
            <ellipse
              cx="16"
              cy="16"
              rx="14"
              ry="7"
              stroke="#5b4df0"
              strokeWidth="2"
              transform="rotate(-35 16 16)"
            />
            <ellipse
              cx="16"
              cy="16"
              rx="14"
              ry="7"
              stroke="#a99fff"
              strokeWidth="1.5"
              opacity="0.7"
              transform="rotate(35 16 16)"
            />
            <circle cx="27" cy="9" r="2.5" fill="#a99fff" />
          </svg>
          Career<span>Orbit</span>
        </Link>

        <div className="nav-links">
          {primaryLinks.map(renderLink)}

          <div className="nav-more" ref={dropdownRef}>
            <button
              type="button"
              className="nav-more-btn"
              aria-haspopup="true"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((open) => !open)}
            >
              More
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {dropdownOpen && (
              <div className="nav-dropdown">
                {moreLinks.map(renderLink)}
              </div>
            )}
          </div>
        </div>

        <div className="nav-actions">
          {token && user ? (
            <div className="nav-user-chip">
              <span className="user-avatar-circle" title={displayName}>
                {firstLetter}
              </span>
              <div className="user-name-wrapper">
                <span className="user-greeting-prefix">Hi,</span>
                <strong className="user-header-name" title={displayName}>
                  {displayName}
                </strong>
              </div>
              {role === "recruiter" && (
                <span className="user-role-badge">Recruiter</span>
              )}
              <button
                className="nav-logout"
                onClick={logout}
                title="Sign out of your account"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link className="login nav-signin" to="/login">
              Sign In
            </Link>
          )}

          <div className="nav-mobile-controls" ref={mobileRef}>
            <button
              type="button"
              className="nav-menu-toggle"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="nav-mobile-menu"
              onClick={() => setMobileOpen((open) => !open)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            {mobileOpen && (
              <div className="nav-mobile-menu" id="nav-mobile-menu">
                {primaryLinks.map(renderLink)}
                {moreLinks.map(renderLink)}
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
