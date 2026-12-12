
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {
  flushPendingWrites,
  initializeDatabase,
  readDB,
  writeDB,
} = require("./services/database");
const { openUpload, storeUpload } = require("./services/uploadStorage");

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET =
  process.env.JWT_SECRET || "hirehub-dev-secret-change-this";

// __dirname support
const uploadDir =
  process.env.UPLOADS_DIR || path.join(__dirname, "uploads");
if (!process.env.MONGODB_URI) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware
const allowedOrigin = process.env.FRONTEND_ORIGIN;
app.use(
  cors({
    origin: allowedOrigin ? allowedOrigin.split(",").map((item) => item.trim()) : true,
  })
);
app.use(express.json());
app.use((req, res, next) => {
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    flushPendingWrites()
      .then(() => sendJson(body))
      .catch((error) => {
        console.error("Database persistence error:", error.message);
        if (!res.headersSent) {
          res.status(503);
          sendJson({ message: "The service could not save this request." });
        }
      });
    return res;
  };
  next();
});
const paymentRoutes = require("./routes/payment");
const courseRoutes = require("./routes/course");
const aiRoutes = require("./routes/ai");
const geminiRoutes = require("./routes/gemini");
const chatbotRoutes = require("./routes/chatbot");
const mockInterviewRoutes = require("./routes/mockInterview");
const qrPaymentRoutes = require("./routes/qrPayment");

// Existing app.use(express.json()) ke baad:
app.use("/api/payment", paymentRoutes);
app.use("/api/qr-payment", qrPaymentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/ai", geminiRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/mock-interview", mockInterviewRoutes);

app.get("/api/health", (req, res) => {
  try {
    readDB();
    return res.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    return res.status(503).json({ status: "unavailable" });
  }
});

// Decode the logged-in user from the Authorization header (invalid token = guest).
function getRequestUser(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

// A job is premium when it is explicitly flagged or matched by the legacy rule.
function isPremiumJob(job) {
  return (
    job?.premium === true ||
    String(job?.salary || "").toUpperCase().includes("LPA") ||
    String(job?.type || "").toLowerCase() === "full-time"
  );
}

// Only a paid Premium Jobs purchase grants channel access.
function hasPremiumAccess(db, decoded) {
  if (!decoded) return false;

  const purchases = db.coursePurchases || [];
  if (decoded.type === "course_access") {
    const email = String(decoded.email || "").trim().toLowerCase();
    return (
      decoded.courseId === "premium-jobs" &&
      purchases.some(
        (item) =>
          item.courseId === "premium-jobs" &&
          item.status === "paid" &&
          String(item.userEmail || item.email || "").trim().toLowerCase() === email &&
          item.accessIdHash === decoded.accessIdHash
      )
    );
  }

  const account = (db.users || []).find(
    (user) => String(user.id) === String(decoded.id)
  );
  const email = String(account?.contact || account?.email || "")
    .trim()
    .toLowerCase();

  const paid = purchases.some((item) => {
    if (item.courseId !== "premium-jobs" || item.status !== "paid") {
      return false;
    }
    if (String(item.userId) === String(decoded.id)) return true;
    const purchaseEmail = String(item.userEmail || item.email || "")
      .trim()
      .toLowerCase();
    return Boolean(email && purchaseEmail && purchaseEmail === email);
  });

  return paid;
}

// Subscription status check for premium jobs / VIP channel.
app.get("/api/subscription/status", (req, res) => {
  try {
    const db = readDB();
    const user = getRequestUser(req);
    const active = hasPremiumAccess(db, user);
    const account = active
      ? (db.users || []).find((item) => String(item.id) === String(user?.id))
      : null;

    res.json({
      active,
      loggedIn: Boolean(user),
      name: account?.name || null,
    });
  } catch (error) {
    console.error("Subscription status error:", error.message);
    res.status(503).json({ message: "Subscription status is unavailable." });
  }
});

// Premium channel jobs: job details are returned only after a verified payment.
app.get("/api/premium-jobs", (req, res) => {
  try {
    const db = readDB();
    const user = getRequestUser(req);
    const active = hasPremiumAccess(db, user);
    const jobs = (db.jobs || []).filter(
      (job) => job.status !== "closed" && isPremiumJob(job)
    );

    if (!active) {
      return res.json({ locked: true, active: false, count: jobs.length, jobs: [] });
    }

    return res.json({ locked: false, active: true, count: jobs.length, jobs });
  } catch (error) {
    console.error("Premium jobs error:", error.message);
    return res.status(500).json({ locked: true, active: false, count: 0, jobs: [] });
  }
});

// External jobs API
const externalJobsRouter = require("./routes/externalJobs");
app.use("/api/external-jobs", externalJobsRouter);

// Application statuses
const allowed = [
  "Applied",
  "Shortlisted",
  "Interview",
  "Selected",
  "Rejected",
];

// Initial demo jobs
const initialJobs = [
  {
    id: 1,
    title: "Full Stack Developer",
    company: "NovaTech",
    location: "Bengaluru",
    type: "Full Time",
    salary: "₹8–12 LPA",
    postedBy: "NovaTech Careers",
    postedDate: "2 days ago",
    skills: ["React", "Node.js", "MongoDB"],
    match: 92,
    recruiterId: null,
    description: "Work on modern full-stack applications.",
    requirements: "React, Node.js, MongoDB",
  },
  {
    id: 2,
    title: "Software Engineer Intern",
    company: "CodeCraft",
    location: "Kolkata",
    type: "Internship",
    salary: "₹20k–30k / month",
    postedBy: "CodeCraft Hiring Team",
    postedDate: "1 day ago",
    skills: ["Java", "Spring Boot", "MySQL"],
    match: 86,
    recruiterId: null,
    description: "Learn and contribute to software projects.",
    requirements: "Java, Spring Boot, MySQL",
  },
  {
    id: 3,
    title: "Frontend Developer",
    company: "PixelWorks",
    location: "Remote",
    type: "Full Time",
    salary: "₹6–10 LPA",
    postedBy: "PixelWorks Talent Team",
    postedDate: "3 days ago",
    skills: ["React", "JavaScript", "CSS"],
    match: 89,
    recruiterId: null,
    description: "Build responsive and accessible interfaces.",
    requirements: "React, JavaScript, CSS",
  },
  {
    id: 4,
    title: "Backend Developer",
    company: "DataLoop",
    location: "Hyderabad",
    type: "Full Time",
    salary: "₹7–11 LPA",
    postedBy: "DataLoop Recruitment",
    postedDate: "5 days ago",
    skills: ["Node.js", "Express", "MongoDB"],
    match: 81,
    recruiterId: null,
    description: "Develop and maintain backend services.",
    requirements: "Node.js, Express, MongoDB",
  },
];

const initialDatabase = {
  users: [],
  jobs: initialJobs,
  applications: [],
  profiles: {},
};

// OTP storage
const otpStore = new Map();

// Resume upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(req, file, cb) {
    const allowedFile = /\.(pdf|doc|docx)$/i.test(
      file.originalname
    );

    if (!allowedFile) {
      return cb(
        new Error("Only PDF, DOC and DOCX files are allowed.")
      );
    }

    cb(null, true);
  },
});

// Authentication middleware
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
      message: "Invalid or expired login. Please log in again.",
    });
  }
}

// Role authorization middleware
function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You are not allowed to perform this action.",
      });
    }

    next();
  };
}

// Remove password before sending user to frontend
function publicUser(user) {
  const { password, ...safeUser } = user;
  return safeUser;
}

// Create login token
function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    SECRET,
    { expiresIn: "7d" }
  );
}

// API health check
app.get("/", (req, res) => {
  res.json({
    message: "HireHub API running",
    status: "ok",
  });
});

// Generate and send OTP
app.post("/api/auth/send-otp", async (req, res) => {
  const { contact } = req.body;

  if (!contact) {
    return res.status(400).json({
      message: "Email or phone is required.",
    });
  }

  const normalized = String(contact).trim().toLowerCase();
  const isDevelopmentOtp =
    process.env.NODE_ENV !== "production" && process.env.DEV_OTP !== "false";
  if (!isDevelopmentOtp && !normalized.includes("@")) {
    return res.status(400).json({
      message: "Production verification currently requires an email address.",
    });
  }

  const db = readDB();

  if (db.users.some((user) => user.contact === normalized)) {
    return res.status(409).json({
      message: "Account already exists. Please log in.",
    });
  }

  const otp = isDevelopmentOtp
    ? "123456"
    : String(Math.floor(100000 + Math.random() * 900000));

  if (!isDevelopmentOtp) {
    if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
      return res.status(503).json({
        message: "Email verification is not configured yet.",
      });
    }

    try {
      await axios.post(
        "https://api.resend.com/emails",
        {
          from: process.env.EMAIL_FROM,
          to: [normalized],
          subject: "Your CareerOrbit verification code",
          text: `Your verification code is ${otp}. It expires in 5 minutes.`,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );
    } catch (error) {
      console.error("OTP email delivery failed:", error.message);
      return res.status(502).json({
        message: "Could not send the verification email. Please try again.",
      });
    }
  }

  otpStore.set(normalized, {
    otp,
    expires: Date.now() + 5 * 60 * 1000,
  });

  res.json({
    message: isDevelopmentOtp
      ? "Development OTP generated."
      : "Verification code sent.",
    devOtp: isDevelopmentOtp ? otp : undefined,
  });
});

// Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, contact, password, role, otp } = req.body;

    if (!name || !contact || !password || !otp) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters.",
      });
    }

    const normalized = String(contact).trim().toLowerCase();
    const db = readDB();

    if (db.users.some((user) => user.contact === normalized)) {
      return res.status(409).json({
        message: "Account already exists. Please log in.",
      });
    }

    const savedOtp = otpStore.get(normalized);

    if (
      !savedOtp ||
      savedOtp.expires < Date.now() ||
      savedOtp.otp !== String(otp)
    ) {
      return res.status(400).json({
        message: "Invalid or expired OTP.",
      });
    }

    const user = {
      id: Date.now(),
      name: String(name).trim(),
      contact: normalized,
      password: await bcrypt.hash(password, 10),
      role: role === "recruiter" ? "recruiter" : "candidate",
    };

    db.users.push(user);
    writeDB(db);
    otpStore.delete(normalized);

    res.status(201).json({
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Registration failed.",
    });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { contact, password } = req.body;

    if (!contact || !password) {
      return res.status(400).json({
        message: "Email/phone and password are required.",
      });
    }

    const normalized = String(contact).trim().toLowerCase();
    const db = readDB();

    let user = db.users.find(
      (item) => item.contact === normalized
    );

    // Auto-create account if user does not exist (easy login/signup)
    if (!user) {
      if (String(password).length < 6) {
        return res.status(400).json({
          message: "Password must be at least 6 characters.",
        });
      }
      user = {
        id: Date.now(),
        name: String(contact).trim(),
        contact: normalized,
        password: await bcrypt.hash(password, 10),
        role: "candidate",
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      writeDB(db);
    }

    if (!(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email/phone or password.",
      });
    }

    res.json({
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed.",
    });
  }
});

// Get logged-in user
app.get("/api/auth/me", auth, (req, res) => {
  const db = readDB();

  const user = db.users.find(
    (item) => item.id === req.user.id
  );

  if (!user) {
    return res.status(404).json({
      message: "User not found.",
    });
  }

  res.json({ user: publicUser(user) });
});

// Get all local jobs with filters
app.get("/api/jobs", (req, res) => {
  try {
    const db = readDB();
    const { search, type, location } = req.query;

    const result = db.jobs.filter((job) => {
      const query = String(search || "").toLowerCase();

      const jobText = [
        job.title,
        job.company,
        job.location,
        ...(Array.isArray(job.skills) ? job.skills : []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || jobText.includes(query);

      const matchesType =
        !type || type === "All" || job.type === type;

      const matchesLocation =
        !location ||
        location === "Anywhere in India" ||
        String(job.location || "")
          .toLowerCase()
          .includes(String(location).toLowerCase());

      return (
        job.status !== "closed" &&
        matchesSearch &&
        matchesType &&
        matchesLocation
      );
    });

    res.json({ jobs: result });
  } catch (error) {
    console.error("Fetch local jobs error:", error);

    res.status(500).json({
      message: "Could not fetch jobs.",
    });
  }
});

// Get one local job by ID
app.get("/api/jobs/:id", (req, res) => {
  try {
    const db = readDB();

    const job = db.jobs.find(
      (item) => String(item.id) === String(req.params.id)
    );

    if (!job || job.status === "closed") {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    res.json({ job });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch job.",
    });
  }
});

// Recruiter posts a job
app.post(
  "/api/jobs",
  auth,
  (req, res, next) => {
    // Check if user is recruiter, admin, or provided recruiter access code
    const authCode = req.headers["x-recruiter-code"] || req.body?.accessCode;
    const isRecruiterOrAdmin = req.user && (req.user.role === "recruiter" || req.user.role === "admin");
    const hasCode = authCode === "HIREHUB2026";

    if (isRecruiterOrAdmin || hasCode) {
      // Auto-promote user to recruiter role in database if needed
      const db = readDB();
      const u = db.users.find((user) => user.id === req.user.id);
      if (u && u.role !== "recruiter" && u.role !== "admin") {
        u.role = "recruiter";
        writeDB(db);
      }
      return next();
    }

    return allowRoles("recruiter", "admin")(req, res, next);
  },
  (req, res) => {
    try {
      const {
        title,
        company,
        location,
        salary,
        type,
        skills,
        requirements,
        description,
      } = req.body;

      if (!title || !company || !location || !salary || !type) {
        return res.status(400).json({
          message: "Please complete all required job fields.",
        });
      }

      const db = readDB();

      const recruiter = db.users.find(
        (user) => user.id === req.user.id
      );

      const job = {
        id: Date.now(),
        title: String(title).trim(),
        company: String(company).trim(),
        location: String(location).trim(),
        salary: String(salary).trim(),
        type: String(type).trim(),

        skills: Array.isArray(skills)
          ? skills
          : String(skills || "")
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean),

        requirements: requirements || "",
        description: description || "",
        experience: req.body.experience || "0-2 years",
        education: req.body.education || "Any Graduate",
        subject: req.body.subject || "",
        cgpa: req.body.cgpa || "",
        deadline: req.body.deadline || "",

        postedBy: recruiter?.name || company,
        postedDate: "Just now",
        createdAt: new Date().toISOString(),
        recruiterId: req.user.id,
        match: 95,
        status: "active",
        source: "local",
      };

      if (!Array.isArray(db.jobs)) {
        db.jobs = [];
      }
      db.jobs.unshift(job);
      writeDB(db);

      res.status(201).json({
        message: "Job published successfully! Now visible on Jobs page.",
        job,
      });
    } catch (error) {
      console.error("Post job error:", error);

      res.status(500).json({
        message: "Could not publish job.",
      });
    }
  }
);

// Recruiter gets their own jobs
app.get(
  "/api/recruiter/jobs",
  auth,
  allowRoles("recruiter"),
  (req, res) => {
    const db = readDB();

    const jobs = db.jobs
      .filter((job) => job.recruiterId === req.user.id)
      .map((job) => ({
        ...job,
        applicantsCount: db.applications.filter(
          (application) => application.jobId === job.id
        ).length,
      }));

    res.json({ jobs });
  }
);

// Recruiter closes a job posting
app.post(
  "/api/jobs/:id/close",
  auth,
  allowRoles("recruiter"),
  (req, res) => {
    try {
      const db = readDB();
      const job = db.jobs.find(
        (item) => String(item.id) === String(req.params.id)
      );

      if (!job) {
        return res.status(404).json({ message: "Job not found." });
      }

      if (String(job.recruiterId) !== String(req.user.id)) {
        return res.status(403).json({ message: "You cannot close this job." });
      }

      job.status = "closed";
      writeDB(db);

      res.json({ message: "Job closed successfully.", job });
    } catch (error) {
      console.error("Close job error:", error);
      res.status(500).json({ message: "Could not close job." });
    }
  }
);

// Candidate saves profile and CV
app.post(
  "/api/profile",
  auth,
  allowRoles("candidate"),
  upload.single("cv"),
  async (req, res) => {
    try {
      const db = readDB();
      const cvStorage = req.file
        ? await storeUpload(req.file, "resumes")
        : null;

      const profile = {
        education: {
          college: req.body.college || "",
          degree: req.body.degree || "",
          subject: req.body.subject || "",
          cgpa: req.body.cgpa || "",
          graduationYear: req.body.graduationYear || "",
        },
        skills: req.body.skills || "",
        experience: req.body.experience || "",
        projects: req.body.projects || "",
        cv: req.file?.originalname || null,
        cvStorage,
      };

      db.profiles[String(req.user.id)] = profile;
      writeDB(db);

      res.json({
        message: "Profile saved.",
        profile,
      });
    } catch (error) {
      console.error("Save profile error:", error);

      res.status(500).json({
        message: "Could not save profile.",
      });
    }
  }
);

// Candidate gets their profile
app.get(
  "/api/profile/me",
  auth,
  allowRoles("candidate"),
  (req, res) => {
    const db = readDB();

    res.json({
      profile: db.profiles[String(req.user.id)] || null,
    });
  }
);

// Candidate applies for a local job
app.post(
  "/api/applications",
  auth,
  upload.single("cv"),
  async (req, res) => {
    try {
      const db = readDB();

      const job = db.jobs.find(
        (item) => String(item.id) === String(req.body.jobId)
      );

      if (!job || job.status === "closed") {
        return res.status(404).json({
          message: "Job not found or no longer available.",
        });
      }

      const alreadyApplied = (db.applications || []).some(
        (application) =>
          String(application.jobId) === String(job.id) &&
          String(application.candidateId) === String(req.user.id)
      );

      if (alreadyApplied) {
        return res.status(409).json({
          message: "You have already applied to this job.",
        });
      }

      const profile = db.profiles?.[String(req.user.id)] || {};
      const candidate = db.users.find(
        (user) => user.id === req.user.id
      );

      const cv = req.file?.originalname || profile.cv || "resume_uploaded.pdf";
      const cvStorage = req.file
        ? await storeUpload(req.file, "resumes")
        : profile.cvStorage || null;

      const now = new Date().toISOString();
      const application = {
        id: Date.now(),
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        location: job.location || "Remote",
        salary: job.salary || "Competitive",
        type: job.type || "Full Time",
        recruiterId: job.recruiterId || null,
        candidateId: req.user.id,
        candidateName: candidate?.name || "Candidate",
        candidateContact: candidate?.contact || "",

        education: {
          college:
            req.body.college || profile.education?.college || "",
          degree:
            req.body.degree || profile.education?.degree || "",
          subject:
            req.body.subject || profile.education?.subject || "",
          cgpa: req.body.cgpa || profile.education?.cgpa || "",
          graduationYear:
            req.body.graduationYear ||
            profile.education?.graduationYear ||
            "",
        },

        cv,
        cvStorage,
        status: "Applied",
        appliedAt: now,
        createdAt: now,
      };

      if (!Array.isArray(db.applications)) {
        db.applications = [];
      }

      db.applications.unshift(application);
      writeDB(db);

      res.status(201).json({
        message: "Application submitted successfully! Track status in Dashboard.",
        application,
      });
    } catch (error) {
      console.error("Application error:", error);

      res.status(500).json({
        message: "Could not submit application.",
      });
    }
  }
);

// Candidate gets their applications (shows in Dashboard)
app.get(
  "/api/applications/me",
  auth,
  (req, res) => {
    const db = readDB();

    const candidate = db.users.find((u) => u.id === req.user.id);
    const candidateContact = candidate ? String(candidate.contact || "").trim().toLowerCase() : "";

    const applications = (db.applications || []).filter(
      (application) =>
        String(application.candidateId) === String(req.user.id) ||
        (candidateContact && String(application.candidateContact || "").trim().toLowerCase() === candidateContact)
    );

    res.json({ applications });
  }
);

// Recruiter gets applicants for their jobs
app.get(
  "/api/recruiter/applicants",
  auth,
  allowRoles("recruiter"),
  (req, res) => {
    const db = readDB();

    const applications = db.applications.filter(
      (application) => application.recruiterId === req.user.id
    );

    res.json({ applications });
  }
);

// Recruiter updates application status and interview schedule
app.patch(
  "/api/applications/:id/status",
  auth,
  allowRoles("recruiter"),
  (req, res) => {
    try {
      const {
        status,
        interviewDate,
        interviewTime,
        interviewMode,
        meetingLink,
        interviewNotes,
      } = req.body;

      if (!allowed.includes(status)) {
        return res.status(400).json({
          message: "Invalid application status.",
        });
      }

      if (
        status === "Interview" &&
        (!interviewDate || !interviewTime)
      ) {
        return res.status(400).json({
          message: "Interview date and time are required.",
        });
      }

      const db = readDB();

      const application = db.applications.find(
        (item) => String(item.id) === String(req.params.id)
      );

      if (!application) {
        return res.status(404).json({
          message: "Application not found.",
        });
      }

      if (
        String(application.recruiterId) !== String(req.user.id)
      ) {
        return res.status(403).json({
          message:
            "You cannot change this application's status.",
        });
      }

      application.status = status;
      application.updatedAt = new Date().toISOString();

      if (status === "Interview") {
        application.interview = {
          date: interviewDate,
          time: interviewTime,
          mode: interviewMode || "Online",
          meetingLink: meetingLink || "",
          notes: interviewNotes || "",
        };
      } else {
        application.interview = null;
      }

      writeDB(db);

      res.json({
        message: `Application marked ${status}.`,
        application,
      });
    } catch (error) {
      console.error("Update application error:", error);

      res.status(500).json({
        message: "Could not update application.",
      });
    }
  }
);

// Recruiter downloads a resume for their own job
app.get(
  "/api/applications/:id/resume",
  auth,
  allowRoles("recruiter", "admin"),
  (req, res) => {
    const db = readDB();

    const application = db.applications.find(
      (item) => String(item.id) === String(req.params.id)
    );

    if (!application || !application.cv) {
      return res.status(404).json({
        message: "Resume not found.",
      });
    }

    const job = db.jobs.find(
      (item) => String(item.id) === String(application.jobId)
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found.",
      });
    }

    if (
      req.user.role !== "admin" &&
      String(job.recruiterId) !== String(req.user.id)
    ) {
      return res.status(403).json({
        message: "You cannot access this resume.",
      });
    }

    if (application.cvStorage) {
      const stream = openUpload(application.cvStorage);
      res.setHeader(
        "Content-Type",
        application.cvStorage.contentType || "application/octet-stream"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${path.basename(application.cv).replace(/["\\]/g, "_")}"`
      );
      stream.on("error", (error) => {
        console.error("Resume stream error:", error.message);
        if (!res.headersSent) {
          res.status(404).json({ message: "Resume file is missing." });
        } else {
          res.destroy(error);
        }
      });
      return stream.pipe(res);
    }

    const resumePath = path.join(uploadDir, application.cv);

    if (!fs.existsSync(resumePath)) {
      return res.status(404).json({
        message: "Resume file is missing.",
      });
    }

    res.download(
      resumePath,
      `candidate-resume-${application.id}`
    );
  }
);

// Handle upload and request errors
app.use((err, req, res, next) => {
  console.error("Request error:", err.message);

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      message: "Upload failed. Maximum CV size is 5 MB.",
    });
  }

  res.status(400).json({
    message: err.message || "Request failed.",
  });
});

// Start accepting traffic only after durable storage is ready.
initializeDatabase(initialDatabase)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CareerOrbit API listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database startup failed:", error.message);
    process.exitCode = 1;
  });
