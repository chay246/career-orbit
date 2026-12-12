# 🚀 CareerOrbit — AI-Powered Full-Stack Job Portal

![Security Audit Passed](https://img.shields.io/badge/Security_Audit-PASSED-brightgreen)
![AI Model](https://img.shields.io/badge/Groq_LLM-Llama_3.1_70B-orange)
![Tech Stack](https://img.shields.io/badge/Stack-MERN-blue)
![License](https://img.shields.io/badge/License-MIT-green)

**CareerOrbit** is an enterprise-grade, full-stack job application platform featuring real-time Role-Based Access Control (Candidate vs. Recruiter), automated AI resume parsing and candidate scoring via **Groq Llama 3.1 70B**, an inline PDF Resume Builder, and payment processing via **Razorpay / UPI**.

---

## 🔥 Key Features

- 🤖 **Groq LLM Intelligence:** Automated resume analysis, candidate-to-job matching scores (~250ms–400ms average latency), and dynamic technical interview question generation.
- 💼 **Role-Based Access Control (RBAC):** Distinct dashboards and feature isolation for Recruiters and Job Applicants.
- 📄 **Interactive PDF Builder:** Downloadable client-side resume exporter built with `jsPDF`.
- 💳 **Monetization & Payments:** Razorpay / UPI integration with SHA-256 server-side signature verification for candidate subscriptions.
- 🛡️ **Enterprise Security & PII Protection:** Hardened against OWASP Web & LLM Top 10 vulnerabilities with client/server PII redaction.

---

## 🏗️ System Architecture

[ React.js Frontend ] ──(REST API + JWT)──> [ Node.js / Express.js Backend ]├──> [ MongoDB Database ]├──> [ Groq LLM API (Llama 3.1 70B) ]└──> [ Razorpay Webhook Verifier ]   
---

## 🔒 Security & Audit

CareerOrbit has undergone complete Web API and AI/LLM Penetration Testing.
- 📜 **Full Audit Report:** View the [Security Assessment Report](./AUDIT_REPORT.md)
- 🛡️ **Security Policy:** Read our [Security Policy](./SECURITY.md)
- 📐 **Architecture Specs:** Read the [System Architecture Guide](./ARCHITECTURE.md)

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Redux, Material UI / Bootstrap, Axios, jsPDF
- **Backend:** Node.js, Express.js, JWT, Express Rate Limit
- **AI & LLM:** Groq SDK (Llama 3.1 70B Model)
- **Database:** MongoDB, Mongoose ORM
- **Payment Gateway:** Razorpay, UPI Integration

---

## 💻 Local Setup & Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/chay246/career-orbit.git](https://github.com/chay246/career-orbit.git)
   cd career-orbit
Install dependencies:Bashnpm install
Configure Environment Variables:Create a .env file in the root directory and populate:Code snippetPORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
GROQ_API_KEY=your_groq_api_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret
Run the application:Bashnpm run dev
👤 Author & MaintainerParikshit KumarGitHub: @chay246
---

### File 2: `SECURITY.md` (Security Policy)


# 🛡️ Security Policy — CareerOrbit

CareerOrbit prioritizes application security and user data privacy. This document outlines our security policies, vulnerability reporting procedures, and security controls.

---

## 🔐 Supported Versions

| Version | Supported          | Security Audit Status |
| ------- | ------------------ | -------------------- |
| 1.0.x   | :white_check_mark: | PASSED               |

---

## 🚨 Reporting a Vulnerability

If you discover a security vulnerability within CareerOrbit (Web API, RBAC privilege boundaries, or Groq AI endpoints), please follow our responsible disclosure process:

1. **Private Disclosure:** Please avoid creating public GitHub Issues for sensitive security vulnerabilities.
2. **Contact Maintainer:** Reach out directly to **Parikshit Kumar** via developer contact or email.
3. **Report Details:**
   - Detailed steps to reproduce the issue.
   - Affected API endpoints/routes.
   - Sample payload or request header manipulation details.

We aim to acknowledge reports within **24 hours** and release remediations promptly.

---

## 🎯 Primary Security Controls

- **API Security:** Rigid Role-Based Access Control (RBAC) middleware applied to Express routes.
- **AI & LLM Protection:** Server-side Groq API key proxying, input sanitization against prompt injection, and PII filtering prior to model inference.
- **Input Sanitization:** NoSQL query parameter cleaning against MongoDB operator injection attacks (`$gt`, `$ne`).
- **Payment Verification:** Webhook payloads validated exclusively via server-side SHA-256 HMAC signature verification.

## Backend hosting

The Render Blueprint is in [`render.yaml`](./render.yaml). The API stores application state in MongoDB and uploaded resumes/payment proofs in MongoDB GridFS; local files are used only for development.

1. Create a MongoDB Atlas database and database user, then set `MONGODB_URI` in the Render Blueprint setup. Do not copy the local `data/db.json` or uploads; the cloud database starts fresh.
2. Deploy the Blueprint from the repository. Add the prompted `GROQ_API_KEY`, Razorpay keys, and Resend email settings in Render. Set `EMAIL_FROM` to a sender verified by Resend. Render generates `JWT_SECRET` and `COURSE_ACCESS_SECRET`.
3. Keep `DEV_OTP=false` in production. Without Resend configuration, registration will report that email verification is unavailable.
4. In Vercel, set `VITE_API_URL` to the Render service URL followed by `/api`, then redeploy the frontend.

The Render Free service can sleep while idle and has an ephemeral filesystem. Database and uploaded-file data persist in MongoDB, but cold starts and free-tier quotas apply; use a paid production plan before relying on live payments.
File 3: ARCHITECTURE.md (System Architecture & Data Flow)Markdown# 📐 System Architecture & AI Pipeline — CareerOrbit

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

[ Candidate Uploads Resume / Bio ]│▼[ Server-Side PII Stripping ]  <── Redacts SSN, phone numbers, addresses│▼[ System Prompt Sanitization ]  <── Enforces System-Role boundaries against Prompt Injection│▼[ Groq API Execution (Llama 3.1) ] <── Low Latency (~250ms–400ms)│▼[ Candidate Score & Quiz Engine ] <── Formats structured JSON response
---

## 3. Threat Model & OWASP Security Boundaries

1. **Candidate vs. Recruiter Isolation:** Middleware authorization checks prevent Insecure Direct Object Reference (IDOR) attacks on job listings and candidate applications.
2. **Denial of Wallet (DoW) Defense:** Middleware limits `/api/ai/*` requests to a maximum of 10 requests per minute per IP.
3. **Secret Protection:** JWT secrets and Groq API keys reside strictly inside server-side environment variables.
File 4: .env.example (Environment Configuration Template)Code snippet# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGO_URI=***********

# Authentication Secrets
JWT_SECRET=*********

# Groq AI Model Configuration
GROQ_API_KEY=***********

# Razorpay / UPI Integration
RAZORPAY_KEY_ID=**********
RAZORPAY_KEY_SECRET=**********
