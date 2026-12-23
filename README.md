# SkillSwap — Peer-to-Peer Skill Exchange Platform

## Project Overview
SkillSwap is a full-stack platform where students exchange knowledge and skills with each other using a non-monetary skill-credit system. Users can list skills they can teach, skills they want to learn, discover compatible students through a matching engine, schedule learning sessions, earn/spend skill credits, and rate completed sessions.

## Features Built
- **User Authentication**: Secure JWT-based registration and login system.
- **Skill Management**: Users can manage a personalized list of skills they can teach and skills they want to learn, with integrated proficiency levels.
- **Reciprocal Matching Engine**: A matching engine that evaluates compatibility based on complementary skills, calculating a robust match score.
- **Match Requests**: Users can discover recommended peers and send or accept match requests.
- **Session Scheduling**: Accepted matches can be scheduled into learning sessions. The system tracks session states (REQUESTED, ACCEPTED, SCHEDULED, COMPLETED, CANCELLED).
- **Skill Credits Ledger**: A robust transactional credit system with row-level locking to ensure atomic operations and prevent negative balances. Users earn credits by teaching and spend them by learning.
- **Ratings & Reviews**: Post-session rating system with validation to ensure accountability and track user performance.
- **Notifications**: Real-time tracking of requests, sessions, and credits to keep users informed.
- **Dynamic Frontend**: A highly responsive, modern UI built with React, Vite, Tailwind CSS, and React Query for efficient data fetching and mutation.

## Tech Stack
- **Backend**: FastAPI, PostgreSQL, SQLAlchemy, Alembic (for migrations), Uvicorn.
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, React Query, React Router, Axios, Lucide React (for icons).
- **DevOps**: Docker, Docker Compose.

## Local setup

Use a fresh Python 3.11 environment and Node 24. Run these commands in PowerShell from the repository root. Back up any existing database before migration.

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt pytest
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The backend reads backend/.env. For a clean local database use DATABASE_URL=sqlite:///./skillswap.db. Check this value before migrating. In a second terminal from the repository root run the following.

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. The API health check is http://localhost:8000/health.

For local Docker Compose, set SECRET_KEY in the root .env and run `docker compose up --build`. Compose creates its own PostgreSQL volume and runs migrations on backend startup. Rebuild after source changes. Keep demo data out of production.

## Deploy with Render and Vercel

1. Use the repository root for both services. Import render.yaml as a Render Blueprint with a fresh PostgreSQL database. Choose a database plan with the backups and retention you need. The backend runs migrations before startup. Use one instance for this setup.
2. Set FRONTEND_URL on Render to the exact HTTPS origin of your Vercel site, with no path. Render generates SECRET_KEY. Keep it private and stable. PRODUCTION=true checks the database, origin and signing key.
3. Set VITE_API_URL in Vercel to the public backend URL including /api/v1, for example https://your-api.onrender.com/api/v1. Select Node 24. Redeploy after changing build variables. Verify FRONTEND_URL matches the final browser origin.
4. Optionally set GROQ_API_KEY only on the backend. The skills assistant sends the submitted text. The lesson planner sends the skill name and duration on demand. Without a key or on provider failure, the assistant uses simple phrases like "I teach Python and I want to learn React" and lessons use a practice template.
5. Check /health, then register two test accounts, add complementary skills, request and accept a match, schedule a session, confirm the credit transfer as the learner and submit a rating. Verify both balances and reload /sessions directly.

Existing databases created without Alembic need a schema comparison and backup before adoption. Do not stamp an unverified database. Older requests lack sender information and assume the learner initiated them. Cancel and resend any outstanding teacher offers from before the upgrade.

## Verification

Run `python -m pytest -q` in backend using the new environment. From the root, run `python e2e_test.py` with the same interpreter for the isolated two-account SQLite flow. In frontend run `npm run lint`, `npm test` and `npm run build`. GitHub Actions also exercises the migrations and API flow against a temporary PostgreSQL 15 service.
