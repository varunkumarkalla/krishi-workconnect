# 🌾 Krishi WorkConnect (కృషి వర్క్‌కనెక్ట్)

> **Village-level agricultural employment platform connecting farmers with daily-wage workers, featuring AI-assisted multilingual job creation (Telugu & English).**

---

## 📌 Project Overview

Krishi WorkConnect bridges the gap between rural farmers requiring immediate agricultural labor and daily-wage farm workers seeking reliable employment.

### Core User Roles
1. **Farmer (రైతు)**: Posts jobs (manually or via natural language AI in Telugu/English), confirms applicants, tracks daily attendance, records wage payments, and completes jobs.
2. **Worker (కూలీ)**: Explores nearby village jobs, filters by crop/village/work type, contacts farmers directly via Call or WhatsApp, expresses interest, and monitors work history and earnings.

---

## ✨ Key Features

- **🤖 Multilingual AI Job Creation**: Farmers can speak or type in Telugu or English (e.g. `"రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం."`). AI extracts crop, work type, date, start time, workers needed, wage, village, and location.
- **🛡️ Human-in-the-Loop Safeguard**: AI outputs a structured review/edit screen for farmer confirmation before publishing—never publishes automatically.
- **🌐 Full Bilingual UI (English & Telugu)**: Dynamic one-click language switching across all pages, forms, and badges.
- **🧪 One-Click Demo Switcher**: Instant quick-login for demo farmers and workers without manual credential typing.
- **📞 Direct Communication**: Call Farmer (`tel:`) and WhatsApp Farmer (`wa.me`) links with prefilled job parameters.
- **📋 Attendance & Payment Lifecycle**: Mark confirmed workers `PRESENT`/`ABSENT` and track wages `PAID`/`PENDING`.
- **♿ High Accessibility (A11y)**: High contrast, large touch targets (48px min), keyboard navigability, and clear mobile-first UI.
- **☁️ Cloud Run Ready**: Multi-stage Docker container with modular storage layer ready for Google Cloud Firestore integration.

---

## 🚀 Quick Start (Local Setup)

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v20/v24)
- **npm** v9+

### 2. Installation
```bash
# Navigate to the project directory
cd "ai hackathon project"

# Install dependencies
npm install
```

### 3. Environment Configuration
Create a `.env` file from `.env.example`:
```bash
# Windows PowerShell
Copy-Item .env.example .env

# Linux / Mac
cp .env.example .env
```

Edit `.env` with your preferred configuration:
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=YOUR_RANDOM_JWT_SECRET_STRING_HERE
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
```
*(Note: If `GEMINI_API_KEY` is omitted, the system automatically and seamlessly uses the built-in Telugu & English NLP engine).*

### 4. Run Automated Verification Tests
```bash
node test-apis.js
node test-e2e-flow.js
```

### 5. Run the Application
```bash
npm start
```
Open your browser at: **[http://localhost:3000](http://localhost:3000)**

---

## 🧪 Demo Accounts

| Role | Name | Village | Phone / Identifier | Password |
| :--- | :--- | :--- | :--- | :--- |
| **Farmer** | Ramesh Patel | Kankipadu | `9876543210` | `password123` |
| **Farmer** | Venkat Reddy | Gollapudi | `9876543211` | `password123` |
| **Worker** | Lakshmi Devi | Kankipadu | `9876543212` | `password123` |
| **Worker** | Raju Kumar | Gollapudi | `9876543213` | `password123` |

*Tip: Use the **Quick Demo Switch** banner at the top of the webpage to switch between accounts with a single click.*

---

## 🏗️ Project Architecture

```
ai-hackathon-project/
├── package.json              # Project dependencies and start scripts
├── server.js                # Express web server (binds to 0.0.0.0 & process.env.PORT)
├── .env.example             # Safe template for environment variables
├── .gitignore               # Ignored files (node_modules, logs, data, .env)
├── Dockerfile               # Multi-stage container for Cloud Run
├── README.md                # Documentation & deployment guide
├── public/                  # Frontend single-page application
│   ├── index.html           # Accessible, semantic UI layout
│   ├── css/
│   │   └── styles.css       # Mobile-first agricultural design system
│   └── js/
│       ├── i18n.js          # Bilingual localization (English & Telugu)
│       ├── api.js           # API client & session manager
│       └── app.js           # View controller & reactive state manager
└── src/                     # Backend MVC layer
    ├── db/
    │   └── storage.js       # Local JSON data store + auto-seeding
    ├── middleware/
    │   ├── auth.js          # JWT authentication & role-based RBAC
    │   ├── validation.js    # Payload validation & sanitization
    │   └── errorHandler.js  # Production-safe error handlers
    ├── routes/
    │   ├── authRoutes.js    # /api/auth (register, login, me, reset)
    │   ├── jobRoutes.js     # /api/jobs (CRUD, applications, attendance, payment)
    │   ├── workerRoutes.js  # /api/worker (applied jobs, work history, stats)
    │   └── aiRoutes.js      # /api/ai (Telugu/English NLP job extraction)
    └── services/
        └── aiService.js     # Gemini API integration + fallback NLP engine
```

---

## 📡 REST API Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register new Farmer or Worker |
| `POST` | `/api/auth/login` | Public | Login with Phone/Email and password |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `POST` | `/api/auth/reset-demo` | Public | Reset database to initial seed data |

### Jobs (`/api/jobs`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/jobs` | Public/Worker | List available jobs (filter by village/crop/workType) |
| `GET` | `/api/jobs/mine` | Farmer | List jobs created by the logged-in farmer |
| `POST` | `/api/jobs` | Farmer | Create/publish a new farm job |
| `GET` | `/api/jobs/:id` | Public | Get detailed information for a specific job |
| `PUT` | `/api/jobs/:id` | Farmer (Owner) | Update job details |
| `DELETE` | `/api/jobs/:id` | Farmer (Owner) | Cancel/delete job |
| `POST` | `/api/jobs/:id/apply` | Worker | Express interest in a job |
| `GET` | `/api/jobs/:id/applications` | Farmer (Owner) | View applicants for a job |
| `POST` | `/api/jobs/:id/confirm-worker`| Farmer (Owner) | Confirm or reject an applicant |
| `POST` | `/api/jobs/:id/attendance` | Farmer (Owner) | Mark worker `PRESENT` or `ABSENT` |
| `POST` | `/api/jobs/:id/payment` | Farmer (Owner) | Mark worker payment `PAID` or `PENDING` |
| `POST` | `/api/jobs/:id/complete` | Farmer (Owner) | Mark entire job as `COMPLETED` |

### Worker (`/api/worker`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/worker/applications` | Worker | Get active/upcoming work & confirmation status |
| `GET` | `/api/worker/work-history` | Worker | Get completed work history, attendance, & earnings |

### AI (`/api/ai`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/create-job` | Farmer | Extract structured job parameters from Telugu/English natural language |

---

## 💾 Data Storage & Known Limitations

- **Current MVP Storage**: The application persists to a local JSON file (`data/db.json`). This ensures full functionality without requiring cloud database setup for local testing or single-instance hackathon demos.
- **Production Cloud Run Recommendation**: Because Cloud Run instances are stateless and ephemeral, local disk storage is reset when instances scale down or recycle. For a high-availability production deployment with autoscaling, replace `src/db/storage.js` with **Google Cloud Firestore** (`@google-cloud/firestore`).

---

## 🐳 Docker & Google Cloud Run Deployment

### Local Docker (If Docker is installed locally)
```bash
# 1. Build Docker image
docker build -t krishi-workconnect:latest .

# 2. Run Docker container locally with test environment variables
docker run --rm -p 8080:8080 -e PORT=8080 -e JWT_SECRET=YOUR_TEST_JWT_SECRET krishi-workconnect:latest
```

### Google Cloud Run Deployment (Recommended)
```bash
# Step 1: Set Google Cloud Project
gcloud config set project YOUR_PROJECT_ID

# Step 2: Build and push container to Google Artifact Registry / Container Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/krishi-workconnect:latest

# Step 3: Deploy to Cloud Run (Using Secret Manager or Environment Variables)
gcloud run deploy krishi-workconnect \
  --image gcr.io/YOUR_PROJECT_ID/krishi-workconnect:latest \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,JWT_SECRET=YOUR_SECURE_JWT_SECRET,GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

> [!TIP]
> **Production Best Practice**: For production deployments, store `JWT_SECRET` and `GEMINI_API_KEY` in **Google Cloud Secret Manager** and bind them to Cloud Run via `--set-secrets`.

---

## 🔒 Security Best Practices Implemented

- Passwords hashed using `bcryptjs` (salt rounds: 10).
- Stateless JWT authentication with expiration.
- Strict role-based authorization checks:
  - Farmers can only edit/cancel jobs they created.
  - Farmers can only record attendance and payments on their own jobs.
  - Workers cannot modify job status, attendance, or payment records.
- Input validation and string sanitization on all endpoints.
- Error handling suppresses internal stack traces in production (`NODE_ENV=production`).
#   k r i s h i - w o r k c o n n e c t  
 