import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import JobCard from "./JobCard";
import { API } from "../config/api";
import {
  getCourseAccessToken,
  saveCourseAccessToken,
} from "../utils/courseAccess";
const COURSE_ID = "premium-jobs";
const premiumJobsCourse = {
  id: COURSE_ID,
  title: "Premium Jobs Channel",
  subtitle: "Verified Premium Opportunities",
  price: 10,
  icon: "⭐",
};

function authConfig() {
  const token =
    getCourseAccessToken(COURSE_ID) ||
    localStorage.getItem("hirehub_token");
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
}

function getAccountEmail() {
  try {
    const user = JSON.parse(localStorage.getItem("hirehub_user") || "null");
    const contact = String(user?.contact || "");
    return (contact.includes("@") ? contact : user?.email || "").trim();
  } catch {
    return "";
  }
}

export default function PremiumJobs() {
  const [jobs, setJobs] = useState([]);
  const [lockedCount, setLockedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [message, setMessage] = useState("");
  const [accessEmail, setAccessEmail] = useState("");
  const [accessId, setAccessId] = useState("");
  const [accessLoginBusy, setAccessLoginBusy] = useState(false);
  const [purchaseEmail, setPurchaseEmail] = useState(getAccountEmail);
  const [issuedAccessId, setIssuedAccessId] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const config = authConfig();

      const [accessResponse, jobsResponse] = await Promise.all([
        axios.get(`${API}/subscription/status`, config),
        axios.get(`${API}/premium-jobs`, config),
      ]);

      const active = accessResponse.data.active === true;
      setSubscribed(active);
      setJobs(Array.isArray(jobsResponse.data.jobs) ? jobsResponse.data.jobs : []);
      setLockedCount(Number(jobsResponse.data.count || 0));
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Premium Jobs access could not be loaded. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loginWithAccessId = async (event) => {
    event.preventDefault();
    setMessage("");
    setAccessLoginBusy(true);

    try {
      const userJwt = localStorage.getItem("hirehub_token");
      if (userJwt) {
        const { data } = await axios.post(
          `${API}/payments/verify-access-token`,
          {
            courseId: COURSE_ID,
            accessToken: accessId.trim(),
          },
          { headers: { Authorization: `Bearer ${userJwt}` } }
        );
        setMessage(`Access verified for ${data.verifiedEmail}. Premium jobs unlocked.`);
        await loadData();
        return;
      }

      const { data } = await axios.post(`${API}/courses/access-login`, {
        email: accessEmail.trim().toLowerCase(),
        accessId: accessId.trim(),
        courseId: COURSE_ID,
      });
      if (data.courseId !== COURSE_ID) {
        setMessage("That access token belongs to a different course module.");
        return;
      }

      saveCourseAccessToken(COURSE_ID, data.accessToken);
      setMessage("Access verified. Premium jobs are now unlocked.");
      await loadData();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Access denied. Email or Purchase Access Token is invalid."
      );
    } finally {
      setAccessLoginBusy(false);
    }
  };

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePay = async () => {
    if (!localStorage.getItem("hirehub_token")) {
      setMessage("Premium channel unlock karne ke liye pehle login karo.");
      return;
    }

    const cleanEmail = purchaseEmail.trim().toLowerCase();
    if (!cleanEmail.includes("@")) {
      setMessage("Enter a valid email address for your course access ID.");
      return;
    }

    setPaying(true);
    setMessage("");

    let checkoutOpened = false;

    try {
      const config = {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("hirehub_token")}`,
        },
      };
      const orderResponse = await axios.post(
        `${API}/payments/create-order`,
        { courseId: COURSE_ID, email: cleanEmail },
        config
      );

      if (orderResponse.data.alreadyOwned) {
        setIssuedAccessId(orderResponse.data.accessId || "");
        setPurchaseEmail(orderResponse.data.accessEmail || cleanEmail);
        setSubscribed(true);
        setMessage("Aapka premium access pehle se active hai.");
        await loadData();
        return;
      }

      const order = orderResponse.data;
      if (!order.order_id || !order.key) {
        throw new Error("Razorpay order create nahi hua.");
      }

      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) {
        setMessage(
          "Razorpay checkout load nahi hua. Internet check karke dobara try karo."
        );
        return;
      }

      let name = "Student";
      try {
        const stored = localStorage.getItem("hirehub_user");
        if (stored) {
          const user = JSON.parse(stored);
          name = user.name || name;
        }
      } catch {
        // The account name is optional; the purchase email is validated above.
      }

      const options = {
        key: order.key || order.key_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "CareerOrbit",
        description: "Premium Jobs Subscription",
        order_id: order.order_id,
        prefill: { name, email: cleanEmail },
        notes: {
          courseId: COURSE_ID,
          platform: "CareerOrbit",
        },
        theme: { color: "#6c5ce7" },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setMessage(
              "Payment window band ho gaya. Payment complete hone par hi channel unlock hoga."
            );
          },
        },
        handler: async (response) => {
          try {
            const verifyResponse = await axios.post(
              `${API}/payments/verify`,
              {
                courseId: COURSE_ID,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              config
            );

            if (verifyResponse.data.verified === true) {
              setIssuedAccessId(
                verifyResponse.data.accessToken || verifyResponse.data.accessId || ""
              );
              setPurchaseEmail(verifyResponse.data.accessEmail || cleanEmail);
              setSubscribed(true);
              setMessage("Payment verified ✅ Premium channel unlocked.");
              await loadData();
            } else {
              setMessage(
                verifyResponse.data.message ||
                  "Payment verify nahi hua. Support se contact karo."
              );
            }
          } catch (error) {
            setMessage(
              error.response?.data?.message ||
                "Payment verify nahi hua. Support se contact karo."
            );
          } finally {
            setPaying(false);
          }
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", (result) => {
        setPaying(false);
        setMessage(result.error?.description || "Payment failed. Dobara try karo.");
      });
      razorpay.open();
      checkoutOpened = true;
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Payment start nahi hui. Backend payment routes check karo."
      );
    } finally {
      if (!checkoutOpened) setPaying(false);
    }
  };

  if (loading) {
    return <section className="section">Loading premium jobs...</section>;
  }

  return (
    <section className="section">
      <div
        className="section-heading"
        style={{
          background: "linear-gradient(135deg, #f3e7e9, #e3eeff)",
          padding: "2rem",
          borderRadius: "12px",
        }}
      >
        <p className="eyebrow" style={{ color: "#764ba2" }}>
          ⭐ VIP RECRUITER CHANNEL
        </p>
        <h2>Verified Premium Opportunities</h2>
        <p>
          Subscribe to unlock premium job opportunities and view their details.
        </p>
      </div>

      {!subscribed && (
        <form className="premium-access-login" onSubmit={loginWithAccessId}>
          <div>
            <h2>Already purchased?</h2>
            <p>Enter the purchase email and Premium Jobs Access ID to unlock this channel.</p>
          </div>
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
          <label>
            Access ID
            <input
              value={accessId}
              onChange={(event) => setAccessId(event.target.value)}
              placeholder="CO-..."
              autoComplete="off"
              required
            />
          </label>
          <button type="submit" disabled={accessLoginBusy}>
            {accessLoginBusy ? "Verifying..." : "Unlock Premium Jobs"}
          </button>
        </form>
      )}

      {subscribed && (
        <div
          role="status"
          style={{
            marginTop: "20px",
            padding: "12px 18px",
            borderRadius: "10px",
            border: "1px solid #10b981",
            background: "#ecfdf5",
            color: "#065f46",
            fontWeight: "700",
          }}
        >
          ✅ Channel access unlocked. Sab premium jobs ab visible hain.
        </div>
      )}

      {!subscribed && (
        <div
          style={{
            marginTop: "24px",
            padding: "28px",
            borderRadius: "16px",
            border: "1px solid #ded7ff",
            background: "#faf9ff",
            textAlign: "center",
          }}
        >
          <h2>🔒 Unlock Premium Channel</h2>
          <p>Get access to all available premium job listings.</p>

          <h1 style={{ color: "#6c5ce7", margin: "12px 0" }}>₹10</h1>
          <p>One-time payment to unlock premium jobs forever.</p>

          {!localStorage.getItem("hirehub_token") ? (
            <div style={{ marginTop: "20px" }}>
              <p style={{ color: "#b91c1c", fontWeight: "600" }}>
                Pehle login karo, phir payment karke channel unlock karo.
              </p>
              <Link
                to="/login"
                style={{
                  display: "inline-block",
                  marginTop: "10px",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  background: "#6c5ce7",
                  color: "#fff",
                  fontWeight: "700",
                  textDecoration: "none",
                }}
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <>
              <label className="premium-purchase-email">
                Email for this purchase
                <input
                  type="email"
                  value={purchaseEmail}
                  onChange={(event) => setPurchaseEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>
              <p style={{ fontSize: "12px", color: "#475569", marginTop: "12px", maxWidth: "520px", marginInline: "auto" }}>
                <strong>Test Mode Note:</strong> Do not scan Test QRs with real GPay/PhonePe (they show &ldquo;UPI ID is invalid&rdquo;). Inside Razorpay Checkout, choose <strong>UPI → Enter UPI ID</strong> and enter <code>success@razorpay</code> (or use Card/Netbanking).
              </p>
              <button
                onClick={handlePay}
                disabled={paying}
                style={{
                  background: "#6c5ce7",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "14px 32px",
                  fontWeight: "bold",
                  cursor: paying ? "wait" : "pointer",
                  marginTop: "20px",
                }}
              >
                {paying ? "Opening Razorpay..." : "Pay ₹10 & Unlock Channel"}
              </button>
            </>
          )}

          {message && (
            <p role="status" style={{ marginTop: "16px" }}>
              {message}
            </p>
          )}
        </div>
      )}

      {subscribed && message && (
        <p className="premium-access-message" role="status">
          {message}
        </p>
      )}

      {issuedAccessId && (
        <div className="premium-issued-access" role="status">
          <div>
            <strong>Save your Premium Jobs Access ID</strong>
            <p>Use this with {purchaseEmail || getAccountEmail()} to sign in again.</p>
            <code>{issuedAccessId}</code>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(issuedAccessId);
                setMessage("Access ID copied.");
              } catch {
                setMessage("Copy failed. Select and copy the ID.");
              }
            }}
          >
            Copy ID
          </button>
        </div>
      )}

      <div className="job-grid" style={{ marginTop: "2rem" }}>
        {subscribed ? (
          jobs.length ? (
            jobs.map((job) => <JobCard key={job._id || job.id} job={job} />)
          ) : (
            <p>Abhi koi premium job available nahi hai.</p>
          )
        ) : (
          Array.from({ length: Math.min(lockedCount, 3) }).map((_, index) => (
            <div
              key={index}
              style={{
                padding: "22px",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                background: "#fff",
              }}
            >
              <h3>🔒 Premium Job</h3>
              <p>Subscribe to view this job's details.</p>
              <p style={{ color: "#777" }}>Job details locked</p>
            </div>
          ))
        )}
      </div>

    </section>
  );
}
