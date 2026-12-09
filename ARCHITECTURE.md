# 📐 System Architecture & AI Pipeline — CareerOrbit

This document details the high-level architecture, data flows, and Groq LLM processing pipeline within CareerOrbit.

---

## 1. High-Level System Design

CareerOrbit follows a decoupled full-stack architecture built on the MERN stack with external AI and Payment microservices:

- **Client Layer:** Single Page Application (SPA) built using React.js, managing candidate & recruiter state.
- **API Gateway Layer:** Express.js REST APIs handling JWT validation, RBAC routing, and request rate-limiting.
- **Data Layer:** MongoDB cluster maintaining isolated collections for Users, Job Postings, Applications, and Payment Logs.
- **AI Engine Layer:** Node.js controller proxying sanitized prompts to **Groq API (Llama 3.1 70B)**.

---

## 2. Groq AI Processing & Resume Parsing Pipeline

```
[ Candidate Uploads Resume / Bio ]
               │
               ▼
   [ Server-Side PII Stripping ]  <── Redacts SSN, phone numbers, addresses
               │
               ▼
  [ System Prompt Sanitization ]  <── Enforces System-Role boundaries against Prompt Injection
               │
               ▼
[ Groq API Execution (Llama 3.1) ] <── Low Latency (~250ms–400ms)
               │
               ▼
 [ Candidate Score & Quiz Engine ] <── Formats structured JSON response
```

---

## 3. Threat Model & OWASP Security Boundaries

1. **Candidate vs. Recruiter Isolation:** Middleware authorization checks prevent Insecure Direct Object Reference (IDOR) attacks on job listings and candidate applications.
2. **Denial of Wallet (DoW) Defense:** Middleware limits `/api/ai/*` requests to a maximum of 10 requests per minute per IP.
3. **Secret Protection:** JWT secrets and Groq API keys reside strictly inside server-side environment variables.
