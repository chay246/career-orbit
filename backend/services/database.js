const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

let state;
let collection;
let pendingWrite = Promise.resolve();
let writeError = null;
let localDbFile;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeDatabase(value, initialState) {
  const normalized = {
    ...clone(initialState),
    ...clone(value || {}),
  };
  for (const key of [
    "users",
    "jobs",
    "applications",
    "coursePurchases",
    "qrPayments",
    "resumeUploads",
    "mockInterviews",
  ]) {
    if (!Array.isArray(normalized[key])) normalized[key] = [];
  }
  if (
    !normalized.profiles ||
    typeof normalized.profiles !== "object" ||
    Array.isArray(normalized.profiles)
  ) {
    normalized.profiles = {};
  }
  return normalized;
}

async function initializeDatabase(initialState) {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 15000,
    });
    collection = mongoose.connection.collection("careerorbit_state");
    const stored = await collection.findOne({ _id: "primary" });
    state = normalizeDatabase(stored?.data, initialState);
    if (!stored) {
      await collection.insertOne({
        _id: "primary",
        data: state,
        updatedAt: new Date(),
      });
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI is required in production.");
  }

  localDbFile =
    process.env.DB_FILE || path.join(__dirname, "..", "data", "db.json");
  fs.mkdirSync(path.dirname(localDbFile), { recursive: true });

  if (fs.existsSync(localDbFile)) {
    state = normalizeDatabase(
      JSON.parse(fs.readFileSync(localDbFile, "utf8")),
      initialState
    );
  } else {
    state = normalizeDatabase(initialState, initialState);
    fs.writeFileSync(localDbFile, JSON.stringify(state, null, 2));
  }
}

function readDB() {
  if (!state) {
    throw new Error("Database has not been initialized.");
  }
  if (writeError) {
    throw new Error("Database persistence is unavailable.");
  }
  return clone(state);
}

function writeDB(nextState) {
  if (!state) {
    throw new Error("Database has not been initialized.");
  }

  const snapshot = normalizeDatabase(nextState, state);
  if (Buffer.byteLength(JSON.stringify(snapshot), "utf8") >= 15 * 1024 * 1024) {
    throw new Error("Application data has exceeded the MongoDB document limit.");
  }
  state = snapshot;

  if (!collection) {
    fs.writeFileSync(localDbFile, JSON.stringify(state, null, 2));
    return Promise.resolve();
  }

  pendingWrite = pendingWrite
    .catch(() => {})
    .then(() =>
      collection.replaceOne(
        { _id: "primary" },
        { _id: "primary", data: snapshot, updatedAt: new Date() },
        { upsert: true }
      )
    );
  pendingWrite.catch((error) => {
    writeError = error;
  });
  return pendingWrite;
}

async function flushPendingWrites() {
  await pendingWrite;
  if (writeError) {
    throw writeError;
  }
}

module.exports = {
  flushPendingWrites,
  initializeDatabase,
  readDB,
  writeDB,
};
