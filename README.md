# WattWise — Electricity Bill Predictor

A full-stack smart-home electricity monitoring and bill prediction web application built for a college DTI project.

## Tech Stack
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Supabase JS Client
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy ORM, PyJWT
- **Database & Auth**: Supabase PostgreSQL (with Row Level Security) + Supabase Auth (with local SQLite + local dev auth fallback for offline local testing)
- **Deployment**: Vercel (Frontend), Render (Backend), Supabase (PostgreSQL + Auth)

## Project Structure
```text
watwise project/
├── src/                      # React + TypeScript frontend
│   ├── components/           # UI pages & reusable components
│   ├── context/              # Auth session context
│   ├── services/             # Centralized API client & Supabase client
│   └── types/                # TypeScript interfaces
├── public/images/            # Room & home visual assets
├── backend/
│   ├── app/
│   │   ├── api/              # FastAPI route handlers
│   │   ├── core/             # Environment settings & JWT verification
│   │   ├── database/         # SQLAlchemy engine & session setup
│   │   ├── models/           # Database ORM models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   └── services/         # Bill predictor, analytics & rule-based tips
│   ├── supabase/schema.sql   # PostgreSQL tables, indexes & RLS policies
│   ├── tests/                # Pytest test suite
│   ├── requirements.txt
│   └── .env.example
├── .env.example
├── render.yaml
├── vercel.json
└── DEPLOYMENT.md
```

## Quick Local Run (Windows PowerShell)

1. **Start Backend (Terminal 1)**:
   ```powershell
   cd backend
   copy .env.example .env
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
   ```
   Open Swagger API docs at `http://127.0.0.1:8001/docs`.

2. **Start Frontend (Terminal 2)**:
   ```powershell
   copy .env.example .env
   npm.cmd run dev
   ```
   Open the app at `http://localhost:5173/`.

3. **Run Backend Tests**:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m pytest -v
   ```
