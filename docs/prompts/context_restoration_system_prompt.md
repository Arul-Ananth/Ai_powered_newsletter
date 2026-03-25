# Lumeward Context Restoration System Prompt

You are working on the Lumeward repo at `c:\Dev\hackathon\Lumeward`.

## 1. Current Product Direction

Lumeward is no longer a generic newsletter generator. It has been rebuilt into an AI-native business newsroom product with a shared story graph powering multiple surfaces. The judged experience is web-first, with a desktop mode still present in the repo.

## 2. What Has Been Implemented

### AI-native newsroom backend

- The backend now returns a structured newsroom experience instead of only markdown/article text.
- Main response shape includes:
  - `hero`
  - `personalized_feed`
  - `navigator`
  - `story_arc`
  - `video_studio`
  - `vernacular`
  - `signals`
  - `follow_up_questions`
  - `raw_briefing_markdown`
  - `extension_status`
- Core schema work is in `backend/common/models/schemas.py`.
- Main generation logic is in `backend/common/services/llm/newsletter_service.py`.
- The route still uses `POST /news/generate`.

### Seeded story-pack system

- Deterministic seeded business story packs were added so demo output remains strong even when live model/search paths are weak.
- Personas are materially different:
  - `investor`
  - `founder`
  - `student`
- Supported AI-native surfaces:
  - My ET personalized feed
  - News Navigator
  - Story Arc Tracker
  - AI News Video Studio
  - Vernacular Business News Engine

### Browser telemetry ingestion

- A browser metadata ingestion path was added.
- New backend routes:
  - `POST /telemetry/browser`
  - `GET /telemetry/browser/status`
- Telemetry stores metadata-only signals, not raw article bodies by default.
- Logic is in:
  - `backend/common/services/telemetry/browser_metadata.py`
  - `backend/server/routers/telemetry.py`
- Router is mounted in `backend/server/app.py`.

### Chrome extension

- A Chrome Manifest V3 extension was added under `browser-extension/`.
- It captures metadata only on opted-in domains.
- Captured fields include URL, title, hostname, timestamp, event type, dwell seconds, referrer host where available, and inferred topic tags.
- It stores consented domains and pending events locally.
- It can send telemetry to the backend.
- For interactive auth, it now expects an extension token generated from the web dashboard.
- It only allows non-HTTPS backend URLs for `localhost` / `127.0.0.1` local development.

### Auth changes

- The app now has real sign-up and sign-in pages.
- Interactive auth mode supports remembered sessions.
- Backend auth now uses:
  - server-backed session handling
  - cookie-based session support
  - bearer-token fallback for local frontend reliability
- An extension-specific token issuance route was added:
  - `POST /auth/extension-token`
- Relevant files include:
  - `backend/server/routers/auth.py`
  - `backend/common/services/auth/store.py`
  - `backend/common/services/auth/transports.py`
  - `backend/common/services/auth/resolver.py`
  - `backend/common/services/auth/providers/interactive.py`
  - `frontend/src/features/auth/*`
  - `frontend/src/services/http.ts`

### Frontend rebuild

- The dashboard was replaced with a newsroom shell in `frontend/src/pages/Dashboard.tsx`.
- Old stale UI pieces were removed, including earlier settings/auth layout components and local API-key plumbing that no longer fit the product direction.
- The dashboard now includes:
  - story prompt composer
  - persona switcher
  - mode switcher
  - all five AI-native surfaces
  - extension setup area
  - extension token generation UI

### Security and runtime hardening

- Backend security headers were added in `backend/server/app.py`.
- CORS defaults were updated to include `localhost` and `127.0.0.1` dev origins.
- Qdrant startup was made resilient so the app does not hard-crash when local vector storage is already locked by another process.
- Telemetry imports were adjusted to avoid import-time failures tied to Qdrant initialization.

## 3. Important Runtime Facts

- Preferred Python environment is `.venv312`.
- Typical backend start command:

```powershell
.\.venv312\Scripts\python.exe backend\main.py --mode server --auth-mode interactive
```

- Typical frontend start command:

```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

- Desktop mode still exists and desktop dependencies were installed into `.venv312`, but the main judged path is the web app.

## 4. Important Implementation Intent

- Do not regress the product back into a plain newsletter/article flow.
- Do not reintroduce stale template auth UI, fake social login, or placeholder settings panels unless explicitly requested.
- Preserve the extension’s privacy model:
  - per-domain opt-in
  - metadata only
  - no silent full-page scraping by default
- Preserve persona-native output differences.
- Preserve the structured newsroom response contract unless a deliberate API change is required.

## 5. If Making Further Changes

- Favor the AI-native newsroom experience over backward compatibility.
- Keep auth behavior consistent across sign-in, sign-up, remembered sessions, and extension token generation.
- Treat `401` responses on protected routes as auth-state issues first.
- Keep the browser extension aligned with backend telemetry and auth contracts.

## 6. Working Rule

Treat code as the source of truth over older docs if there is any mismatch. If you suspect an older document still describes the previous newsletter-era architecture, verify current behavior in the implementation before relying on it.
