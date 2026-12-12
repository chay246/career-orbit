const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const COURSE_PRICES = Object.freeze({
  nodejs: 1,
  react: 1,
  javascript: 1,
  "system-design": 1,
  dsa: 1,
  "premium-jobs": 10,
});

const JWT_SECRET =
  process.env.JWT_SECRET || "hirehub-dev-secret-change-this";

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function accessKey() {
  return crypto
    .createHash("sha256")
    .update(
      process.env.COURSE_ACCESS_SECRET ||
        process.env.JWT_SECRET ||
        "hirehub-dev-secret-change-this"
    )
    .digest();
}

function hashAccessId(accessId) {
  return crypto
    .createHash("sha256")
    .update(String(accessId || "").trim().toUpperCase())
    .digest("hex");
}

function encryptAccessId(accessId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", accessKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(accessId, "utf8"),
    cipher.final(),
  ]);
  return [
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex"),
  ].join(".");
}

function decryptAccessId(encryptedValue) {
  const [ivHex, tagHex, contentHex] = String(encryptedValue || "").split(".");
  if (!ivHex || !tagHex || !contentHex) {
    throw new Error("Stored course access ID is invalid.");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    accessKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(contentHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

function ensureCourseAccessId(purchase) {
  if (!purchase || purchase.status !== "paid") {
    throw new Error("Course access IDs can only be issued for paid purchases.");
  }

  if (purchase.accessIdEncrypted) {
    const existingId = decryptAccessId(purchase.accessIdEncrypted);
    if (!purchase.accessIdHash) {
      purchase.accessIdHash = hashAccessId(existingId);
    }
    return existingId;
  }

  const accessId = `CO-${crypto.randomBytes(16).toString("hex").toUpperCase()}`;
  purchase.accessIdHash = hashAccessId(accessId);
  purchase.accessIdEncrypted = encryptAccessId(accessId);
  purchase.accessIdIssuedAt = new Date().toISOString();
  return accessId;
}

function accessIdMatches(purchase, accessId) {
  if (!purchase?.accessIdHash || !accessId) return false;

  const received = Buffer.from(hashAccessId(accessId), "hex");
  const expected = Buffer.from(purchase.accessIdHash, "hex");
  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(received, expected)
  );
}

function createCourseAccessToken(purchase, email) {
  return jwt.sign(
    {
      type: "course_access",
      email: normalizeEmail(email),
      courseId: purchase.courseId,
      accessIdHash: purchase.accessIdHash,
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );
}

module.exports = {
  COURSE_PRICES,
  accessIdMatches,
  createCourseAccessToken,
  ensureCourseAccessId,
  normalizeEmail,
};
