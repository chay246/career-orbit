import { useEffect } from "react";
import { Link, matchPath, useLocation } from "react-router-dom";

const ROUTE_FLOWS = [
  {
    pattern: "/",
    title: "Home",
    prev: null,
    next: { to: "/jobs", label: "Explore Jobs" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/dashboard", label: "Dashboard" },
      { to: "/recruiter", label: "Recruiter Hub" },
    ],
  },
  {
    pattern: "/jobs",
    title: "Explore Jobs",
    prev: { to: "/", label: "Home" },
    next: { to: "/premium-jobs", label: "Premium Jobs" },
    connected: [
      { to: "/", label: "Home" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/mock-interview", label: "Mock Interview" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/jobs/:id/apply",
    title: "Apply for Job",
    prev: { to: "/jobs", label: "Explore Jobs" },
    next: { to: "/dashboard", label: "My Dashboard" },
    connected: [
      { to: "/jobs", label: "All Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/jobs/:id",
    title: "Job Details",
    prev: { to: "/jobs", label: "Explore Jobs" },
    next: { to: "/premium-jobs", label: "Premium Jobs" },
    connected: [
      { to: "/jobs", label: "All Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/premium-jobs",
    title: "Premium Jobs",
    prev: { to: "/jobs", label: "Explore Jobs" },
    next: { to: "/interview-prep", label: "Interview Prep" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/interview-prep-advanced", label: "Advanced Prep" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/interview-prep",
    title: "Interview Prep",
    prev: { to: "/premium-jobs", label: "Premium Jobs" },
    next: { to: "/interview-prep-advanced", label: "Advanced Prep" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/interview-prep-advanced", label: "Advanced Prep" },
      { to: "/mock-interview", label: "Mock Interview" },
      { to: "/resume-builder", label: "Resume Builder" },
    ],
  },
  {
    pattern: "/interview-prep-advanced",
    title: "Advanced Prep",
    prev: { to: "/interview-prep", label: "Interview Prep" },
    next: { to: "/resume-builder", label: "Resume Builder" },
    connected: [
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/mock-interview", label: "Mock Interview" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/jobs", label: "Explore Jobs" },
    ],
  },
  {
    pattern: "/resume-builder",
    title: "Resume Builder",
    prev: { to: "/interview-prep-advanced", label: "Advanced Prep" },
    next: { to: "/mock-interview", label: "Mock Interview" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/mock-interview", label: "Mock Interview" },
      { to: "/dashboard", label: "Dashboard" },
      { to: "/onboarding", label: "Profile" },
    ],
  },
  {
    pattern: "/mock-interview",
    title: "Mock Interview",
    prev: { to: "/resume-builder", label: "Resume Builder" },
    next: { to: "/dashboard", label: "My Dashboard" },
    connected: [
      { to: "/interview-prep", label: "Interview Prep" },
      { to: "/interview-prep-advanced", label: "Advanced Prep" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/dashboard",
    title: "My Dashboard",
    prev: { to: "/mock-interview", label: "Mock Interview" },
    next: { to: "/jobs", label: "Explore Jobs" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/onboarding", label: "Update Profile" },
      { to: "/interview-prep-advanced", label: "Advanced Prep" },
    ],
  },
  {
    pattern: "/onboarding",
    title: "Build Profile",
    prev: { to: "/", label: "Home" },
    next: { to: "/jobs", label: "Explore Jobs" },
    connected: [
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
      { to: "/resume-builder", label: "Resume Builder" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    pattern: "/recruiter",
    title: "Recruiter Hub",
    prev: { to: "/", label: "Home" },
    next: { to: "/recruiter/post-job", label: "Post a Job" },
    connected: [
      { to: "/recruiter/post-job", label: "Post Job" },
      { to: "/recruiter/post-internship", label: "Post Internship" },
      { to: "/recruiter/listings", label: "My Listings" },
      { to: "/recruiter/applicants", label: "Applicants" },
      { to: "/jobs", label: "Public Jobs Page" },
    ],
  },
  {
    pattern: "/recruiter/post-job",
    title: "Post Job",
    prev: { to: "/recruiter", label: "Recruiter Hub" },
    next: { to: "/recruiter/listings", label: "My Listings" },
    connected: [
      { to: "/recruiter", label: "Recruiter Hub" },
      { to: "/recruiter/post-internship", label: "Post Internship" },
      { to: "/recruiter/listings", label: "My Listings" },
      { to: "/recruiter/applicants", label: "Applicants" },
      { to: "/jobs", label: "Explore Jobs" },
    ],
  },
  {
    pattern: "/recruiter/post-internship",
    title: "Post Internship",
    prev: { to: "/recruiter", label: "Recruiter Hub" },
    next: { to: "/recruiter/listings", label: "My Listings" },
    connected: [
      { to: "/recruiter", label: "Recruiter Hub" },
      { to: "/recruiter/post-job", label: "Post Job" },
      { to: "/recruiter/listings", label: "My Listings" },
      { to: "/recruiter/applicants", label: "Applicants" },
      { to: "/jobs", label: "Explore Jobs" },
    ],
  },
  {
    pattern: "/recruiter/listings",
    title: "Job Listings",
    prev: { to: "/recruiter/post-job", label: "Post Job" },
    next: { to: "/recruiter/applicants", label: "Applicants" },
    connected: [
      { to: "/recruiter", label: "Recruiter Hub" },
      { to: "/recruiter/post-job", label: "Post Job" },
      { to: "/recruiter/applicants", label: "Applicants" },
      { to: "/jobs", label: "Public Jobs Page" },
    ],
  },
  {
    pattern: "/recruiter/applicants",
    title: "Applicants",
    prev: { to: "/recruiter/listings", label: "Job Listings" },
    next: { to: "/recruiter", label: "Recruiter Hub" },
    connected: [
      { to: "/recruiter", label: "Recruiter Hub" },
      { to: "/recruiter/listings", label: "My Listings" },
      { to: "/recruiter/post-job", label: "Post Job" },
      { to: "/jobs", label: "Public Jobs Page" },
    ],
  },
  {
    pattern: "/login",
    title: "Sign In",
    prev: { to: "/", label: "Home" },
    next: { to: "/register", label: "Create Account" },
    connected: [
      { to: "/register", label: "Register" },
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
    ],
  },
  {
    pattern: "/register",
    title: "Register",
    prev: { to: "/login", label: "Sign In" },
    next: { to: "/onboarding", label: "Build Profile" },
    connected: [
      { to: "/login", label: "Sign In" },
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/premium-jobs", label: "Premium Jobs" },
    ],
  },
  {
    pattern: "/admin",
    title: "Admin",
    prev: { to: "/recruiter", label: "Recruiter Hub" },
    next: { to: "/jobs", label: "Explore Jobs" },
    connected: [
      { to: "/recruiter", label: "Recruiter Hub" },
      { to: "/recruiter/listings", label: "Listings" },
      { to: "/jobs", label: "Explore Jobs" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
];

const DEFAULT_FLOW = {
  title: "CareerOrbit",
  prev: { to: "/", label: "Home" },
  next: { to: "/jobs", label: "Explore Jobs" },
  connected: [
    { to: "/", label: "Home" },
    { to: "/jobs", label: "Explore Jobs" },
    { to: "/premium-jobs", label: "Premium Jobs" },
    { to: "/interview-prep", label: "Interview Prep" },
    { to: "/resume-builder", label: "Resume Builder" },
    { to: "/dashboard", label: "Dashboard" },
  ],
};

function resolveFlow(pathname) {
  for (const flow of ROUTE_FLOWS) {
    if (matchPath({ path: flow.pattern, end: true }, pathname)) {
      return flow;
    }
  }
  return DEFAULT_FLOW;
}

export default function PageFlowNav() {
  const { pathname } = useLocation();
  const currentFlow = resolveFlow(pathname);

  // Automatically scroll to top when switching pages via connected links
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);

  if (!currentFlow.next) return null;

  return (
    <Link
      to={currentFlow.next.to}
      className="page-flow-next"
      aria-label={`Next page: ${currentFlow.next.label}`}
      title={`Next: ${currentFlow.next.label}`}
    >
      Next <span aria-hidden="true">→</span>
    </Link>
  );
}
