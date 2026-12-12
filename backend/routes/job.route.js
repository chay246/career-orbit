
import express from "express";
import Job from "../jobs.model.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Recruiter: nayi job post kare
router.post("/", protect, async (req, res) => {
  try {
    if (req.user.role?.toLowerCase() !== "recruiter") {
      return res.status(403).json({
        message: "Only recruiters can post jobs",
      });
    }

    const {
      title,
      company,
      location,
      jobType,
      salary,
      description,
      requirements,
    } = req.body;

    if (!title || !company || !location || !description) {
      return res.status(400).json({
        message: "Title, company, location and description are required",
      });
    }

    const job = await Job.create({
      title,
      company,
      location,
      jobType,
      salary,
      description,
      requirements,
      recruiterId: req.user._id || req.user.id,
    });

    res.status(201).json({
      message: "Job posted successfully",
      job,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Students: saari active jobs dekhein
router.get("/", async (req, res) => {
  try {
    const jobs = await Job.find({ status: "active" })
      .sort({ createdAt: -1 });

    res.status(200).json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Ek job ki details
router.get("/:id", async (req, res) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      status: "active",
    });

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.status(200).json(job);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
