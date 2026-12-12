
import express from "express";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Student applies for a job
router.post("/:jobId", protect, async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== "candidate") {
      return res.status(403).json({
        message: "Only students can apply for jobs",
      });
    }

    const job = await Job.findOne({
      _id: req.params.jobId,
      status: "active",
    });

    if (!job) {
      return res.status(404).json({
        message: "This job is no longer available",
      });
    }

    const studentId = req.user._id || req.user.id;

    const application = await Application.create({
      jobId: job._id,
      studentId,
      name: req.user.name || req.user.fullName,
      email: req.user.email,
      resume: req.body.resume || "",
      coverLetter: req.body.coverLetter || "",
    });

    res.status(201).json({
      message: "Application submitted successfully!",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already applied for this job",
      });
    }

    res.status(500).json({ message: error.message });
  }
});

export default router;
