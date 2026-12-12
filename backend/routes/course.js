const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const {
  accessIdMatches,
  createCourseAccessToken,
  normalizeEmail,
} = require("../services/courseAccess");

const router = express.Router();

const SECRET =
  process.env.JWT_SECRET || "hirehub-dev-secret-change-this";

const dbFile = path.join(__dirname, "..", "data", "db.json");

// Existing HireHub JWT authentication
function auth(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.replace(/^Bearer\s+/i, "");

    if (!token) {
      return res.status(401).json({
        message: "Please log in first.",
      });
    }

    req.user = jwt.verify(token, SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired login.",
    });
  }
}

// GET /api/courses/my-access
router.get("/my-access", auth, (req, res) => {
  try {
    const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));

    const purchases = Array.isArray(db.coursePurchases)
      ? db.coursePurchases
      : [];

    if (req.user.type === "course_access") {
      const email = normalizeEmail(req.user.email);
      const purchase = purchases.find(
        (item) =>
          item.status === "paid" &&
          String(item.courseId) === String(req.user.courseId) &&
          normalizeEmail(item.userEmail || item.email) === email &&
          item.accessIdHash === req.user.accessIdHash
      );

      if (!purchase) {
        return res.status(403).json({
          message: "This course access has expired or is no longer available.",
        });
      }

      return res.json({ courseIds: [purchase.courseId] });
    }

    const user = (db.users || []).find((u) => String(u.id) === String(req.user.id));
    const userContact = normalizeEmail(user?.contact || user?.email);

    const courseIds = purchases
      .filter((item) => {
        if (item.status !== "paid") return false;
        const matchesId = String(item.userId) === String(req.user.id);
        const matchesEmail =
          userContact &&
          normalizeEmail(item.userEmail || item.email) === userContact;
        return matchesId || matchesEmail;
      })
      .map((item) => item.courseId);

    const uniqueCourseIds = [...new Set(courseIds)];
    res.json({ courseIds: uniqueCourseIds });
  } catch (error) {
    console.error("Course access error:", error.message);

    res.status(500).json({
      message: "Purchased courses load nahi ho paaye.",
    });
  }
});

// POST /api/courses/access-login
router.post("/access-login", (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const accessId = String(req.body?.accessId || "").trim();

    if (!email.includes("@") || !accessId) {
      return res.status(400).json({
        message: "Enter the purchase email and course access ID.",
      });
    }

    const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));
    const purchases = Array.isArray(db.coursePurchases)
      ? db.coursePurchases
      : [];
    const purchase = purchases.find(
      (item) =>
        item.status === "paid" &&
        normalizeEmail(item.userEmail || item.email) === email &&
        accessIdMatches(item, accessId)
    );

    if (!purchase) {
      return res.status(401).json({
        message: "Email or course access ID is incorrect.",
      });
    }

    return res.json({
      success: true,
      accessToken: createCourseAccessToken(purchase, email),
      courseId: purchase.courseId,
    });
  } catch (error) {
    console.error("Course access login error:", error.message);
    return res.status(500).json({
      message: "Course access could not be verified.",
    });
  }
});

module.exports = router;
