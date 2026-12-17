import React, { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../config/api";

/**
 * RazorpayCheckout - Official Razorpay Orders API + Standard Checkout + Server-Side HMAC Verification.
 * Supports UPI (QR / Intent / UPI ID), Cards, Netbanking & Wallets via Razorpay Checkout.
 * Course access is granted ONLY after backend signature + Razorpay capture verification.
 */
export default function RazorpayCheckout({ course, onSuccess, onClose }) {
  const [phase, setPhase] = useState("ready"); // ready | processing | verifying | success | failed | cancelled
  const [error, setError] = useState("");
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [isEmailLocked, setIsEmailLocked] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [paidAmount, setPaidAmount] = useState(course?.price || 0);
  const [isTestMode, setIsTestMode] = useState(true);
  const [copyMessage, setCopyMessage] = useState("");
  const [loggedIn, setLoggedIn] = useState(
    Boolean(localStorage.getItem("hirehub_token"))
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem("hirehub_user");
      if (stored) {
        const user = JSON.parse(stored);
        if (user.name) setName(user.name);
        const contact = String(user.contact || "").trim().toLowerCase();
        const accountEmail = contact.includes("@")
          ? contact
          : String(user.email || "").trim().toLowerCase();
        if (accountEmail.includes("@")) {
          setEmail(accountEmail);
          setIsEmailLocked(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (window.Razorpay) {
      setRazorpayReady(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRazorpayReady(true);
    script.onerror = () => setRazorpayReady(false);
    document.body.appendChild(script);
  }, []);

  const applyVerifiedPurchase = (data) => {
    if (data.accessEmail) setEmail(data.accessEmail);
    if (data.orderId) setOrderId(data.orderId);
    if (data.transactionId) setTransactionId(data.transactionId);
    if (data.amount) setPaidAmount(data.amount);
    setAccessToken(data.accessToken || data.accessId || "");
    setError("");
    setPhase("success");
  };

  const handleCheckOrderStatus = async () => {
    const token = localStorage.getItem("hirehub_token");
    if (!token || !orderId) return;

    setPhase("verifying");
    setError("");
    try {
      const res = await axios.get(`${API}/payments/status/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data?.paid) {
        applyVerifiedPurchase({
          orderId: res.data.orderId,
          transactionId: res.data.paymentId,
          amount: res.data.amount,
          accessToken: res.data.accessToken,
          accessEmail: res.data.accessEmail,
        });
      } else {
        setPhase("failed");
        setError(
          res.data?.failureReason ||
            `Current order status is "${res.data?.status || "pending"}". Complete payment or retry below.`
        );
      }
    } catch (err) {
      setPhase("failed");
      setError(
        err.response?.data?.message ||
          "Could not check order status right now. Please retry."
      );
    }
  };

  const handleRazorpayPayment = async () => {
    setError("");

    const token = localStorage.getItem("hirehub_token");
    if (!token) {
      setError("Please log in to your CareerOrbit account before purchasing.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address for course access.");
      return;
    }

    if (!razorpayReady && !window.Razorpay) {
      setError("Razorpay Checkout script failed to load. Check your internet connection and retry.");
      return;
    }

    setPhase("processing");
    let checkoutOpened = false;

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const orderResponse = await axios.post(
        `${API}/payments/create-order`,
        { courseId: course.id, email: cleanEmail },
        config
      );

      if (orderResponse.data.alreadyOwned) {
        applyVerifiedPurchase({
          accessEmail: orderResponse.data.accessEmail,
          amount: course.price,
        });
        return;
      }

      const order = orderResponse.data;
      if (!order.order_id || !order.key) {
        throw new Error("Could not initialize Razorpay order.");
      }

      setOrderId(order.order_id);
      setPaidAmount(order.amountInr || course.price);
      setIsTestMode(Boolean(order.isTestMode));

      const options = {
        key: order.key || order.key_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "CareerOrbit",
        description: order.courseName || course.title,
        order_id: order.order_id,
        prefill: {
          name: name.trim() || cleanEmail.split("@")[0],
          email: cleanEmail,
        },
        config: {
          display: {
            blocks: {
              upi: {
                name: "Pay via UPI / QR",
                instruments: [{ method: "upi" }],
              },
              other: {
                name: "Cards, Netbanking & Wallets",
                instruments: [
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                ],
              },
            },
            sequence: ["block.upi", "block.other"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        notes: {
          courseId: course.id,
          platform: "CareerOrbit",
        },
        theme: {
          color: "#6366f1",
        },
        modal: {
          ondismiss: () => {
            setPhase("cancelled");
            setError(
              "Payment window was closed before completion. If money was deducted, click 'Check Order Status' or retry payment."
            );
          },
        },
        handler: async (response) => {
          setPhase("verifying");
          try {
            const verifyResponse = await axios.post(
              `${API}/payments/verify`,
              {
                courseId: course.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              config
            );

            if (verifyResponse.data?.verified === true) {
              applyVerifiedPurchase(verifyResponse.data);
            } else {
              setPhase("failed");
              setError(
                verifyResponse.data?.message || "Backend payment verification failed."
              );
            }
          } catch (verifyError) {
            setPhase("failed");
            setError(
              verifyError.response?.data?.message ||
                "Server verification failed. Use 'Check Order Status' or contact support."
            );
          }
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", (result) => {
        setPhase("failed");
        setError(
          result?.error?.description ||
            "Payment failed or was declined. Please retry with another method."
        );
      });
      razorpay.open();
      checkoutOpened = true;
    } catch (errorData) {
      setPhase("failed");
      setError(
        errorData.response?.data?.message ||
          errorData.message ||
          "Could not start Razorpay checkout."
      );
    } finally {
      if (!checkoutOpened && phase === "processing") {
        setPhase("failed");
      }
    }
  };

  const copyToken = async () => {
    if (!accessToken) return;
    try {
      await navigator.clipboard.writeText(accessToken);
      setCopyMessage("Purchase Access Token copied.");
    } catch {
      setCopyMessage("Copy failed. Select and copy the token above.");
    }
  };

  const busy = phase === "processing" || phase === "verifying";

  return (
    <div className="payment-modal-backdrop" onClick={busy ? undefined : onClose}>
      <div
        className="payment-modal-container"
        style={{
          maxWidth: "560px",
          borderRadius: "20px",
          background: "#121124",
          border: "1px solid #3c3461",
          boxShadow: "0 25px 60px rgba(0, 0, 0, 0.7)",
          color: "#f8fafc",
          overflow: "hidden",
          position: "relative",
        }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {!busy && (
          <button
            className="payment-modal-close"
            onClick={onClose}
            aria-label="Close checkout"
            style={{
              position: "absolute",
              top: "16px",
              right: "18px",
              background: "#252140",
              border: "1px solid #4a3e79",
              color: "#cbd5e1",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              fontSize: "18px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 10,
            }}
          >
            ×
          </button>
        )}

        {phase === "verifying" ? (
          <div style={{ padding: "52px 32px", textAlign: "center" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                margin: "0 auto 18px",
                border: "4px solid #312b57",
                borderTopColor: "#38bdf8",
                borderRadius: "50%",
                animation: "spin 0.9s linear infinite",
              }}
            />
            <h2 style={{ fontSize: "20px", margin: "0 0 8px", color: "#fff" }}>
              Verifying Payment Securely...
            </h2>
            <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>
              Validating Razorpay HMAC-SHA256 signature, payment capture, and generating your unique purchase access token.
            </p>
          </div>
        ) : phase === "success" ? (
          <div style={{ padding: "40px 30px", textAlign: "center" }}>
            <div
              style={{
                width: "68px",
                height: "68px",
                background: "linear-gradient(135deg, #10b981, #059669)",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "34px",
                margin: "0 auto 18px",
                boxShadow: "0 10px 25px rgba(16, 185, 129, 0.4)",
              }}
            >
              ✓
            </div>
            <h2 style={{ fontSize: "24px", margin: "0 0 8px", color: "#fff" }}>
              Payment Verified & Course Unlocked!
            </h2>
            <p style={{ color: "#a7f3d0", fontSize: "14px", margin: "0 0 18px" }}>
              <strong>{course.title}</strong> (₹{paidAmount}) is permanently linked to{" "}
              <strong>{email}</strong>.
            </p>

            {(transactionId || orderId) && (
              <div
                style={{
                  textAlign: "left",
                  padding: "12px 16px",
                  borderRadius: "12px",
                  background: "#18162f",
                  border: "1px solid #332c59",
                  fontSize: "12px",
                  color: "#cbd5e1",
                  marginBottom: "14px",
                }}
              >
                {transactionId && (
                  <div>
                    <strong>Payment ID:</strong> <code>{transactionId}</code>
                  </div>
                )}
                {orderId && (
                  <div style={{ marginTop: "4px" }}>
                    <strong>Order ID:</strong> <code>{orderId}</code>
                  </div>
                )}
              </div>
            )}

            {accessToken && (
              <div
                style={{
                  padding: "16px",
                  margin: "14px 0 20px",
                  borderRadius: "12px",
                  background: "#18162f",
                  border: "1px solid #4f46e5",
                }}
              >
                <p
                  style={{
                    margin: "0 0 8px",
                    color: "#c4b5fd",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                >
                  UNIQUE PURCHASE ACCESS TOKEN (SHOWN ONCE — SAVE IT)
                </p>
                <code
                  style={{
                    display: "block",
                    color: "#fff",
                    fontSize: "14px",
                    fontWeight: 800,
                    letterSpacing: "0.7px",
                    overflowWrap: "anywhere",
                  }}
                >
                  {accessToken}
                </code>
                <p style={{ margin: "8px 0 0", color: "#94a3b8", fontSize: "11.5px" }}>
                  Only the cryptographic hash is stored in the database. Re-login anytime with{" "}
                  <strong>{email}</strong> for automatic access.
                </p>
                <button
                  type="button"
                  className="primary button"
                  onClick={copyToken}
                  style={{ marginTop: "12px" }}
                >
                  Copy Access Token
                </button>
                {copyMessage && (
                  <p role="status" style={{ margin: "8px 0 0", color: "#a7f3d0", fontSize: "12px" }}>
                    {copyMessage}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              className="primary button"
              onClick={() => {
                onSuccess(course.id, accessToken);
                onClose();
              }}
            >
              Open {course.title} →
            </button>
          </div>
        ) : (
          <div>
            <div
              style={{
                padding: "24px 28px 20px",
                background: "linear-gradient(135deg, #1e1b3d, #14132b)",
                borderBottom: "1px solid #2f2a52",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "14px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      background: "#0c2340",
                      color: "#38bdf8",
                      border: "1px solid #0284c7",
                      padding: "3px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "800",
                      letterSpacing: "0.5px",
                    }}
                  >
                    RAZORPAY
                  </span>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                    Official Orders &amp; Checkout
                  </span>
                </div>
                <span
                  style={{
                    background: "rgba(16, 185, 129, 0.15)",
                    color: "#34d399",
                    border: "1px solid #059669",
                    padding: "3px 10px",
                    borderRadius: "14px",
                    fontSize: "11px",
                    fontWeight: "700",
                  }}
                >
                  🔒 Server Verified
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <span
                  style={{
                    fontSize: "34px",
                    background: "#28234d",
                    padding: "10px",
                    borderRadius: "14px",
                    border: "1px solid #4f4482",
                  }}
                >
                  {course.icon || "🚀"}
                </span>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: "0 0 4px", fontSize: "19px", color: "#fff" }}>
                    {course.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8" }}>
                    {course.subtitle || "Interview Preparation"}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "11px", color: "#94a3b8", display: "block" }}>
                    Total
                  </span>
                  <strong
                    style={{
                      fontSize: "26px",
                      color: "#38bdf8",
                      fontWeight: "800",
                      display: "block",
                    }}
                  >
                    ₹{course.price}
                  </strong>
                </div>
              </div>
            </div>

            {error && (
              <div
                style={{
                  margin: "16px 24px 0",
                  padding: "12px 14px",
                  background: "#451a22",
                  border: "1px solid #dc2626",
                  color: "#fecaca",
                  borderRadius: "10px",
                  fontSize: "13px",
                }}
                role="alert"
              >
                <div>⚠️ {error}</div>
                {orderId && (phase === "failed" || phase === "cancelled") && (
                  <button
                    type="button"
                    onClick={handleCheckOrderStatus}
                    style={{
                      marginTop: "10px",
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid #fbbf24",
                      background: "rgba(245, 158, 11, 0.15)",
                      color: "#fde68a",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    🔄 Check Order Status ({orderId})
                  </button>
                )}
              </div>
            )}

            <div style={{ padding: "20px 28px 24px" }}>
              <div
                style={{
                  background: "#18162f",
                  border: "1px solid #3b3363",
                  borderRadius: "14px",
                  padding: "16px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "12px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      color: "#c4b5fd",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Account Entitlement Details
                  </span>
                  <span style={{ fontSize: "11px", color: "#10b981" }}>
                    ✓ Tied to Verified Email
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "11px",
                        color: "#94a3b8",
                        marginBottom: "4px",
                      }}
                    >
                      Your Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Parikshit"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        background: "#111022",
                        border: "1px solid #4a3e75",
                        borderRadius: "8px",
                        color: "#fff",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "11px",
                        color: "#94a3b8",
                        marginBottom: "4px",
                      }}
                    >
                      Verified Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      readOnly={isEmailLocked}
                      required
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        background: isEmailLocked ? "#17152e" : "#111022",
                        border: "1px solid #4a3e75",
                        borderRadius: "8px",
                        color: isEmailLocked ? "#c4b5fd" : "#fff",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                {!loggedIn && (
                  <p style={{ color: "#fca5a5", fontSize: "12px", margin: "12px 0 0" }}>
                    Please log in first before completing payment.
                  </p>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  fontSize: "12px",
                  color: "#94a3b8",
                  marginBottom: "14px",
                  flexWrap: "wrap",
                }}
              >
                <span>📱 UPI QR / UPI ID</span>
                <span>•</span>
                <span>💳 Cards</span>
                <span>•</span>
                <span>🏦 NetBanking</span>
                <span>•</span>
                <span>👛 Wallets</span>
              </div>

              {isTestMode && (
                <div
                  style={{
                    marginBottom: "14px",
                    padding: "11px 13px",
                    borderRadius: "10px",
                    background: "rgba(56, 189, 248, 0.09)",
                    border: "1px solid rgba(56, 189, 248, 0.3)",
                    fontSize: "11.5px",
                    color: "#bae6fd",
                    lineHeight: 1.5,
                  }}
                >
                  <div>
                    <strong>⚠️ Razorpay Test Mode Active (<code>rzp_test_...</code>):</strong>
                  </div>
                  <div style={{ marginTop: "4px" }}>
                    Do <strong>not</strong> scan the Test QR with real GPay/PhonePe (real UPI apps show <em>&ldquo;UPI ID is invalid&rdquo;</em> for Test Mode QRs).
                  </div>
                  <div style={{ marginTop: "4px" }}>
                    In Razorpay Checkout, select <strong>UPI → Enter UPI ID</strong> and use <code>success@razorpay</code> (or select <strong>Card / Netbanking → Success</strong>). Real phone QR scanning works in <strong>Live Mode (<code>rzp_live_...</code>)</strong>.
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleRazorpayPayment}
                disabled={busy}
                style={{
                  width: "100%",
                  padding: "14px 20px",
                  background: "linear-gradient(135deg, #0284c7, #4f46e5)",
                  border: "none",
                  borderRadius: "12px",
                  color: "#fff",
                  fontSize: "15px",
                  fontWeight: "800",
                  cursor: busy ? "not-allowed" : "pointer",
                  boxShadow: "0 6px 20px rgba(79, 70, 229, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                }}
              >
                <span>💳</span>
                <span>
                  {phase === "processing"
                    ? "Opening Razorpay Checkout..."
                    : phase === "failed" || phase === "cancelled"
                    ? `Retry Payment (₹${course.price})`
                    : `Pay ₹${course.price} via Razorpay`}
                </span>
                <span>→</span>
              </button>

              <div
                style={{
                  marginTop: "14px",
                  textAlign: "center",
                  fontSize: "11px",
                  color: "#64748b",
                }}
              >
                🔒 Course unlocks only after server-side Razorpay capture &amp; HMAC signature verification.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
