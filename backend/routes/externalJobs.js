
const express = require("express");

const router = express.Router();

// Normalize a job from any external source into a common shape
function normalizeJob(raw, source) {
  return {
    id: raw.guid || raw.id || raw.url || String(Date.now()) + Math.random(),
    title: raw.title || raw.position || "Untitled Job",
    company: raw.companyName || raw.company || "Company not listed",
    location:
      (raw.locationRestrictions &&
        Array.isArray(raw.locationRestrictions) &&
        raw.locationRestrictions.map((loc) => loc.name).join(", ")) ||
      raw.location ||
      "Remote",
    type: raw.employmentType || raw.jobType || "Full Time",
    description:
      raw.excerpt ||
      raw.description ||
      raw.summary ||
      "",
    logo: raw.companyLogo || "",
    publisher: source,
    applicationUrl: raw.applicationLink || raw.url || "",
    postedAt: raw.pubDate || raw.date || "",
    source: "external",
    tags: raw.tags || [],
    salary: raw.salary || "Competitive",
    experience: raw.experience || "Not specified",
    education: raw.education || "Any Graduate",
    field: raw.field || raw.category || "",
  };
}

// Fetch from Himalayas API
async function fetchHimalayas(params = {}) {
  const url = new URL("https://himalayas.app/jobs/api");
  url.searchParams.set("limit", "50");
  if (params.search) url.searchParams.set("search", params.search);
  if (params.location) url.searchParams.set("location", params.location);
  if (params.type) url.searchParams.set("type", params.type);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Himalayas API status: ${response.status}`);
  }
  const data = await response.json();
  return (data.jobs || []).map((job) => normalizeJob(job, "Himalayas"));
}

// Fetch from Remote OK API
async function fetchRemoteOK(params = {}) {
  const response = await fetch("https://remoteok.com/api");
  if (!response.ok) {
    throw new Error(`Remote OK API status: ${response.status}`);
  }
  const data = await response.json();
  // Remote OK returns [metadata, ...jobs]
  const jobs = Array.isArray(data) ? data.slice(1) : [];
  return jobs
    .filter((job) => job && job.position)
    .map((job) => {
      const tags = Array.isArray(job.tags) ? job.tags : [];
      const searchText = params.search ? params.search.toLowerCase() : "";
      if (searchText) {
        const haystack = [
          job.position,
          job.company,
          job.location,
          ...tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(searchText)) return null;
      }
      return normalizeJob(
        {
          title: job.position,
          company: job.company,
          location: job.location || "Remote",
          type: "Full Time",
          description: job.description || "",
          tags,
          salary: job.salary || "Competitive",
        },
        "Remote OK"
      );
    })
    .filter(Boolean);
}

// GET /api/external-jobs - supports search, location, type, field, source filters
router.get("/", async (req, res) => {
  try {
    const {
      search,
      location,
      type,
      field,
      source,
      limit = "100",
    } = req.query;

    const params = {
      search: search || undefined,
      location: location || undefined,
      type: type || undefined,
    };

    const sourcesToFetch = [];
    if (!source || source === "himalayas") sourcesToFetch.push("himalayas");
    if (!source || source === "remoteok") sourcesToFetch.push("remoteok");

    const fetchPromises = sourcesToFetch.map((src) => {
      if (src === "himalayas") return fetchHimalayas(params);
      if (src === "remoteok") return fetchRemoteOK(params);
      return Promise.resolve([]);
    });

    const results = await Promise.allSettled(fetchPromises);

    let allJobs = [];
    results.forEach((result, idx) => {
      if (result.status === "fulfilled") {
        allJobs = allJobs.concat(result.value);
      } else {
        console.error(`External source ${sourcesToFetch[idx]} error:`, result.reason.message);
      }
    });

    // Apply client-side filters for field and type
    let filtered = allJobs;

    if (field) {
      const f = String(field).toLowerCase();
      filtered = filtered.filter(
        (job) =>
          String(job.field || "").toLowerCase().includes(f) ||
          String(job.title || "").toLowerCase().includes(f) ||
          String(job.description || "").toLowerCase().includes(f) ||
          (Array.isArray(job.tags) &&
            job.tags.some((t) => String(t).toLowerCase().includes(f)))
      );
    }

    if (type && type !== "All") {
      const t = String(type).toLowerCase().replace(/[-_\s]/g, "");
      filtered = filtered.filter((job) => {
        const jt = String(job.type || "").toLowerCase().replace(/[-_\s]/g, "");
        if (type === "Internship")
          return jt === "internship" || jt === "intern";
        if (type === "Remote") return jt === "remote" || job.source === "external";
        return jt === t;
      });
    }

    if (location) {
      const loc = String(location).toLowerCase();
      filtered = filtered.filter(
        (job) =>
          String(job.location || "").toLowerCase().includes(loc) ||
          job.location === "Remote"
      );
    }

    // Deduplicate by title + company
    const seen = new Set();
    const uniqueJobs = [];
    for (const job of filtered) {
      const key = `${job.title.toLowerCase()}|${job.company.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueJobs.push(job);
    }

    const maxLimit = Math.min(parseInt(limit, 10) || 100, 200);
    const finalJobs = uniqueJobs.slice(0, maxLimit);

    res.json({
      count: finalJobs.length,
      total: uniqueJobs.length,
      jobs: finalJobs,
      sources: sourcesToFetch,
    });
  } catch (error) {
    console.error("External jobs error:", error.message);
    res.status(502).json({
      message: "External jobs fetch nahi hui.",
      jobs: [],
      count: 0,
      total: 0,
    });
  }
});

// GET /api/external-jobs/fields - list available job fields/categories
router.get("/fields", (req, res) => {
  res.json({
    fields: [
      { key: "software", label: "Software & IT" },
      { key: "data", label: "Data & Analytics" },
      { key: "design", label: "Design & Creative" },
      { key: "marketing", label: "Marketing" },
      { key: "sales", label: "Sales & Business Dev" },
      { key: "finance", label: "Finance" },
      { key: "hr", label: "Human Resources" },
      { key: "product", label: "Product Management" },
      { key: "engineering", label: "Engineering" },
      { key: "teaching", label: "Teaching & Education" },
    ],
  });
});

module.exports = router;
