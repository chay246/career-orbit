import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const WELCOME_SEEN_KEY = "careerorbit_welcome_seen";

function WelcomeAuthModal() {
  const location = useLocation();
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("hirehub_token"))
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const syncAuth = () => {
      const signedIn = Boolean(localStorage.getItem("hirehub_token"));
      setAuthenticated(signedIn);
      if (signedIn) {
        setOpen(false);
        sessionStorage.setItem(WELCOME_SEEN_KEY, "true");
      }
    };

    window.addEventListener("authChange", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("authChange", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    if (
      location.pathname !== "/" ||
      authenticated ||
      sessionStorage.getItem(WELCOME_SEEN_KEY)
    ) {
      setOpen(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      sessionStorage.setItem(WELCOME_SEEN_KEY, "true");
      setOpen(true);
    }, 700);

    return () => window.clearTimeout(timer);
  }, [authenticated, location.pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="welcome-auth-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        className="welcome-auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-auth-title"
        aria-describedby="welcome-auth-description"
      >
        <button
          className="welcome-auth-close"
          type="button"
          aria-label="Close welcome dialog"
          onClick={() => setOpen(false)}
        >
          &times;
        </button>
        <p className="eyebrow">WELCOME TO CAREERORBIT</p>
        <h2 id="welcome-auth-title">Your next opportunity starts here.</h2>
        <p id="welcome-auth-description">
          Create an account or sign in to continue to your career dashboard and
          explore all CareerOrbit features.
        </p>
        <div className="welcome-auth-actions">
          <button
            type="button"
            className="primary button"
            onClick={() => navigate("/register")}
          >
            Create account
          </button>
          <button
            type="button"
            className="welcome-auth-signin"
            onClick={() => navigate("/login")}
          >
            Sign in
          </button>
        </div>
      </section>
    </div>
  );
}

export default WelcomeAuthModal;
