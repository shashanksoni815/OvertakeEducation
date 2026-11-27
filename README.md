# Overtake Education - Fullstack Monorepo

This repository contains the fullstack architecture for **Overtake Education**:
- **Frontend**: React + Vite + TypeScript (TSX)
- **Backend**: Node.js + Express + TypeScript executed with `tsx`

---

## Project Structure

```text
OvertakeEducation/
├── frontend/             # React + Vite + TypeScript
│   ├── src/
│   │   ├── App.tsx       # Main React Component
│   │   ├── main.tsx      # React DOM entry point
│   │   └── ...
│   ├── vite.config.ts    # Vite configuration with API proxy to port 5000
│   ├── tsconfig.json     # TypeScript config
│   └── package.json
│
├── backend/              # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── index.ts      # Server entry point (Express, CORS, dotenv)
│   │   └── routes/
│   │       └── api.ts    # REST API endpoints (/api/health, /api/message)
│   ├── tsconfig.json     # TypeScript config
│   ├── .env              # Environment variables (PORT=5000)
│   └── package.json      # Scripts: dev (tsx watch), build (tsc), start (node)
│
└── README.md
```

---

## Quick Start

### 1. Backend

Navigate to the `backend` directory and start the development server:

```bash
cd backend
npm run dev
```

- Server starts at: [http://localhost:5000](http://localhost:5000)
- Health check endpoint: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- API message endpoint: [http://localhost:5000/api/message](http://localhost:5000/api/message)
- Live reload is powered by **`tsx watch`** for instantaneous TypeScript execution.

To compile TypeScript for production:
```bash
npm run build
npm start
```

### 2. Frontend

In a separate terminal, navigate to the `frontend` directory and start the Vite dev server:

```bash
cd frontend
npm run dev
```

- Vite dev server starts at: [http://localhost:3000](http://localhost:3000)
- API requests to `/api/*` are automatically proxied to the backend on `http://localhost:5000`.

To build frontend for production:
```bash
npm run build
```
