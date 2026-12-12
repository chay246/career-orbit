import React, { useState, useEffect } from "react";
import axios from "axios";
import { API } from "../config/api";

/**
 * RazorpayCheckout - real Razorpay order + server-side signature verification.
 * Course access is granted by the backend only after a captured payment.
 */
export default function RazorpayCheckout({ course, onSuccess, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [accessId, setAccessId] = useState("");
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
        const contact = String(user.contact || "");
        const accountEmail = contact.includes("@") ? contact : user.email || "";
        if (String(accountEmail).includes("@")) setEmail(accountEmail);
      }
    } catch {
      // ignore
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

  const completePurchase = (responseData) => {
    if (!responseData?.accessId) {
      setError(
        "Payment is verified, but the Course Access ID could not be issued. Please retry from this account."
      );
      return;
    }

    if (responseData.accessEmail) setEmail(responseData.accessEmail);
    if (responseData?.token) {
      localStorage.setItem("hirehub_token", responseData.token);
      setLoggedIn(true);
    }
    if (responseData?.user) {
      localStorage.setItem("hirehub_user", JSON.stringify(responseData.user));
      window.dispatchEvent(new Event("authChange"));
    }

    setAccessId(responseData.accessId);
    setSuccess(true);
  };

  const handleRazorpayPayment = async () => {
    setError("");

    const token = localStorage.getItem("hirehub_token");
    if (!token) {
      setError("Purchase karne ke liye pehle login karo.");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Lifetime access ke liye valid email daalo.");
      return;
    }

    if (!razorpayReady && !window.Razorpay) {
      setError("Razorpay checkout load nahi hua. Internet check karke dobara try karo.");
      return;
    }

    setLoading(true);
    let checkoutOpened = false;

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const orderResponse = await axios.post(
        `${API}/payment/create-order`,
        { courseId: course.id, email: cleanEmail },
        config
      );

      if (orderResponse.data.alreadyOwned) {
        completePurchase(orderResponse.data);
        return;
      }

      const order = orderResponse.data;
      if (!order.order_id || !order.key) {
        throw new Error("Razorpay order create nahi hua.");
      }

      const options = {
        key: order.key || order.key_id,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "CareerOrbit",
        description: course.title,
        image: "https://cdn-icons-png.flaticon.com/512/9131/9131529.png",
        order_id: order.order_id,
        prefill: {
          name: name.trim() || cleanEmail.split("@")[0],
          email: cleanEmail,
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
            setLoading(false);
            setError("Payment window band ho gaya. Payment complete hone par hi course unlock hoga.");
          },
        },
        handler: async (response) => {
          try {
            const verifyResponse = await axios.post(
              `${API}/payment/verify`,
              {
                courseId: course.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              config
            );

            if (verifyResponse.data.verified === true) {
              completePurchase(verifyResponse.data);
            } else {
              setError(
                verifyResponse.data.message || "Payment verification failed."
              );
            }
          } catch (verifyError) {
            setError(
              verifyError.response?.data?.message ||
                "Payment verify nahi hua. Support se contact karo."
            );
          } finally {
            setLoading(false);
          }
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", (result) => {
        setLoading(false);
        setError(result.error?.description || "Payment was cancelled or failed.");
      });
      razorpay.open();
      checkoutOpened = true;
    } catch (errorData) {
      setError(
        errorData.response?.data?.message ||
          errorData.message ||
          "Payment start nahi hua."
      );
    } finally {
      if (!checkoutOpened) setLoading(false);
    }
  };

  const copyAccessId = async () => {
    try {
      await navigator.clipboard.writeText(accessId);
      setCopyMessage("Access ID copied.");
    } catch {
      setCopyMessage("Copy failed. Select and copy the ID above.");
    }
  };

  return (
    <div className="payment-modal-backdrop" onClick={onClose}>
      <div
        className="payment-modal-container"
        style={{
          maxWidth: "540px",
          borderRadius: "20px",
          background: "#121124",
          border: "1px solid #3c3461",
          boxShadow: "0 25px 60px rgba(0, 0, 0, 0.7)",
          color: "#f8fafc",
          overflow: "hidden",
        }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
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

        {success ? (
          <div style={{ padding: "48px 32px", textAlign: "center" }}>
            <div
              style={{
                width: "72px",
                height: "72px",
                background: "linear-gradient(135deg, #10b981, #059669)",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "36px",
                margin: "0 auto 20px",
                boxShadow: "0 10px 25px rgba(16, 185, 129, 0.4)",
              }}
            >
              ✓
            </div>
            <h2 style={{ fontSize: "24px", margin: "0 0 10px", color: "#fff" }}>
              Payment Verified!
            </h2>
            <p style={{ color: "#a7f3d0", fontSize: "15px", margin: "0 0 16px" }}>
              <strong>{course.title}</strong> is now unlocked with lifetime access.
            </p>
            <div style={{ padding: "16px", margin: "18px 0", borderRadius: "12px", background: "#18162f", border: "1px solid #3b3363" }}>
              <p style={{ margin: "0 0 8px", color: "#c4b5fd", fontSize: "12px", fontWeight: 700 }}>
                SAVE THIS COURSE ACCESS ID
              </p>
              <code style={{ display: "block", color: "#fff", fontSize: "16px", fontWeight: 800, letterSpacing: "1px", overflowWrap: "anywhere" }}>
                {accessId}
              </code>
              <p style={{ margin: "8px 0 0", color: "#94a3b8", fontSize: "12px" }}>
                Use it with {email || "your purchase email"} to reopen this module.
              </p>
              <button type="button" className="primary button" onClick={copyAccessId} style={{ marginTop: "12px" }}>
                Copy Access ID
              </button>
              {copyMessage && <p role="status" style={{ margin: "8px 0 0", color: "#a7f3d0", fontSize: "12px" }}>{copyMessage}</p>}
            </div>
            <button type="button" className="primary button" onClick={() => {
              onSuccess(course.id, accessId);
              onClose();
            }}>
              Continue to {course.title}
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
                      color: "#3399cc",
                      border: "1px solid #3399cc",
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
                    Secure Payment Gateway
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
                  🔒 256-Bit SSL
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <span
                  style={{
                    fontSize: "36px",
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
                  padding: "10px 14px",
                  background: "#451a22",
                  border: "1px solid #dc2626",
                  color: "#fecaca",
                  borderRadius: "10px",
                  fontSize: "13px",
                }}
                role="alert"
              >
                ⚠️ {error}
              </div>
            )}

            <div style={{ padding: "20px 28px 24px" }}>
              <div
                style={{
                  background: "#18162f",
                  border: "1px solid #3b3363",
                  borderRadius: "14px",
                  padding: "16px",
                  marginBottom: "20px",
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
                    Student Details
                  </span>
                  <span style={{ fontSize: "11px", color: "#10b981" }}>
                    ✓ Lifetime Access Bound to Account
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
                      Email Address *
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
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
                </div>

                {!loggedIn && (
                  <p style={{ color: "#fca5a5", fontSize: "12px", margin: "12px 0 0" }}>
                    Pehle login karo, phir payment verify hone par course unlock hoga.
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
                  marginBottom: "20px",
                  flexWrap: "wrap",
                }}
              >
                <span>💳 Debit / Credit Cards</span>
                <span>•</span>
                <span>📱 UPI / GPay / PhonePe</span>
                <span>•</span>
                <span>🏦 NetBanking</span>
                <span>•</span>
                <span>👛 Wallets</span>
              </div>

              <button
                type="button"
                onClick={handleRazorpayPayment}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "14px 20px",
                  background: "linear-gradient(135deg, #0284c7, #2563eb)",
                  border: "none",
                  borderRadius: "12px",
                  color: "#fff",
                  fontSize: "15px",
                  fontWeight: "800",
                  cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: "0 6px 20px rgba(2, 132, 199, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                }}
              >
                <span>💳</span>
                <span>
                  {loading ? "Processing Payment..." : `Pay ₹${course.price} via Razorpay`}
                </span>
                <span>→</span>
              </button>

              <div
                style={{
                  marginTop: "16px",
                  textAlign: "center",
                  fontSize: "11px",
                  color: "#64748b",
                }}
              >
                🔒 Payment sirf tab unlock hoga jab Razorpay par successfully capture aur verify ho.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
