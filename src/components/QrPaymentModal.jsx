import { useEffect, useRef, useState } from "react";
import axios from "axios";
import qrImage from "../assets/gpay-qr.jpg";
import { API } from "../config/api";
const MERCHANT_UPI = "ripendrakumar883-1@okhdfcbank";
const MERCHANT_NAME = "Ripendra Kumar";
const ADMIN_EMAIL = "parikshitnarayanji@gmail.com";
const ADMIN_PHONE = "7818953029";

function readStoredUser() {
  try {
    const raw = localStorage.getItem("hirehub_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredToken() {
  try {
    return localStorage.getItem("hirehub_token") || "";
  } catch {
    return "";
  }
}

function readPendingQrCheck(courseId) {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(`careerorbit_qr_payment_${courseId}`) || "null"
    );
    return saved?.email && saved?.upiRef ? saved : null;
  } catch {
    return null;
  }
}

function savePendingQrCheck(courseId, target) {
  try {
    sessionStorage.setItem(
      `careerorbit_qr_payment_${courseId}`,
      JSON.stringify(target)
    );
  } catch {
    // Polling continues in the current modal even when session storage is unavailable.
  }
}

function clearPendingQrCheck(courseId) {
  try {
    sessionStorage.removeItem(`careerorbit_qr_payment_${courseId}`);
  } catch {
    // The verified purchase and access ID are already persisted on the backend.
  }
}

function priceOf(course) {
  const parsed = Number(String(course?.price ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function QrPaymentModal({ course, onClose, onSuccess }) {
  const savedQrCheck = readPendingQrCheck(course.id);
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState(savedQrCheck?.email || "");
  const [name, setName] = useState(savedQrCheck?.name || "");
  const [upiRef, setUpiRef] = useState(savedQrCheck?.upiRef || "");
  const [note, setNote] = useState("");
  const [proof, setProof] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [accessCopyMessage, setAccessCopyMessage] = useState("");
  const [status, setStatus] = useState(savedQrCheck ? "pending" : "none");
  const [statusInfo, setStatusInfo] = useState(
    savedQrCheck ? { status: "pending", upiRef: savedQrCheck.upiRef } : null
  );
  const [paymentId, setPaymentId] = useState(null);
  const [pollTarget, setPollTarget] = useState(
    savedQrCheck
      ? {
          email: savedQrCheck.email,
          courseId: String(course.id),
          upiRef: savedQrCheck.upiRef,
        }
      : null
  );

  const [isAdmin, setIsAdmin] = useState(() => {
    const user = readStoredUser();
    if (!user) return false;
    const accountEmail = String(user.contact || user.email || "")
      .trim()
      .toLowerCase();
    return (
      String(user.role || "").toLowerCase() === "admin" ||
      accountEmail === ADMIN_EMAIL
    );
  });
  const [token, setToken] = useState(() => readStoredToken());
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [pending, setPending] = useState([]);
  const [adminBusy, setAdminBusy] = useState(false);

  const intervalRef = useRef(null);
  const copyTimerRef = useRef(null);
  const successCalledRef = useRef(false);
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  // Prefill from an existing login without ever unlocking the course locally.
  useEffect(() => {
    const user = readStoredUser();
    if (user) {
      if (user.contact || user.email) setEmail(user.contact || user.email);
      if (user.name) setName(user.name);
    }
    setToken(readStoredToken());
  }, []);

  // Clean up every timer on unmount.
  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    []
  );

  // Poll for admin approval. Nothing is unlocked on submit.
  useEffect(() => {
    if (!pollTarget) return undefined;

    let alive = true;

    const checkStatus = async () => {
      try {
        const response = await axios.get(`${API}/qr-payment/status`, {
          params: {
            email: pollTarget.email,
            courseId: pollTarget.courseId,
            upiRef: pollTarget.upiRef,
          },
        });
        if (!alive) return;

        const data = response.data || {};
        const nextStatus = data.status || "none";
        setStatusInfo(data);
        setStatus(nextStatus);

        if (nextStatus === "approved" || nextStatus === "rejected") {
          setPollTarget(null); // effect cleanup clears the interval
          clearPendingQrCheck(course.id);
          if (nextStatus === "approved" && !successCalledRef.current) {
            successCalledRef.current = true;
            if (typeof onSuccessRef.current === "function") {
              onSuccessRef.current(pollTarget.courseId, data.accessId);
            }
          }
        }
      } catch (pollError) {
        if (alive) console.warn("QR payment status check failed:", pollError.message);
      }
    };

    checkStatus();
    intervalRef.current = setInterval(checkStatus, 8000);

    return () => {
      alive = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [pollTarget]);

  const handleCopyUpi = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(MERCHANT_UPI).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();
    const cleanRef = String(upiRef || "").trim();
    const price = priceOf(course);

    if (!cleanEmail || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!cleanName) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanRef) {
      setError("Please enter the UTR / UPI reference number from your payment.");
      return;
    }
    if (!price || price <= 0) {
      setError("Course price is unavailable. Please contact support.");
      return;
    }

    const formData = new FormData();
    formData.append("courseId", String(course.id));
    formData.append("email", cleanEmail);
    formData.append("name", cleanName);
    formData.append("upiRef", cleanRef);
    formData.append("amount", String(price));
    formData.append("note", String(note || "").trim());
    formData.append("reviewEmail", ADMIN_EMAIL);
    formData.append("reviewContact", ADMIN_PHONE);
    if (proof) formData.append("proof", proof);

    try {
      setBusy(true);
      const response = await axios.post(`${API}/qr-payment/submit`, formData);
      const data = response.data || {};

      setPaymentId(data.paymentId || null);
      setStatus(data.status || "pending");
      setStatusInfo({
        status: data.status || "pending",
        submittedAt: new Date().toISOString(),
        upiRef: cleanRef.toUpperCase(),
      });
      const target = {
        email: cleanEmail,
        courseId: String(course.id),
        upiRef: cleanRef.toUpperCase(),
        name: cleanName,
      };
      savePendingQrCheck(course.id, target);
      setPollTarget(target);
    } catch (submitError) {
      setError(
        submitError.response?.data?.message ||
          submitError.message ||
          "Could not submit payment details. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const adminHeaders = () => ({ headers: { Authorization: `Bearer ${token}` } });

  const loadPending = async () => {
    setError("");
    if (!token) {
      setError("Admin token not found. Please log in as admin again.");
      return;
    }

    try {
      setAdminBusy(true);
      const response = await axios.get(`${API}/qr-payment/pending`, adminHeaders());
      setPending(response.data?.payments || []);
      setAdminOpen(true);
    } catch (adminError) {
      setError(
        adminError.response?.data?.message ||
          adminError.message ||
          "Could not load pending payments."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const reviewPayment = async (item, approve) => {
    setError("");
    try {
      setAdminBusy(true);
      const response = await axios.post(
        `${API}/qr-payment/verify`,
        { paymentId: item.id, approve, note: String(adminNote || "").trim() },
        adminHeaders()
      );

      const updated = response.data?.payment || {};
      setPending((current) => current.filter((row) => String(row.id) !== String(item.id)));

      if (String(item.id) === String(paymentId)) {
        const nextStatus = updated.status || (approve ? "approved" : "rejected");
        let nextStatusInfo = updated;
        if (nextStatus === "approved" && upiRef) {
          const accessResponse = await axios.get(`${API}/qr-payment/status`, {
            params: {
              email: email.trim().toLowerCase(),
              courseId: course.id,
              upiRef: upiRef.trim().toUpperCase(),
            },
          });
          nextStatusInfo = accessResponse.data || updated;
        }
        setStatus(nextStatus);
        setStatusInfo(nextStatusInfo);
        setPollTarget(null);
        if (nextStatus === "approved" || nextStatus === "rejected") {
          clearPendingQrCheck(course.id);
        }
        if (nextStatus === "approved" && !successCalledRef.current) {
          successCalledRef.current = true;
          if (typeof onSuccessRef.current === "function") {
            onSuccessRef.current(course.id, nextStatusInfo.accessId);
          }
        }
      }
    } catch (reviewError) {
      setError(
        reviewError.response?.data?.message ||
          reviewError.message ||
          "Could not review this payment."
      );
    } finally {
      setAdminBusy(false);
    }
  };

  const price = priceOf(course);
  const statusClass = `qrpay-status qrpay-status-${status}`;

  return (
    <div className="qrpay-backdrop" onClick={onClose} role="presentation">
      <style>{`
        .qrpay-backdrop { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(4, 9, 20, .82); backdrop-filter: blur(6px); color: #e8eefc; font-family: inherit; }
        .qrpay-modal { position: relative; width: min(480px, 100%); max-height: 92vh; overflow-y: auto; padding: 26px; border: 1px solid #26334d; border-radius: 18px; background: #101729; box-shadow: 0 24px 70px rgba(0,0,0,.6); }
        .qrpay-close { position: absolute; top: 12px; right: 14px; width: 34px; height: 34px; border: 0; border-radius: 9px; background: #1c2740; color: #dbe5f8; font-size: 22px; line-height: 1; cursor: pointer; }
        .qrpay-header { text-align: center; margin-bottom: 18px; }
        .qrpay-header h2 { margin: 0 0 6px; font-size: 21px; color: #fff; }
        .qrpay-header p { margin: 0; font-size: 13px; color: #94a3b8; }
        .qrpay-steps { display: flex; gap: 8px; margin-bottom: 18px; }
        .qrpay-step { flex: 1; padding: 9px; border: 1px solid #26334d; border-radius: 9px; text-align: center; font-size: 12px; color: #94a3b8; background: #141d31; }
        .qrpay-qr-frame { display: flex; justify-content: center; padding: 14px; border: 1px solid #2b3a57; border-radius: 14px; background: #fff; }
        .qrpay-qr-img { width: 210px; height: 210px; object-fit: contain; display: block; }
        .qrpay-upi-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 14px 0 6px; padding: 11px 13px; border: 1px dashed #3b4a68; border-radius: 10px; background: #152038; }
        .qrpay-upi-row code { font-size: 13px; color: #7dd3fc; word-break: break-all; }
        .qrpay-copy-btn { flex: 0 0 auto; padding: 7px 11px; border: 1px solid #3b82f6; border-radius: 8px; background: transparent; color: #93c5fd; font-size: 12px; cursor: pointer; }
        .qrpay-form { display: flex; flex-direction: column; gap: 11px; margin-top: 16px; }
        .qrpay-input, .qrpay-file { width: 100%; box-sizing: border-box; padding: 11px 12px; border: 1px solid #2b3a57; border-radius: 9px; background: #0d1526; color: #e8eefc; font-size: 14px; }
        .qrpay-input::placeholder { color: #64748b; }
        .qrpay-file { padding: 9px; font-size: 12px; }
        .qrpay-submit { width: 100%; padding: 12px; border: 0; border-radius: 10px; background: #2563eb; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; }
        .qrpay-submit:disabled { opacity: .6; cursor: not-allowed; }
        .qrpay-status { margin-top: 14px; padding: 12px 14px; border-radius: 10px; font-size: 13px; line-height: 1.5; border: 1px solid #334155; background: #141d31; }
        .qrpay-status-pending { border-color: #b45309; background: #2a1e0b; color: #fcd34d; }
        .qrpay-status-approved { border-color: #15803d; background: #0d2a1a; color: #86efac; }
        .qrpay-status-rejected { border-color: #b91c1c; background: #2a1013; color: #fca5a5; }
        .qrpay-error { margin-top: 12px; padding: 10px 12px; border: 1px solid #b91c1c; border-radius: 9px; background: #2a1013; color: #fca5a5; font-size: 13px; }
        .qrpay-admin-panel { margin-top: 18px; padding-top: 16px; border-top: 1px solid #26334d; }
        .qrpay-proof-link { color: #93c5fd; font-size: 12px; text-decoration: underline; }
      `}</style>

      <div
        className="qrpay-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Pay for ${course?.title || "course"}`}
      >
        <button className="qrpay-close" onClick={onClose} aria-label="Close payment dialog">
          ×
        </button>

        <div className="qrpay-header">
          <h2>Pay for {course?.title || "this course"}</h2>
          <p>
            {MERCHANT_NAME} · Amount: ₹{price} · Lifetime access after admin verification
          </p>
        </div>

        <div className="qrpay-steps">
          <div
            className="qrpay-step"
            style={step === 1 ? { borderColor: "#3b82f6", color: "#bfdbfe" } : undefined}
          >
            1. Scan &amp; pay
          </div>
          <div
            className="qrpay-step"
            style={step === 2 ? { borderColor: "#3b82f6", color: "#bfdbfe" } : undefined}
          >
            2. Enter UTR / screenshot
          </div>
        </div>

        {step === 1 ? (
          <>
            <div className="qrpay-qr-frame">
              <img className="qrpay-qr-img" src={qrImage} alt="UPI QR code for payment" />
            </div>

            <div className="qrpay-upi-row">
              <code>{MERCHANT_UPI}</code>
              <button type="button" className="qrpay-copy-btn" onClick={handleCopyUpi}>
                {copied ? "Copied!" : "Copy UPI"}
              </button>
            </div>

            <div className="qrpay-header">
              <p>
                Scan → pay → enter UTR/screenshot. Send exactly ₹{price} to {MERCHANT_NAME} using
                any UPI app, then confirm below with the UTR number or a payment screenshot.
                <br />
                Payment confirmation/screenshot bhi is email par bhejein: <strong>{ADMIN_EMAIL}</strong>{" "}
                (phone: <strong>{ADMIN_PHONE}</strong>).
              </p>
            </div>

            <button type="button" className="qrpay-submit" onClick={() => setStep(2)}>
              I have paid
            </button>
          </>
        ) : (
          <form className="qrpay-form" onSubmit={handleSubmit}>
            <label>
              Email
              <input
                className="qrpay-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Name
              <input
                className="qrpay-input"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                required
              />
            </label>

            <label>
              UTR / UPI reference number (required)
              <input
                className="qrpay-input"
                type="text"
                value={upiRef}
                onChange={(event) => setUpiRef(event.target.value)}
                placeholder="e.g. 412345678901"
                required
              />
            </label>

            <label>
              Screenshot proof (optional, images only, max 5MB)
              <input
                className="qrpay-file"
                type="file"
                accept="image/*"
                onChange={(event) => setProof(event.target.files?.[0] || null)}
              />
            </label>

            <label>
              Note (optional)
              <input
                className="qrpay-input"
                type="text"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Anything we should know"
              />
            </label>

            <button type="submit" className="qrpay-submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit for verification"}
            </button>
          </form>
        )}

        {status !== "none" && (
          <div className={statusClass} role="status">
            {status === "pending" && (
              <>
                <strong>Payment submitted — pending admin verification.</strong>
                <br />
                We check every 8 seconds. Do not close this window; your course unlocks only after
                an admin approves the payment.
                <br />
                Proof yahan bhejein: {statusInfo?.reviewEmail || ADMIN_EMAIL},{" "}
                {statusInfo?.reviewContact || ADMIN_PHONE}.
              </>
            )}
            {status === "approved" && (
              <>
                <strong>Payment approved! Course unlocked.</strong>
                {onSuccess && <span> Your access is now active.</span>}
                {statusInfo?.accessId && (
                  <div style={{ marginTop: 12, padding: 12, border: "1px solid #15803d", borderRadius: 9, background: "#0b2116" }}>
                    <strong>Save your Course Access ID:</strong>
                    <code style={{ display: "block", margin: "8px 0", color: "#fff", overflowWrap: "anywhere" }}>
                      {statusInfo.accessId}
                    </code>
                    <span>Use it with {email.trim().toLowerCase()} to reopen this course.</span>
                    <button
                      type="button"
                      className="qrpay-copy-btn"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(statusInfo.accessId);
                          setAccessCopyMessage("Access ID copied.");
                        } catch {
                          setAccessCopyMessage("Copy failed. Select and copy the ID.");
                        }
                      }}
                    >
                      Copy Access ID
                    </button>
                    {accessCopyMessage && <div style={{ marginTop: 6 }}>{accessCopyMessage}</div>}
                  </div>
                )}
              </>
            )}
            {status === "rejected" && (
              <>
                <strong>Payment was rejected.</strong>
                <br />
                {statusInfo?.reviewNote || "The submitted proof could not be verified."}
                <br />
                Submit a new UTR / screenshot to try again.
              </>
            )}
            {statusInfo?.upiRef && (
              <div style={{ marginTop: 6, opacity: 0.85 }}>UTR: {statusInfo.upiRef}</div>
            )}
            {statusInfo?.submittedAt && (
              <div style={{ opacity: 0.85 }}>
                Submitted: {new Date(statusInfo.submittedAt).toLocaleString()}
              </div>
            )}
            {statusInfo?.reviewedAt && (
              <div style={{ opacity: 0.85 }}>
                Reviewed: {new Date(statusInfo.reviewedAt).toLocaleString()}
              </div>
            )}
          </div>
        )}

        {error && <div className="qrpay-error">{error}</div>}

        {isAdmin && (
          <div className="qrpay-admin-panel">
            <h3 style={{ margin: "0 0 10px", fontSize: 14, color: "#bfdbfe" }}>
              Admin panel · {ADMIN_EMAIL} · {ADMIN_PHONE}
            </h3>
            <button type="button" className="qrpay-copy-btn" onClick={loadPending} disabled={adminBusy}>
              {adminBusy ? "Loading…" : "Admin: review pending"}
            </button>

            {adminOpen && (
              <>
                <input
                  className="qrpay-input"
                  type="text"
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  placeholder="Review note (optional, sent on rejection)"
                  style={{ marginTop: 10 }}
                />

                {pending.length === 0 ? (
                  <p style={{ fontSize: 12, color: "#94a3b8" }}>No pending QR payments.</p>
                ) : (
                  pending.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        marginTop: 10,
                        padding: 10,
                        border: "1px solid #2b3a57",
                        borderRadius: 9,
                        fontSize: 12,
                      }}
                    >
                      <div>
                        <strong>{item.name || item.email}</strong> · ₹{item.amount} ·{" "}
                        {item.courseId}
                      </div>
                      <div style={{ color: "#94a3b8" }}>UTR: {item.upiRef || "—"}</div>
                      <div style={{ color: "#94a3b8" }}>
                        Submitted: {item.submittedAt ? new Date(item.submittedAt).toLocaleString() : "—"}
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                        <button
                          type="button"
                          className="qrpay-submit"
                          style={{ width: "auto", padding: "7px 12px" }}
                          onClick={() => reviewPayment(item, true)}
                          disabled={adminBusy}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="qrpay-copy-btn"
                          onClick={() => reviewPayment(item, false)}
                          disabled={adminBusy}
                        >
                          Reject
                        </button>
                        {item.proofPath && (
                          <a
                            className="qrpay-proof-link"
                            href={`${API}/qr-payment/proof/${encodeURIComponent(item.id)}?token=${encodeURIComponent(token)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View proof
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
