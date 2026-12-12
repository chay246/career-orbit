const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const {
  COURSE_PRICES: coursePrices,
  ensureCourseAccessId,
  normalizeEmail,
} = require("../services/courseAccess");

const router = express.Router();

const SECRET =
  process.env.JWT_SECRET || "hirehub-dev-secret-change-this";

const dbFile = path.join(__dirname, "..", "data", "db.json");

// Razorpay instance
function getRazorpay() {
  if (
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    throw new Error("Razorpay API keys missing in .env");
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

// Read database
function readDB() {
  const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));

  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.coursePurchases)) {
    db.coursePurchases = [];
  }

  return db;
}

// Write database
function writeDB(db) {
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
}

// Authentication
function auth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.replace(/^Bearer\s+/i, "");

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in first."
      });
    }

    req.user = jwt.verify(token, SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired login."
    });
  }
}

// Quick checkout login/signup
router.post("/quick-auth", async (req, res) => {
  try {
    const { name, email, password, isLogin } = req.body;

    if (!email || !String(email).includes("@")) {
      return res.status(400).json({
        message: "Valid email is required."
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters."
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const db = readDB();

    let user = db.users.find(
      (u) =>
        String(u.contact || u.email || "")
          .trim()
          .toLowerCase() === cleanEmail
    );

    if (isLogin) {
      if (!user || !user.password) {
        return res.status(404).json({
          message: "Account not found. Please sign up."
        });
      }

      const valid = await bcrypt.compare(
        String(password),
        user.password
      );

      if (!valid) {
        return res.status(401).json({
          message: "Incorrect password."
        });
      }
    } else {
      if (user) {
        return res.status(409).json({
          message: "Account already exists. Please log in."
        });
      }

      user = {
        id: Date.now(),
        name: String(name || cleanEmail.split("@")[0]).trim(),
        contact: cleanEmail,
        password: await bcrypt.hash(String(password), 10),
        role: "candidate",
        createdAt: new Date().toISOString()
      };

      db.users.push(user);
      writeDB(db);
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      SECRET,
      { expiresIn: "7d" }
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        contact: user.contact,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Quick auth error:", error);

    res.status(500).json({
      message: "Authentication failed."
    });
  }
});

// Check purchase status for logged-in user
router.get("/status", auth, (req, res) => {
  try {
    const { courseId } = req.query;
    const db = readDB();

    const purchase = db.coursePurchases.find(
      (item) =>
        item.courseId === courseId &&
        item.status === "paid" &&
        String(item.userId) === String(req.user.id)
    );

    return res.json({
      paid: Boolean(purchase),
      courseId: courseId || null,
      transactionId: purchase?.paymentId || null,
      amount: purchase?.amount || null,
      paidAt: purchase?.paidAt || null
    });
  } catch (error) {
    console.error("Payment status error:", error);

    res.status(500).json({
      paid: false,
      message: "Could not check payment status."
    });
  }
});

// Create real Razorpay order
router.post("/create-order", auth, async (req, res) => {
  try {
    const courseId = String(req.body?.courseId || "").trim();
    const price = Object.prototype.hasOwnProperty.call(coursePrices, courseId)
      ? coursePrices[courseId]
      : null;

    if (!price) {
      return res.status(400).json({
        success: false,
        message: "Invalid course selected."
      });
    }

    const db = readDB();

    const user = db.users.find(
      (u) => String(u.id) === String(req.user.id)
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const accountContact = normalizeEmail(user.contact);
    const accountEmail = accountContact.includes("@")
      ? accountContact
      : normalizeEmail(user.email);
    const requestedEmail = normalizeEmail(req.body.email);
    if (
      accountEmail.includes("@") &&
      requestedEmail &&
      requestedEmail !== accountEmail
    ) {
      return res.status(400).json({
        success: false,
        message: "Use the email address registered to this account.",
      });
    }
    const userEmail = accountEmail.includes("@") ? accountEmail : requestedEmail;
    if (!userEmail.includes("@")) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address for course access.",
      });
    }
    const alreadyPaid = db.coursePurchases.find(
      (item) =>
        item.courseId === courseId &&
        item.status === "paid" &&
        (String(item.userId) === String(req.user.id) ||
          normalizeEmail(item.userEmail || item.email) === userEmail)
    );

    if (alreadyPaid) {
      const accessId = ensureCourseAccessId(alreadyPaid);
      writeDB(db);
      return res.json({
        success: true,
        alreadyOwned: true,
        accessId,
        accessEmail: normalizeEmail(alreadyPaid.userEmail || alreadyPaid.email),
        message: "You already own this course."
      });
    }

    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: Math.round(price * 100),
      currency: "INR",
      receipt: `co_${Date.now()}`,
      notes: {
        userId: String(req.user.id),
        courseId,
        userEmail,
      }
    });

    db.coursePurchases.push({
      userId: req.user.id,
      userEmail,
      userName: user.name || "",
      courseId,
      orderId: order.id,
      paymentId: "",
      amount: price,
      status: "created",
      createdAt: new Date().toISOString()
    });

    writeDB(db);

    return res.json({
      success: true,
      key: process.env.RAZORPAY_KEY_ID,
      key_id: process.env.RAZORPAY_KEY_ID,
      order_id: order.id,
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      courseId
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(500).json({
      success: false,
      message: "Could not create Razorpay order."
    });
  }
});

// Verify actual Razorpay payment
router.post("/verify", auth, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      courseId
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !courseId
    ) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: "Payment verification details are missing."
      });
    }

    const db = readDB();

    const purchase = db.coursePurchases.find(
      (item) =>
        item.orderId === razorpay_order_id &&
        item.courseId === courseId &&
        String(item.userId) === String(req.user.id)
    );

    if (!purchase) {
      return res.status(404).json({
        success: false,
        verified: false,
        message: "Order not found for this account."
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      throw new Error("Razorpay secret key missing.");
    }

    // Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const received = Buffer.from(razorpay_signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: "Invalid payment signature."
      });
    }

    // Fetch payment directly from Razorpay
    const razorpay = getRazorpay();

    const [order, payment] = await Promise.all([
      razorpay.orders.fetch(razorpay_order_id),
      razorpay.payments.fetch(razorpay_payment_id)
    ]);

    const expectedAmount = Math.round(
      coursePrices[courseId] * 100
    );

    if (
      payment.order_id !== razorpay_order_id ||
      order.id !== razorpay_order_id ||
      Number(payment.amount) !== expectedAmount ||
      Number(order.amount) !== expectedAmount ||
      payment.currency !== "INR" ||
      order.currency !== "INR" ||
      String(order.notes?.userId) !== String(req.user.id) ||
      order.notes?.courseId !== courseId ||
      (order.notes?.userEmail &&
        normalizeEmail(order.notes.userEmail) !==
          normalizeEmail(purchase.userEmail || purchase.email))
    ) {
      return res.status(400).json({
        success: false,
        verified: false,
        message: "Payment details do not match this order."
      });
    }

    // Only captured payments unlock the course
    if (payment.status !== "captured") {
      return res.status(400).json({
        success: false,
        verified: false,
        message: "Payment is not captured yet. Please try again."
      });
    }

    // Prevent duplicate processing and issue a reusable module-specific ID.
    let changed = false;

    if (purchase.status !== "paid") {
      purchase.paymentId = razorpay_payment_id;
      purchase.paymentMethod = payment.method || "razorpay";
      purchase.status = "paid";
      purchase.paidAt = new Date().toISOString();
      changed = true;
    }

    const hadAccessId = Boolean(
      purchase.accessIdEncrypted && purchase.accessIdHash
    );
    const accessId = ensureCourseAccessId(purchase);
    if (!hadAccessId) changed = true;

    if (changed) writeDB(db);

    return res.json({
      success: true,
      verified: true,
      paid: true,
      courseId,
      accessId,
      accessEmail: normalizeEmail(purchase.userEmail || purchase.email),
      transactionId: razorpay_payment_id,
      amount: coursePrices[courseId],
      message: "Payment verified. Course unlocked successfully."
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    res.status(500).json({
      success: false,
      verified: false,
      message: "Payment verification failed."
    });
  }
});

// Old fake payment methods disabled
router.post("/auto-verify", (req, res) => {
  res.status(410).json({
    success: false,
    verified: false,
    message: "Use Razorpay Checkout for payment verification."
  });
});

router.post("/process-method", (req, res) => {
  res.status(410).json({
    success: false,
    verified: false,
    message: "Use Razorpay Checkout for payment verification."
  });
});

router.post("/confirm-manual", (req, res) => {
  res.status(410).json({
    success: false,
    verified: false,
    message: "Manual payment details cannot unlock courses."
  });
});

module.exports = router;