<div align="center">

# MORPHIQ

### *Your workspace. Your intent. Your interface.*

**AI-Powered Adaptive Business Workspace** that turns natural-language goals into dynamically prioritized interfaces, TiDB-backed operational analytics, and guided execution workflows.

[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Full_Stack-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-111827?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-Structured_Intent-635BFF?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-MySQL2-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![TiDB Cloud](https://img.shields.io/badge/TiDB_Cloud-TLS_Serverless-DC2626?style=for-the-badge)](https://tidbcloud.com/)

[Problem](#-the-problem-statement) · [Solution](#-the-solution-how-morphiq-works) · [Core Innovation](#-core-innovation) · [Architecture](#-system-architecture) · [Features](#-implemented-features) · [Setup](#-installation--local-setup) · [API](#-api-reference) · [Roadmap](#-roadmap)

</div>

---

## 🎯 Overview

Most business software forces humans to learn rigid menus, hunt across disconnected tabs, and manually rebuild the same filters every day. **MORPHIQ** flips that model on its head: instead of making the user adapt to a static dashboard, **the workspace adapts itself around the user's intent**.

Describe a business goal in plain English—such as ranking top spending customers, auditing pending transactions, or reviewing departmental employee ratings—and MORPHIQ coordinates three deterministic + AI-driven layers to reshape the dashboard, surface the right TiDB Cloud metrics, and guide execution step-by-step.

---

## 🧩 The Problem Statement

> [!IMPORTANT]
> **Static dashboards create navigation friction, and standalone AI chatbots stop at conversation.**  
> Business operators waste time switching across routes, applying repetitive filters, and translating plain-text AI answers back into manual UI actions.

1. **Static Interfaces Create Operational Friction**: Traditional ERP and SaaS dashboards lock widgets into fixed grids. Answering a simple question requires hopping between Customers, Transactions, Analytics, and Reports, then manually selecting date ranges, sort columns, and row limits.
2. **Manual Filtering & Context Switching Kill Momentum**: Every ad-hoc business check forces repeated clicks—searching records, filtering statuses, re-sorting totals—turning a 5-second question into a multi-page chore.
3. **Conventional Chatbots Are Not Enough**: Adding a chat sidebar inside a static app only produces text summaries or generic SQL answers. The user is still left on the same unadapted screen to manually locate records, verify figures, and trigger follow-up actions.
4. **Businesses Need an Intent-Adaptive Workspace**: Modern teams need a system where natural-language intent directly drives **UI composition**, **safe multi-step navigation**, and **persistent personalization**.

| Dimension | Traditional Static Dashboard | Dashboard + Standard Chatbot | **MORPHIQ Adaptive Workspace** |
| :--- | :--- | :--- | :--- |
| **User Interaction** | Manual menu hunting & filter clicks | Q&A text box beside a rigid UI | Natural-language intent command bar |
| **UI Behavior** | Fixed widget order for everyone | Unchanged layout after chat reply | Dynamically re-scores, shows & highlights widgets |
| **Task Execution** | User performs every click alone | User reads answer, then navigates manually | Smart Workflow Engine guides & pre-filters target views |
| **Safety & Determinism** | Hardcoded UI controls | Risk of unvalidated/hallucinated actions | Strict Zod schema, widget/route allowlists & confirmations |
| **Memory** | Per-session or none | Stateless chat history | Saved layouts, pinned/hidden widgets & feedback in TiDB |

---

## 💡 The Solution: How MORPHIQ Works

**MORPHIQ is an AI-Powered Adaptive Business Workspace that understands natural-language requests, dynamically adapts its interface, and guides users through business tasks.**

### Real-World Walkthrough

Suppose a user types:

> *"Show me the top 5 customers based on their total spending."*

Here is the exact internal pipeline executed across frontend and backend:

1. **Natural-Language Capture**: The Overview command bar validates the prompt (`1–500` characters) and sends `POST /api/intent/understand` to the Express backend.
2. **Gemini Intent Understanding**: The backend invokes Google Gemini (`@google/genai`) with strict `responseJsonSchema` constraints and validates the output with Zod (`structuredIntentSchema`), returning a structured plan (`intent: "customer_analysis"`, `action: "rank"`, `entity: "customers"`, `metric: "totalSpent"`, `sort: { field: "totalSpent", direction: "desc" }`, `limit: 5`, `visualization: "table"`).
3. **Adaptive UI Scoring**: The frontend **Adaptive UI Engine** scores all 10 trusted widgets from `WIDGET_REGISTRY`, bringing **Customer Insights Table** (`customer_table`), **Customer Distribution** (`customer_chart`), and **Key Performance Indicators** (`kpi_summary`) to the top while forwarding query hints (`sortField: "totalSpent"`, `limit: 5`).
4. **Dynamic Workspace Re-Layout**: Overview updates immediately with an adaptation banner, reasoning summary, helpful/not-helpful feedback controls, and prioritized widgets rendered lazily on demand.
5. **Smart Workflow Generation**: Simultaneously, the **Smart Workflow Engine** compiles a 4-step `customer_ranked_review` workflow (`Open Customers Directory` → `Rank Top 5 Customers by Total Spending` → `Review Ranked Customer Accounts` → `Complete Customer Review`). Executing steps navigates via React Router to `/customers` with `sortBy=totalSpent`, `sortOrder=desc`, and `limit=5` pre-applied.
6. **TiDB Cloud Data Retrieval**: Business endpoints query **TiDB Cloud** through **Drizzle ORM** (`customers`, `transactions`, `employees`, `reports`, and aggregated dashboard analytics).
7. **Persisted Personalization**: Users can pin/hide widgets, save custom layouts, switch Light/Dark theme, or submit adaptation feedback—all persisted in **TiDB Cloud** under `workspace_preferences`, `saved_dashboards`, and `adaptation_feedback`.

---

## ⚡ Core Innovation

MORPHIQ separates **AI language understanding**, **interface adaptation**, and **task execution** into three explicit, testable engines so the LLM never fabricates business metrics or invents unsafe UI components.

### A. Intent Understanding Engine (`server/src/modules/intent/`)
- **Role**: Translates free-form business instructions into strict, machine-readable `StructuredIntent` JSON.
- **How It Works**: Uses Google Gemini (`gemini-3.5-flash-lite` by default via `@google/genai`) configured with `responseMimeType: "application/json"` and `responseJsonSchema`, followed by server-side sanitization (`sanitizeIntentText`) and strict Zod validation (`structuredIntentSchema`).
- **Supported Intents**: `business_overview`, `customer_analysis`, `transaction_analysis`, `revenue_analysis`, `employee_analysis`, `report_generation`, `data_comparison`, `trend_analysis`, `general_question`, and `unsupported_request`.
- **Clarification Loop**: Ambiguous requests set `needsClarification: true` with a targeted `clarificationQuestion`, which users refine via `POST /api/intent/clarify`.

### B. Adaptive UI Engine (`client/src/modules/adaptive-ui/`)
- **Role**: Decides *which* trusted widgets appear, in *what order*, at *what grid span*, and with *which query hints*.
- **Trusted Widget Registry**: Only the 10 pre-registered widgets (`kpi_summary`, `revenue_chart`, `transaction_chart`, `customer_chart`, `recent_activity`, `quick_actions`, `customer_table`, `transaction_table`, `employee_table`, `report_summary`) can ever pass `validateAdaptiveLayout`.
- **Intent Priority Over Preferences**: Personalization (`applyPersonalizationToLayout`) applies saved layout order, pinned widgets, and hidden widgets cleanly—while ensuring an explicit user intent cannot have its primary target widgets hidden or buried.

### C. Smart Workflow Engine (`client/src/modules/workflow/`)
- **Role**: Bridges intent to action by turning `StructuredIntent` into deterministic, step-by-step guided workflows.
- **Allowlisted Templates & Actions**: Maps intents to 7 registered templates (`customer_ranked_review`, `pending_transaction_review`, `revenue_analysis_walkthrough`, `employee_department_review`, `report_generation_flow`, `business_overview_tour`, `fallback_guidance`) built strictly from 4 safe actions (`navigate_route`, `apply_view_params`, `create_report`, `complete_workflow`) across 9 allowlisted app routes.
- **Controlled Execution**: Tracks ordered step states (`pending` → `active` → `completed`/`skipped`/`failed`), supports retry/cancel/restart, and enforces explicit user confirmation before executing persistent mutations (such as creating a report).

| Engine | Primary Input | Primary Output | Safety Guardrail |
| :--- | :--- | :--- | :--- |
| **Intent Understanding Engine** | Natural-language message + optional clarification | Validated `StructuredIntent` JSON | Prompt delimiter sanitization + `responseJsonSchema` + Zod validation |
| **Adaptive UI Engine** | `StructuredIntent` + saved `WorkspacePreferences` | Validated `AdaptiveLayoutConfig` | Trusted `WIDGET_REGISTRY` allowlist + deterministic scoring |
| **Smart Workflow Engine** | `StructuredIntent` + user step triggers | Stateful `WorkflowInstance` + route/API execution | Allowlisted templates/actions/routes + confirmation gates |

---

## 🔧 Technology Stack

Verified directly against `client/package.json`, `server/package.json`, and source files:

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Recharts 3, Lucide React, `class-variance-authority`, `clsx`, `tailwind-merge` |
| **State Management & Routing** | Zustand 5 (`workspaceStore`, `toastStore`), React Router DOM 7 (`react-router-dom`) with `React.lazy` & `Suspense`, Axios |
| **Backend** | Node.js (20+), Express 5, TypeScript, Zod 4, CORS, `dotenv` |
| **AI Integration** | Google Gemini API via `@google/genai` (configured for `gemini-3.5-flash-lite` structured JSON output) |
| **Database** | TiDB Cloud (MySQL-compatible serverless SQL over TLS/SSL) |
| **ORM & Data Access** | Drizzle ORM (`drizzle-orm/mysql2`), `mysql2/promise` connection pool, Drizzle Kit (`drizzle-kit`) migrations |
| **Development & Testing Tools** | `tsx` (`tsx watch`, `tsx --test`), Node built-in test runner (`node:test`, `node:assert/strict`), ESLint, `tsc` |

---

## 🧭 System Architecture

```mermaid
flowchart TD
    U["User (Browser UI)"] -->|"Natural-language goal"| FE["React 19 Frontend + Zustand Store"]
    FE -->|"POST /api/intent/understand"| API_I["Express Intent API (/api/intent)"]
    API_I -->|"Prompt + responseJsonSchema"| GEM["Google Gemini API (@google/genai)"]
    GEM -->|"JSON response"| ZOD["Zod Validator (structuredIntentSchema)"]
    ZOD -->|"Validated StructuredIntent"| FE

    FE -->|"StructuredIntent"| AUI["Adaptive UI Engine"]
    FE -->|"StructuredIntent"| WFE["Smart Workflow Engine"]

    PREFS["Workspace Preferences & Feedback Loop"] -->|"Saved layout, pins, hidden widgets, theme"| AUI
    PREFS -->|"Workflow display & favorites"| WFE

    AUI -->|"Prioritized widgets & query hints"| FE
    WFE -->|"Guided navigation, filter params & confirmed actions"| FE

    FE -->|"REST APIs (/api/customers, /transactions, /employees, /reports, /dashboard, /preferences)"| BE["Express Business & Preference APIs"]
    BE -->|"Typed SQL Queries"| DRZ["Drizzle ORM + mysql2 Pool"]
    DRZ -->|"TLS Connection"| TIDB[("TiDB Cloud (morphiq)")]

    FE -->|"Pin, hide, save layout, theme & adaptation feedback"| BE
    BE -->|"Persist preferences & feedback"| TIDB
    TIDB -->|"Reload on workspace init"| PREFS
```

---

## ✨ Implemented Features

### ✅ Fully Implemented & Persisted (TiDB Cloud + Gemini AI)
- **AI Natural-Language Intent Command Bar**: Real-time intent understanding (`POST /api/intent/understand`), interactive multi-turn clarification (`POST /api/intent/clarify`), suggestion pills, and retry/error handling.
- **Adaptive Dashboard & Dynamic Widgets**: Intent-driven widget ranking, layout patterns (`standard`, `analytical_focus`, `entity_explorer`, `comparison`, `fallback`), query-hint forwarding (`limit`, `sortField`, `filters`), widget pinning/hiding, inline hidden-widget restore pills, and one-click `Reset Workspace`.
- **Customer Management (`/customers`)**: Full CRUD, search, segment/status filtering, sorting (`totalSpent`, `createdAt`, `name`, `company`), pagination, and TiDB persistence.
- **Transaction Management (`/transactions`)**: Create transactions (atomically updating customer `totalSpent` in TiDB), filter by status/payment method/search, paginate, and enforce controlled status transitions (blocking invalid edits on completed transactions).
- **Employee Management (`/employees`)**: Full CRUD, department/status filters, search, performance rating display, and pagination.
- **Analytics & Business Insights (`/analytics`, `/`)**: Real aggregated revenue vs. target trajectory, weekday completed/pending transaction activity, customer segment distribution, KPI growth deltas, and recent activity feed.
- **Reports (`/reports`)**: Generate structured Financial, Customer, Operations, and Workforce reports with computed `metricsSnapshot` payloads persisted in TiDB.
- **Smart Workflows & Guided Navigation (`WorkflowPanel`)**: Slide-out step drawer with progress percentage, sequential execution, deep-linked filter/sort/limit hydration, confirmation dialog before creating reports, retry/skip/cancel/restart controls, and workflow history tracking.
- **Workspace Personalization & Light/Dark Theme (`/settings`, Header)**: Persisted layout preferences, table density (`compactMode`), Quick Actions toggle, `saved_dashboards` snapshots, `adaptation_feedback` ratings (`helpful` / `not_helpful`), and a top-right **Light/Dark theme toggle** synced to `localStorage` and TiDB.
- **Performance & UX Polish**: Route, chart, workflow panel, and adaptive widget lazy loading (`React.lazy` + `Suspense`) with centered `LoadingSpinner` fallbacks, top-right toast notifications, and a blurred centered **Update Profile** modal on Settings.

### 🔍 Scoped / Local / Partially Implemented Capabilities
To represent the codebase accurately:
- **Workspaces Directory (`/workspaces`) & Activity History (`/history`)**: Functional filterable views powered by curated client-side view data (`client/src/data/mockData.ts`) rather than dedicated backend CRUD endpoints; workspace multi-tenancy on the backend is scoped via the `x-morphiq-workspace-id` header (defaulting to `default-workspace`).
- **Single-Workspace Identity (No Multi-User Auth)**: User profile details (`Full Name`, `Role`, `Email Address`) edited in Settings persist in `localStorage` (`morphiq_profile`), and header bell notifications use local mock items; full user authentication/RBAC is not implemented.
- **Report Binary Exports**: Report generation persists structured records and metric snapshots in TiDB; binary PDF/CSV file download generation is not yet wired.

---

## 📸 Visual Preview

> *No static repository screenshots are committed yet.* Run the app locally to explore Light and Dark themes, the Overview adaptive workspace, Smart Workflow drawer, and entity pages.

```text
[ Placeholder: Overview — Natural-Language Intent Bar + Adapted Customer Ranking Layout ]
[ Placeholder: Smart Workflow Drawer — Multi-Step Navigation & Confirmation Gate ]
[ Placeholder: Dark Theme — Recharts Analytics & TiDB-Backed Data Tables ]
```

---

## 📁 Project Structure

```text
SNH/
├── README.md
├── client/                               # React + Vite + TypeScript frontend
│   ├── .env.example                      # Frontend API base path & proxy target
│   ├── package.json                      # Frontend scripts & dependencies
│   ├── vite.config.ts                    # Vite config + /api proxy to backend
│   ├── tests/                            # Client engine unit tests (Adaptive, Workflow, Personalization)
│   └── src/
│       ├── App.tsx                       # React.lazy routes + fullscreen Suspense loader
│       ├── index.css                     # Tailwind CSS v4 + Light/Dark theme rules
│       ├── components/
│       │   ├── common/                   # LoadingSpinner, Modal, DataTable, ToastContainer, Badges
│       │   ├── dashboard/                # IntentInput, IntentUnderstandingResult, Charts, KPIs, QuickActions
│       │   └── layout/                   # AppLayout, AppHeader (Theme toggle, Search, Notifications), AppSidebar
│       ├── modules/
│       │   ├── adaptive-ui/              # Registry, deterministic scoring rules, engine & lazy widgets
│       │   └── workflow/                 # Registry, workflow rules, executor & slide-out WorkflowPanel
│       ├── pages/                        # 9 lazy-loaded application pages
│       ├── services/                     # Typed Axios API clients
│       ├── store/                        # Zustand stores (workspaceStore, toastStore)
│       └── types/                        # Shared TypeScript domain interfaces
└── server/                               # Express 5 + TypeScript + Drizzle backend
    ├── .env.example                      # Backend env template (Gemini + TiDB Cloud)
    ├── drizzle.config.ts                 # Drizzle Kit migration config
    ├── package.json                      # Server scripts (start, build, typecheck, db:*)
    └── src/
        ├── app.ts                        # Express app factory, middleware & route mounting
        ├── index.ts                      # HTTP server startup & TiDB connectivity check
        ├── config/                       # Zod-validated env loader & MySQL2/TiDB TLS pool
        ├── controllers/                  # Business entity REST controllers
        ├── services/                     # Business logic & analytics aggregation
        ├── repositories/                 # Drizzle ORM data-access repositories
        ├── schemas/                      # Zod request validation schemas
        ├── db/
        │   ├── migrate.ts                # Safe Drizzle + baseline schema migration runner
        │   ├── seed.ts                   # Idempotent demo dataset seeder
        │   ├── check.ts                  # TiDB Cloud connectivity diagnostic CLI
        │   ├── migrations/               # Generated SQL DDL & Drizzle snapshot metadata
        │   └── schema/                   # Drizzle MySQL table definitions (7 tables)
        ├── modules/
        │   ├── intent/                   # Gemini client, prompt/JSON schema, controller & parser
        │   └── preferences/              # Workspace preferences, saved dashboards & feedback persistence
        └── tests/                        # Backend API, Gemini intent & Phase 7 integration suites
```

---

## 🚀 Installation & Local Setup

### Prerequisites
- **Node.js 20+** and **npm 10+**
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/)
- A **TiDB Cloud** Serverless (or Dedicated) cluster with MySQL-compatible TLS access from [TiDB Cloud](https://tidbcloud.com/)

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd SNH
   ```

2. **Install dependencies**
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

3. **Configure environment files**
   ```bash
   # From repository root
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
   Open `server/.env` and fill in your **Gemini API key** and **TiDB Cloud credentials** (see [Environment Variables](#-environment-variables)). Never commit `.env` files.

4. **Verify TiDB Cloud connection, run migrations, and seed demo data**
   ```bash
   cd server
   npm run db:check     # Verifies TLS connectivity & target database
   npm run db:migrate   # Applies Drizzle schema (tables, indexes, foreign keys)
   npm run db:seed      # Seeds idempotent demo data into TiDB Cloud
   ```

5. **Start the backend server (`http://localhost:4000`)**
   ```bash
   cd server
   npm start
   ```
   > `npm start` launches `tsx watch src/index.ts` for development. For compiled production runs after `npm run build`, use `npm run start:prod`.

6. **Start the frontend development server (`http://localhost:5173`)**
   ```bash
   cd client
   npm run dev
   ```
   Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `VITE_API_PROXY_TARGET` (default: `http://localhost:4000`).

---

## 🔐 Environment Variables

### Backend (`server/.env`)

Based on [`server/.env.example`](server/.env.example) (all examples below use safe placeholders):

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `test`, `production`) |
| `PORT` | No | `4000` | Express HTTP listening port |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed frontend origin for CORS |
| `GEMINI_API_KEY` | **Yes** (for AI) | — | Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model ID supporting structured JSON output |
| `GEMINI_TIMEOUT_MS` | No | `15000` | Upstream Gemini request abort timeout (`1000–60000` ms) |
| `DATABASE_URL` | **Yes*** | — | Full MySQL/TiDB URI, e.g. `mysql://user:pass@host:4000/morphiq?ssl={"rejectUnauthorized":true}` |
| `TIDB_HOST` | **Yes*** | — | TiDB Cloud host (used when `DATABASE_URL` is omitted) |
| `TIDB_PORT` | No | `4000` | TiDB port |
| `TIDB_USER` | **Yes*** | — | TiDB database username |
| `TIDB_PASSWORD` | **Yes*** | — | TiDB database password |
| `TIDB_DATABASE` | **Yes*** | — | Target database name (e.g. `morphiq`) |
| `DB_SSL_REJECT_UNAUTHORIZED` | No | `true` | Enforce TLS certificate verification for TiDB Cloud |
| `DB_POOL_LIMIT` | No | `10` | Max MySQL2 pool connections (`1–50`) |
| `DB_CONNECT_TIMEOUT_MS` | No | `10000` | Database connection timeout (`1000–60000` ms) |

*\*Provide either `DATABASE_URL` or the individual `TIDB_HOST`, `TIDB_USER`, `TIDB_PASSWORD`, and `TIDB_DATABASE` values.*

### Frontend (`client/.env`)

Based on [`client/.env.example`](client/.env.example):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_PATH` | `/api` | Base URL path used by Axios (`apiClient.ts`) |
| `VITE_API_PROXY_TARGET` | `http://localhost:4000` | Backend server target for Vite dev server `/api` proxy |

---

## 📡 API Reference

All endpoints are mounted under `/api` in [`server/src/app.ts`](server/src/app.ts).

### Health Checks
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns service status, timestamp, uptime, and database configuration state |
| `GET` | `/api/health/db` | Executes a live TiDB connectivity & latency check (`200` connected / `503` unavailable) |

### Intent Understanding
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/intent/health` | Reports Gemini configuration status and active `GEMINI_MODEL` |
| `POST` | `/api/intent/understand` | Converts a natural-language `message` (`1–500` chars) into validated `StructuredIntent` JSON |
| `POST` | `/api/intent/clarify` | Refines an ambiguous `previousIntent` using `originalMessage` and follow-up `clarification` |

### Business Data & Analytics
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/dashboard/summary` | KPI totals, growth percentages, and recent activity feed |
| `GET` | `/api/dashboard/revenue` | Monthly completed revenue vs. target series |
| `GET` | `/api/dashboard/transactions` | Completed vs. pending weekday transaction volume |
| `GET` | `/api/dashboard/customer-distribution` | Customer segment counts and percentage breakdown |
| `GET` | `/api/customers` | List customers with search, `status`, `customerSegment`, sorting, and pagination |
| `GET` | `/api/customers/:id` | Fetch a single customer record by ID |
| `POST` | `/api/customers` | Create a new customer |
| `PATCH` | `/api/customers/:id` | Update customer details or status |
| `DELETE` | `/api/customers/:id` | Delete a customer (cascades linked transactions) |
| `GET` | `/api/transactions` | List transactions with search, `status`, `paymentMethod`, sorting, and pagination |
| `GET` | `/api/transactions/:id` | Fetch a single transaction record by ID |
| `POST` | `/api/transactions` | Create a transaction and reconcile linked customer `totalSpent` |
| `PATCH` | `/api/transactions/:id` | Update transaction details or transition status (`Completed` records block invalid edits) |
| `GET` | `/api/employees` | List employees with search, `department`, `status`, sorting, and pagination |
| `GET` | `/api/employees/:id` | Fetch a single employee record by ID |
| `POST` | `/api/employees` | Create a new employee record |
| `PATCH` | `/api/employees/:id` | Update employee fields |
| `DELETE` | `/api/employees/:id` | Delete an employee record |
| `GET` | `/api/reports` | List reports with optional category/status filtering and pagination |
| `GET` | `/api/reports/:id` | Fetch a single report and its `metricsSnapshot` |
| `POST` | `/api/reports` | Generate and persist a structured report backed by live metrics |

### Workspace Preferences, Personalization & Feedback
> Scoped by `x-morphiq-workspace-id` request header (`3–48` alphanumeric/`_`/`-` chars; defaults to `default-workspace`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/preferences` | Fetch or lazily create workspace preferences, latest saved dashboard, and feedback count |
| `PATCH` | `/api/preferences` | Persist layout, widget order, `pinnedWidgets`, `hiddenWidgets`, filters, density, `theme`, or workflow defaults |
| `DELETE` | `/api/preferences` | Reset workspace preferences and delete saved dashboard snapshots back to defaults |
| `POST` | `/api/preferences/dashboard` | Save a named dashboard arrangement (`layoutPattern`, `widgetOrder`, `pinnedWidgets`, `hiddenWidgets`) |
| `POST` | `/api/preferences/workflows` | Update workflow display mode, favorite workflow templates, or auto-open toggle |
| `POST` | `/api/preferences/feedback` | Record user feedback (`helpful` / `not_helpful`) on adapted layouts or workflows |

---

## 🧪 Demo Data & Supported Intent Examples

### Seeded TiDB Dataset
Running `cd server && npm run db:seed` idempotently populates TiDB Cloud (`server/src/db/seed.ts`):
- **22** Customers (Enterprise, Business, Individual accounts across regions & spend tiers)
- **36** Transactions (Completed, Pending, Failed, Refunded linked to valid `customerId` foreign keys)
- **18** Employees (Engineering, Sales, Operations, Finance, Customer Success, Human Resources)
- **8** Structured Reports (with `metricsSnapshot` JSON payloads)
- **1** Default `workspace_preferences` row (`default-workspace`)

> Production safety guard: `db:seed` refuses to run when `NODE_ENV=production` unless `--allow-production-demo` is passed explicitly.

### Try These Natural-Language Requests

| Example Prompt | Classified Intent | Dashboard Adaptation | Guided Workflow |
| :--- | :--- | :--- | :--- |
| *"Show the top 5 customers by total spending."* | `customer_analysis` (`rank`, `limit: 5`) | Prioritizes `customer_table`, `customer_chart`, `kpi_summary` | Opens `/customers` sorted by `totalSpent` desc (`limit=5`) |
| *"Analyze monthly revenue."* | `revenue_analysis` (`analyze`) | Prioritizes `revenue_chart`, `transaction_chart`, `transaction_table` | Opens `/analytics` focused on revenue & timeframe |
| *"Show pending transactions."* | `transaction_analysis` (`filter`) | Prioritizes `transaction_table`, `transaction_chart` | Opens `/transactions` filtered to `status=Pending` |
| *"Find employees grouped by department."* | `employee_analysis` (`analyze`) | Prioritizes `employee_table`, `kpi_summary` | Opens `/employees` with department grouping hints |
| *"Compare business performance over time."* | `trend_analysis` / `data_comparison` | Prioritizes comparison charts & KPI cards | Guides analysis on `/analytics` or `/customers` |
| *"Generate a customer report."* | `report_generation` (`generate`) | Prioritizes `report_summary`, `customer_chart`, `kpi_summary` | Opens `/reports` with confirmation step before `POST /api/reports` |
| *"Do something useful."* | `unsupported_request` (`needsClarification: true`) | Safe default overview fallback + clarification prompt | Runs `fallback_guidance` workflow on `/` |

---

## ✅ Testing & Verification

### Typechecks, Lint & Production Builds
```bash
# Backend
cd server
npm run typecheck
npm run build

# Frontend
cd client
npm run typecheck
npm run lint
npm run build
```

### Automated Test Suites
```bash
# Frontend engine tests (Adaptive UI, Smart Workflow, Personalization)
./server/node_modules/.bin/tsx --test \
  client/tests/adaptive.engine.test.ts \
  client/tests/workflow.engine.test.ts \
  client/tests/personalization.test.ts

# Backend API & Gemini Intent suites (uses mock repositories/Gemini client)
cd server
./node_modules/.bin/tsx --test \
  src/tests/api.test.ts \
  src/tests/intent.test.ts

# Phase 7 TiDB Config, Persistence & Personalization API suite
./node_modules/.bin/tsx --test src/tests/phase7.test.ts
```

> **Note on `phase7.test.ts`**: Test 17 (`handles database unavailability cleanly with 503`) asserts that `GET /api/health/db` returns `503` when no live database is configured. When `server/.env` has live TiDB Cloud credentials loaded, `/api/health/db` returns `200`.

### Verified Baseline Results
- `client`: `npm run typecheck`, `npm run lint`, and `npm run build` pass cleanly (`vite build` produces code-split route/chart/widget chunks).
- Frontend test run: **32/32 tests passing** across `adaptive.engine.test.ts`, `workflow.engine.test.ts`, and `personalization.test.ts`.
- Backend test run (`api.test.ts`, `intent.test.ts`): **17/17 tests passing**.
- TiDB Cloud CLI (`db:check`, `db:migrate`, `db:seed`): verified connected over TLS with all 7 schema tables, 3 foreign keys, and 14 secondary indexes applied.
- Live Gemini endpoint check (`POST /api/intent/understand` with `gemini-3.5-flash-lite`): verified returning schema-valid `StructuredIntent` responses fed cleanly into both Adaptive UI and Workflow engines.

---

## 🔮 Roadmap

- [x] **Completed**
  - [x] Full-stack React + Vite + Tailwind CSS v4 + Express + TypeScript foundation
  - [x] Business data APIs & CRUD views for Customers, Transactions, Employees, Reports, and Analytics
  - [x] Google Gemini structured intent understanding & interactive clarification loop
  - [x] Trusted-registry Adaptive UI Engine with deterministic widget priority rules
  - [x] Smart Workflow Engine with step execution, route/filter hydration & confirmation gates
  - [x] TiDB Cloud integration via Drizzle ORM migrations, idempotent seeding & TLS pooling
  - [x] Workspace personalization, saved dashboard configurations, adaptation feedback & Light/Dark theme
  - [x] Route/widget lazy loading, centered loading indicators & modal profile editor

- [ ] **Pending Improvements**
  - [ ] Back Workspaces (`/workspaces`) and Activity History (`/history`) with persistent TiDB tables instead of static client datasets
  - [ ] Wire report PDF/CSV export downloads from `metricsSnapshot` data
  - [ ] Align `phase7.test.ts` test 17 so it isolates database unavailability checks from live `.env` credentials

- [ ] **Future Possibilities**
  - [ ] Multi-user authentication & role-based access control (RBAC) across workspaces
  - [ ] Feedback-weighted adaptive layout ranking using historical `adaptation_feedback` metrics
  - [ ] Custom user-saved workflow templates & scheduled report automation

---

## 🤝 Contributing & License

### Contributing
1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Follow TypeScript strictness and existing module boundaries (`routes` → `controllers` → `services` → `repositories`).
3. Run typechecks, lint, builds, and unit tests in both `client/` and `server/` before opening a pull request.
4. Keep `.env` files and secrets strictly out of version control.

### License
`server/package.json` declares the **ISC** license (`"license": "ISC"`). No standalone root `LICENSE` file is currently present in the repository.
