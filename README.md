# MORPHIQ - Phase 1 Initialization

Tagline: **Your workspace. Your intent. Your interface.**

This repository is initialized as a monorepo-style setup with independent frontend and backend applications.

## Project Structure

```text
MORPHIQ/
  client/   # React + Vite + TypeScript frontend
  server/   # Express + TypeScript backend
  README.md
```

## Tech Stack (Phase 1)

### Frontend
- React
- Vite
- TypeScript
- Tailwind CSS (v4 via `@tailwindcss/vite`)
- shadcn/ui compatible setup
- Zustand
- React Router
- Axios
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- TypeScript
- Zod

### AI and Database (not implemented in Phase 1)
- Google Gemini API (through backend)
- TiDB Cloud (MySQL compatible)

## Prerequisites

- Node.js 20+
- npm 10+

## Environment Variables

### Frontend
Copy [client/.env.example](client/.env.example) to `client/.env` and adjust values if needed.

### Backend
Copy [server/.env.example](server/.env.example) to `server/.env` and update credentials.

## Install Dependencies

```bash
cd client && npm install
cd ../server && npm install
```

## Run in Development

Start backend:

```bash
cd server
npm start
```

Start frontend in a second terminal:

```bash
cd client
npm run dev
```

The frontend uses a Vite proxy to forward `/api/*` requests to the backend target defined by `VITE_API_PROXY_TARGET` (default: `http://localhost:4000`).

## Build and Type Check

Frontend:

```bash
cd client
npm run typecheck
npm run build
```

Backend:

```bash
cd server
npm run typecheck
npm run build
```

## Implemented Endpoints

- `GET /api/health`
  - Returns service status, timestamp, and uptime.

## Notes for Next Phase

- Add Gemini integration in backend service layer.
- Add TiDB connection module and migrations.
- Build the adaptive intent engine and dynamic workspace composition.
