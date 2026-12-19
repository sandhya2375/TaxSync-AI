<div align="center">
  <img src="public/logo.png" alt="TaxSync AI Logo" width="220" />
  <h1>TaxSync AI — Smart Tax Automation</h1>
  <p><strong>Automated B2B GST & Invoice Reconciliation Chrome Extension & Full-Stack Compliance Portal</strong></p>

  <p>
    <img src="https://shields.io" alt="React" />
    <img src="https://shields.io" alt="Spring Boot" />
    <img src="https://shields.io" alt="MySQL" />
    <img src="https://shields.io" alt="Chrome Extension" />
  </p>
</div>

---

## 📌 Overview
**TaxSync AI** is a privacy-first B2B FinTech platform and browser-native Chrome Extension engineered for **Chartered Accountant (CA) firms, MSMEs, and wholesale distributors**. It automates monthly reconciliation between internal **Purchase Registers (Tally/Excel/CSV)** and government **GSTR-2B** portal statements—eliminating manual spreadsheet bottlenecks and preventing Input Tax Credit (ITC) blockages.

---

## ⚠️ The Industrial Problem
* **39.7% Compliance Gap:** According to official GSTN data, nearly 40% of B2B GSTR-1 filings face delays or discrepancies, directly blocking the buyer's working capital.
* **Manual Audit Fatigue:** Accountants spend 10–15 hours per client every month cross-checking thousands of rows using rigid Excel `VLOOKUP` formulas that fail on minor formatting typos.

---

## ✨ Key Features & AI Innovation
1. **🧠 Intelligent Fuzzy Reconciliation Engine:** Combines string normalization with **Levenshtein Edit-Distance** scoring to detect human typos and delimiter differences (e.g., matching `INV-2026/001` with `INV20261` or `BILL-889` with `BILL-898`).
2. **🔒 100% Client-Side Data Privacy:** Powered by **SheetJS (`xlsx`)**, raw financial spreadsheets are parsed locally inside the user's browser—sensitive invoice line items never leave the client's workstation.
3. **📲 One-Click Vendor Compliance Notices:** Automatically drafts personalized email/WhatsApp discrepancy notices for missing or mismatched vendor invoices prior to GSTR-3B deadlines.
4. **🌐 Browser-Native Chrome Extension (Manifest V3):** Launches directly alongside the official GST portal without requiring bulky ERP installations.
5. **🗄️ Enterprise Audit Repository:** Backed by **Java Spring Boot REST APIs & MySQL** to securely archive multi-month reconciliation summaries and blocked ITC exposure.

---

## 🏗️ System Architecture

```text
┌────────────────────────────────────────────────────────────────┐
│                  USER BROWSER (CHROME EXTENSION)               │
│  [Purchase Register + GSTR-2B] ──► [SheetJS Local Parser]      │
│                                           │                    │
│                                           ▼                    │
│                         [Levenshtein Fuzzy AI Matcher]         │
│                      (100% Client-Side Data Privacy 🔒)        │
└───────────────────────────────────────────┬────────────────────┘
                                            │ REST API (JSON)
                                            ▼
┌────────────────────────────────────────────────────────────────┐
│                 ENTERPRISE BACKEND & DATABASE                  │
│   [Java Spring Boot 3.x API] ──────► [MySQL 8.0 Audit DB]      │
└────────────────────────────────────────────────────────────────┘

🛠️ Tech Stack

• Frontend & Extension: React.js, Vite, SheetJS (xlsx), Lucide React, Chrome Extensions Manifest V3
• AI / Matching Logic: Levenshtein Edit-Distance Algorithm, Token & Delimiter Normalization, Tax Variance Tolerance Engine
• Backend & Persistence: Java 17+, Spring Boot 3.x, Spring Data JPA, RESTful Web Services, MySQL 8.0
• Deployment: Vercel (Frontend Web Portal) & Chrome Developer Unpacked Build

 Quick Start & Local Setup


1. Run Frontend Web Portal

bash
git clone https://github.com
cd TaxSync-AI
npm install
npm run dev
Use code with caution.

2. Load as Google Chrome Extension

bash
npm run build
Use code with caution.
1. Open Google Chrome and navigate to chrome://extensions/
2. Enable Developer mode (top-right toggle)
3. Click Load unpacked and select the generated dist/ folder.

3. Connect Spring Boot & MySQL Backend

1. Configure spring.datasource.url, username, and password in application.properties.
2. Run TaxsyncAiBackendApplication.java on port 8080 to enable persistent audit archiving (/api/reports/save & /api/reports/all).

👩‍💻 Author

Sandhya Kumari
B.Tech — Computer Science & Engineering (AI & ML)
Built to empower Indian MSMEs & Chartered Accountants with zero-leakage tax intelligence.
