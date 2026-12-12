const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const {
  COURSE_PRICES,
  ensureCourseAccessId,
} = require("../services/courseAccess");

const router = express.Router();

const SECRET = process.env.JWT_SECRET || "hirehub-dev-secret-change-this";

const ADMIN_EMAIL = "parikshitnarayanji@gmail.com";
const ADMIN_PHONE = "7818953029";

const dbFile = path.join(__dirname, "..", "data", "db.json");
const uploadDir = path.join(__dirname, "..", "uploads", "qr-proofs");

fs.mkdirSync(uploadDir, { recursive: true });

function readDB() {
  const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));
  if (!Array.isArray(db.qrPayments)) db.qrPayments = [];
  if (!Array.isArray(db.coursePurchases)) db.coursePurchases = [];
  return db;
}

function writeDB(db) {
  fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
}

function cleanEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function cleanUpiRef(value) {
  return String(value || "").trim().toUpperCase();
}

function cleanAmount(value) {
  const parsed = Number(String(value == null ? "" : value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getToken(req) {
  const authorization = req.headers.authorization || "";
  const fromHeader = authorization.replace(/^Bearer\s+/i, "").trim();
  if (fromHeader) return fromHeader;
  // window.open cannot send headers, so allow ?token= for the proof link only.
  return String(req.query.token || "").trim();
}

// Admin-only guard used by /pending, /verify and /proof/:id
function adminAuth(req, res, next) {
  try {
    const token = getToken(req);
    if (!token) {
      return res.status(401).json({ message: "Admin login required." });
    }

    const user = jwt.verify(token, SECRET);
    // The project has no admin-role user yet, so the designated verification
    // email (provided by the owner) is also allowed to review QR payments.
    const db = readDB();
    const account = (db.users || []).find(
      (item) => String(item.id) === String(user.id)
    );
    const accountEmail = cleanEmail(account?.contact || account?.email);
    const isPaymentAdmin =
      String(user.role || "").toLowerCase() === "admin" ||
      accountEmail === ADMIN_EMAIL;

    if (!isPaymentAdmin) {
      return res.status(403).json({ message: "Only admins can review payments." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired login." });
  }
}

// Screenshot upload: images only, max 5MB, stored on disk under backend/uploads/qr-proofs
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const isImageMime = String(file.mimetype || "").startsWith("image/");
    const isImageName = /\.(jpe?g|png|webp|gif|heic|avif)$/i.test(file.originalname || "");
    if (!isImageMime || !isImageName) {
      return cb(new Error("Only image screenshots (JPG, PNG, WEBP, GIF) are allowed."));
    }
    cb(null, true);
  },
});

// Wrap multer so upload errors are returned as { message } JSON like the rest of this router.
function uploadProof(req, res, next) {
  upload.single("proof")(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Screenshot must be 5MB or smaller." });
      }
      return res.status(400).json({ message: error.message || "Invalid screenshot." });
    }
    next();
  });
}

// POST /api/qr-payment/submit
router.post("/submit", uploadProof, (req, res) => {
  try {
    const { courseId, name, upiRef, note, reviewEmail, reviewContact } = req.body || {};
    const email = cleanEmail(req.body && req.body.email);
    const amount = cleanAmount(req.body && req.body.amount);

    const normalizedCourseId = String(courseId || "").trim();
    const expectedAmount = Object.prototype.hasOwnProperty.call(
      COURSE_PRICES,
      normalizedCourseId
    )
      ? COURSE_PRICES[normalizedCourseId]
      : null;

    if (!expectedAmount) {
      return res.status(400).json({ message: "Course is required." });
    }
    if (!email || !email.includes("@")) {
      return res.status(400).json({ message: "A valid email is required." });
    }
    if (!String(name || "").trim()) {
      return res.status(400).json({ message: "Name is required." });
    }
    if (!String(upiRef || "").trim()) {
      return res.status(400).json({ message: "UPI reference / UTR number is required." });
    }
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "A valid payment amount is required." });
    }
    if (Math.round(amount * 100) !== Math.round(expectedAmount * 100)) {
      return res.status(400).json({
        message: "Payment amount does not match the selected course price.",
      });
    }

    const requestedReviewEmail = cleanEmail(reviewEmail);
    const finalReviewEmail = requestedReviewEmail.includes("@")
      ? requestedReviewEmail
      : ADMIN_EMAIL;
    const finalReviewContact = String(reviewContact || "").trim() || ADMIN_PHONE;

    const db = readDB();
    const submittedAt = new Date().toISOString();

    // One pending submission per email + course: resubmit updates it instead of creating a duplicate.
    let record = (db.qrPayments || []).find(
      (item) =>
        cleanEmail(item.email) === email &&
        String(item.courseId) === normalizedCourseId &&
        item.status === "pending"
    );

    let proofPath = record && record.proofPath ? record.proofPath : "";

    if (req.file) {
      const newPath = req.file.path;
      if (proofPath && path.resolve(proofPath) !== path.resolve(newPath)) {
        try {
          if (fs.existsSync(proofPath)) fs.unlinkSync(proofPath);
        } catch (cleanupError) {
          console.warn("Old QR proof cleanup skipped:", cleanupError.message);
        }
      }
      proofPath = newPath;
    }

    if (record) {
      record.name = String(name).trim();
      record.upiRef = String(upiRef).trim().toUpperCase();
      record.amount = amount;
      record.note = String(note || "").trim().slice(0, 1000);
      record.reviewEmail = finalReviewEmail;
      record.reviewContact = finalReviewContact;
      record.proofPath = proofPath;
      record.proofName = req.file ? req.file.originalname : record.proofName || "";
      record.submittedAt = submittedAt;
      record.status = "pending";
      record.reviewedAt = null;
      record.reviewNote = "";
    } else {
      let id = Date.now();
      while ((db.qrPayments || []).some((item) => String(item.id) === String(id))) {
        id += 1;
      }

      record = {
        id,
        courseId: normalizedCourseId,
        email,
        name: String(name).trim(),
        upiRef: String(upiRef).trim().toUpperCase(),
        amount,
        proofPath,
        proofName: req.file ? req.file.originalname : "",
        note: String(note || "").trim().slice(0, 1000),
        reviewEmail: finalReviewEmail,
        reviewContact: finalReviewContact,
        status: "pending",
        submittedAt,
        reviewedAt: null,
        reviewNote: "",
      };
      db.qrPayments.push(record);
    }

    writeDB(db);

    return res.json({
      success: true,
      paymentId: record.id,
      status: "pending",
      message: "Payment details submitted. Admin will verify your UTR and screenshot shortly.",
    });
  } catch (error) {
    console.error("QR payment submit error:", error.message);
    return res.status(500).json({ message: "Payment submission failed. Please try again." });
  }
});

// GET /api/qr-payment/status?email=...&courseId=...&upiRef=...
// Public but deliberately whitelisted: proofPath is never exposed here.
router.get("/status", (req, res) => {
  try {
    const email = cleanEmail(req.query.email);
    const courseId = String(req.query.courseId || "").trim();
    const suppliedUpiRef = cleanUpiRef(req.query.upiRef);

    if (!email || !courseId) {
      return res.json({ status: "none" });
    }

    const db = readDB();
    const matches = (db.qrPayments || []).filter(
      (item) =>
        cleanEmail(item.email) === email &&
        String(item.courseId) === String(courseId)
    );

    if (matches.length === 0) {
      return res.json({ status: "none" });
    }

    matches.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
    const latest = matches[0];

    const result = {
      status: latest.status || "pending",
      submittedAt: latest.submittedAt || null,
      upiRef: latest.upiRef || "",
      reviewedAt: latest.reviewedAt || null,
      reviewEmail: latest.reviewEmail || ADMIN_EMAIL,
      reviewContact: latest.reviewContact || ADMIN_PHONE,
      hasProof: Boolean(latest.proofPath),
    };

    // Needed by the modal to explain a rejection, but only a short admin note, never the proof path.
    if (result.status === "rejected") {
      result.reviewNote = latest.reviewNote || "Payment proof could not be verified.";
    }

    if (
      result.status === "approved" &&
      suppliedUpiRef &&
      suppliedUpiRef === cleanUpiRef(latest.upiRef)
    ) {
      const purchases = db.coursePurchases || [];
      const purchase =
        purchases.find(
          (item) =>
            item.status === "paid" &&
            String(item.courseId) === courseId &&
            cleanEmail(item.userEmail || item.email) === email &&
            String(item.qrPaymentId) === String(latest.id)
        ) ||
        purchases.find(
        (item) =>
          item.status === "paid" &&
          String(item.courseId) === courseId &&
          cleanEmail(item.userEmail || item.email) === email
        );

      if (purchase) {
        result.accessId = ensureCourseAccessId(purchase);
        writeDB(db);
      }
    }

    return res.json(result);
  } catch (error) {
    console.error("QR payment status error:", error.message);
    return res.status(500).json({ message: "Payment status could not be loaded." });
  }
});

// GET /api/qr-payment/pending (admin only)
router.get("/pending", adminAuth, (req, res) => {
  try {
    const db = readDB();
    const pending = (db.qrPayments || [])
      .filter((item) => item.status === "pending")
      .slice()
      .sort((a, b) => new Date(a.submittedAt || 0) - new Date(b.submittedAt || 0));

    return res.json({ success: true, payments: pending, count: pending.length });
  } catch (error) {
    console.error("QR payment pending error:", error.message);
    return res.status(500).json({ message: "Pending payments could not be loaded." });
  }
});

// POST /api/qr-payment/verify (admin only)
router.post("/verify", adminAuth, (req, res) => {
  try {
    const { paymentId, note } = req.body || {};
    const approve =
      req.body && (req.body.approve === true || req.body.approve === "true");

    if (!paymentId) {
      return res.status(400).json({ message: "Payment ID is required." });
    }

    const db = readDB();
    const record = (db.qrPayments || []).find(
      (item) => String(item.id) === String(paymentId)
    );

    if (!record) {
      return res.status(404).json({ message: "Payment record not found." });
    }

    const reviewedAt = new Date().toISOString();
    record.status = approve ? "approved" : "rejected";
    record.reviewedAt = reviewedAt;
    record.reviewNote = String(note || "").trim().slice(0, 1000);
    record.reviewedBy = req.user && req.user.id ? req.user.id : "admin";

    if (approve) {
      // Match db.json / course.js schema: those routes look at userEmail + status === "paid".
      const email = cleanEmail(record.email);
      const existingPaid = (db.coursePurchases || []).find(
        (item) =>
          item.status === "paid" &&
          cleanEmail(item.userEmail || item.email) === email &&
          String(item.courseId) === String(record.courseId)
      );

      if (!existingPaid) {
        const existingCreated = (db.coursePurchases || []).find(
          (item) =>
            item.status !== "paid" &&
            cleanEmail(item.userEmail || item.email) === email &&
            String(item.courseId) === String(record.courseId)
        );

        const purchaseData = {
          userEmail: email,
          email,
          userName: record.name || "",
          courseId: record.courseId,
          paymentMethod: "upi_qr",
          method: "upi_qr",
          amount: Number(record.amount) || 0,
          status: "paid",
          paidAt: reviewedAt,
          qrPaymentId: record.id,
        };

        if (existingCreated) {
          Object.assign(existingCreated, purchaseData, {
            paymentId: existingCreated.paymentId || `TXN_QR_${record.id}`,
          });
        } else {
          const user = (db.users || []).find(
            (u) => cleanEmail(u.contact || u.email) === email
          );
          db.coursePurchases.push({
            userId: user ? user.id : `qr_${email}`,
            orderId: `ORD_QR_${record.id}`,
            paymentId: `TXN_QR_${record.id}`,
            createdAt: reviewedAt,
            ...purchaseData,
          });
        }
      }

      const paidPurchase = (db.coursePurchases || []).find(
        (item) =>
          item.status === "paid" &&
          String(item.courseId) === String(record.courseId) &&
          cleanEmail(item.userEmail || item.email) === cleanEmail(record.email)
      );
      if (!paidPurchase) {
        throw new Error("Approved QR payment has no paid course record.");
      }
      ensureCourseAccessId(paidPurchase);
    }

    writeDB(db);

    return res.json({
      success: true,
      payment: record,
      message: approve
        ? "Payment approved. Course access unlocked."
        : "Payment rejected. Student has been notified.",
    });
  } catch (error) {
    console.error("QR payment verify error:", error.message);
    return res.status(500).json({ message: "Payment verification failed." });
  }
});

// GET /api/qr-payment/proof/:id (admin only)
router.get("/proof/:id", adminAuth, (req, res) => {
  try {
    const db = readDB();
    const record = (db.qrPayments || []).find(
      (item) => String(item.id) === String(req.params.id)
    );

    if (!record || !record.proofPath) {
      return res.status(404).json({ message: "Screenshot not found for this payment." });
    }

    const filePath = path.resolve(record.proofPath);
    const allowedRoot = path.resolve(uploadDir) + path.sep;

    // Do not let a tampered DB entry stream arbitrary files from disk.
    if (!filePath.startsWith(allowedRoot) || !fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Screenshot not found." });
    }

    const downloadName = record.proofName
      ? path.basename(record.proofName)
      : `qr-proof-${record.id}`;

    return res.download(filePath, downloadName);
  } catch (error) {
    console.error("QR proof download error:", error.message);
    return res.status(500).json({ message: "Screenshot could not be downloaded." });
  }
});

module.exports = router;
