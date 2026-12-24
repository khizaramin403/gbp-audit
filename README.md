# GBP Audit

Scores a Google Business Profile out of 100, explains what to fix first, and turns the result into a PDF.

**[Open the live site](https://gbp-audit-frontend.vercel.app)**. No account needed: click **Fill sample data**, then **Run audit**.

[![Start page](docs/home.jpg)](https://gbp-audit-frontend.vercel.app)

![Audit result](docs/report.jpg)

## What it does

- Scores 12 areas (reviews, posts, photos, services and more) with fixed rules in Python
- Has an AI model write plain-English advice for the weak areas. The AI never decides the score
- Exports the report as a PDF without calling the AI again
- Lets signed-in users save, reopen and delete their audits
- Limits audits per day for guests, users and the whole site, counted safely in Postgres

## How it works

```mermaid
flowchart LR
    Visitor --> Site["React site"]
    Site -->|sign in| Clerk
    Site -->|audit details| API["FastAPI backend"]
    API -->|checks the sign-in| Clerk
    API -->|daily limits, saved audits| DB[("Neon Postgres")]
    API -->|score and weak areas| AI["Groq AI"]
    API -->|report or PDF| Site
```

1. The backend checks the visitor's daily limit: 2 audits for guests, 10 for signed-in users.
2. Python rules work out the score. The AI only receives the result and writes the advice.
3. If the AI fails, the audit is not counted.
4. Signed-in users get the report saved under their own account. Nobody else can open it.

## Built with

| Part | Tools |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Motion, anime.js |
| Backend | Python, FastAPI, Pydantic, asyncpg, fpdf2 |
| Services | Neon Postgres, Clerk (login), Groq (AI), Vercel |

## Run it on your computer

Copy `.env.example` to `.env` and set `LLM_API_KEY`. Without `DATABASE_URL`, limits and saved audits are kept in
memory. Without `CLERK_PUBLISHABLE_KEY`, the site runs without login.

```
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
fastapi dev main.py
```

In a second terminal:

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. More about the frontend is in [frontend/README.md](frontend/README.md).

## Tests

```
pip install pytest
pytest
```

Set `TEST_DATABASE_URL` to an empty test database to run the storage tests on Postgres too. The tests clear its
`audit_usage` and `saved_audits` tables, so never point it at real data. For the frontend, run `npm test` in `frontend/`.

## Deploy on Vercel

Import this repo twice: once as the backend and once as the frontend.

**Backend** (root directory: the repo root)

| Variable | Value |
| --- | --- |
| `LLM_API_KEY` | AI provider key |
| `DATABASE_URL` | Neon connection string (pooled) |
| `IP_HASH_SECRET` | A long random text |
| `ALLOWED_ORIGINS` | The frontend's address, for example `https://example.vercel.app` |
| `CLERK_PUBLISHABLE_KEY` | Optional, turns on login |

**Frontend** (root directory: `frontend`)

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | The backend's address |
| `VITE_CLERK_PUBLISHABLE_KEY` | Optional, the same Clerk key |

Redeploy after changing a variable.

## API

| Request | What it does |
| --- | --- |
| `POST /audit` | Scores a profile and writes the advice. Saves it when signed in |
| `POST /report/pdf` | Turns a report into a PDF |
| `GET /audits`, `GET /audits/{id}` | Lists or opens your saved audits |
| `DELETE /audits/{id}`, `DELETE /audits` | Deletes one or all of your saved audits |
| `GET /health` | Shows that the server is up |
