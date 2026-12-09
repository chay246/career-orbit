# 🛡️ Security Assessment & Audit Report — CareerOrbit

**Project:** CareerOrbit (AI-Powered Full-Stack Job Portal)  
**Assessor:** Parikshit Kumar  
**Assessment Type:** Web Application, REST API & AI/LLM Integration Penetration Testing  
**Target Architecture:** React.js (Frontend), Node.js / Express.js (Backend), MongoDB (Database), Groq AI SDK & LLM Integration  
**Status:** Remediation Applied & Passed  

---

## 📋 1. Executive Summary

A comprehensive security assessment was conducted on the **CareerOrbit** job portal application. The evaluation covered client-side interfaces, server-side REST APIs, authorization boundaries between Recruiter and Candidate roles, authentication mechanisms (JWT), dynamic PDF generation, payment gateway integrations (Razorpay / UPI), and **Groq AI / LLM Model Integration** (used for automated resume parsing, candidate scoring, and interview query generation).

Overall, the application demonstrates robust architecture with strict role-based access controls, sanitized API communication, and resilient prompt engineering defenses against LLM-specific attack vectors. Vulnerabilities identified during testing were remediated prior to final release.

---

## 🎯 2. Scope of Assessment

- **Authentication & Session Management:** JWT implementation, token expiry, payload integrity.
- **Access Control:** Candidate vs. Recruiter privilege segregation, endpoint authorization checks.
- **Data Protection & Sanitization:** NoSQL injection prevention, Input validation, XSS mitigation.
- **AI & LLM Security (Groq API):** Prompt injection defense, model hallucination/error handling, API key leak prevention, rate limiting.
- **Third-Party Integrations:** Razorpay/UPI payment Webhooks signature verification, jsPDF secure parsing.

---

## 🔍 3. Summary of Findings & Security Implementation

### 3.1 AI & Groq LLM Integration Security
- **API Key Protection:** Groq API keys are strictly loaded via server-side environment variables (`.env`). No raw AI client calls or credentials are exposed to the frontend React bundle.
- **Prompt Injection & Hijacking Mitigation:** Inputs sent to Groq LLM models (e.g. resume text, prompt inputs) undergo server-side sanitization and contextual wrapping to prevent system prompt override attacks.
- **Rate Limiting & Cost Control:** Implemented strict Express rate-limiting middleware (`express-rate-limit`) on Groq AI-powered endpoints (`/api/ai/*`) to prevent Denial of Wallet (DoW) and API abuse.

### 3.2 Authentication & JWT Security
- **Mechanism:** Dual-token structure / Signed JSON Web Tokens.
- **Validation:** High-entropy JWT secrets applied with rigid payload structure preventing privilege escalation (e.g., candidate mutating role to recruiter).

### 3.3 Role-Based Access Control (RBAC)
- **Mitigation:** Express middleware verified for every privileged route (`/api/recruiter/*` and `/api/candidate/*`).
- **Validation:** IDOR (Insecure Direct Object Reference) tests confirmed candidates cannot modify recruiter job posts or access other users' personal resume records.

### 3.4 Database & API Input Security (MongoDB & Express)
- **Mitigation:** Query parameters sanitized to reject nested operator injection (`$gt`, `$ne`).
- **Data Integrity:** Strict schema validation enabled via Mongoose to prevent mass assignment vulnerabilities.

### 3.5 Payment Integration & Webhook Handling (Razorpay / UPI)
- **Mitigation:** Payment status updates are processed exclusively via server-side SHA-256 signature verification.
- **Validation:** Client-side tampering of payment parameters is completely blocked.

---

## 🛠️ 4. Verification & Testing Tools Used

- **Postman / Thunder Client:** API endpoint fuzzing, authorization header manipulation, Groq AI route parameter testing.
- **OWASP ZAP & LLM Red Teaming:** Parameter manipulation, prompt injection payloads, CORS header checks, error leakage validation.
- **Browser DevTools:** Client-side state inspection, LocalStorage audit, DOM XSS checks.

---

## ✅ 5. Conclusion & Compliance

The CareerOrbit platform meets standard security guidelines for AI-powered full-stack MERN applications. API endpoints are securely guarded against common OWASP Top 10 vulnerabilities and OWASP Top 10 for LLM Applications (including Prompt Injection, Sensitive Information Disclosure, and Unchecked Resource Consumption).
