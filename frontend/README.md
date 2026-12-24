# GBP Audit frontend

React + Vite + Tailwind CSS interface for the GBP Audit API.

## Run it

Start the backend from the repo root, with the venv active:

```
fastapi dev main.py
```

Then, in a second terminal:

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Use `localhost`, not `127.0.0.1`: the backend's CORS list only allows `localhost`.

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the validation and API tests |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the build (port 4173, which the backend's CORS list does not allow yet) |

## Settings

The API address defaults to `http://127.0.0.1:8000`. To change it, copy `.env.example` to `.env` and edit `VITE_API_URL`.
Everything in that file ends up in the browser, so never put a secret in it.

## Where things are

- `src/config/profileForm.js`: every form field and its limits. Change a rule here and the form, validation and request follow.
- `src/lib/`: API client, validation, scoring colors.
- `src/hooks/`: form state, audit request, saved audits, PDF download.
- `src/pages/`: one file per page. A new page also needs a rewrite in `vercel.json`.
- `src/auth/`: login. Only `clerk.jsx` talks to Clerk. Without a key the site runs in guest mode.
- `src/session/`: keeps the form and current result while moving between pages.
- `src/components/`: `form/`, `report/`, `layout/`, and shared `ui/`.

## Third-party UI

Most of these sites offer copy-in source code instead of npm packages. Each adapted file in `src/components/ui/` names its source.

- Magic UI: `Globe`, `NumberTicker`, `BorderBeam`
- Motion Primitives: `TextEffect`, `TextShimmer`, `HighlightList`
- Aceternity UI: `GlowInput`
- Cult UI: `Button`
- React Bits: `SpotlightCard` (own small version of the idea)
- npm packages: Motion, anime.js (score dial), cobe (globe)
- Fontshare: Cabinet Grotesk and Switzer fonts
