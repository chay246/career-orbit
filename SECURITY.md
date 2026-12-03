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
