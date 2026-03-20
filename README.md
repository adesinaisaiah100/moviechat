# MovieChat

MovieChat is a conversational movie discovery app built with Next.js.
The product is designed around a chat-first user experience where the backend returns structured UI payloads (not plain text only), and the frontend renders dynamic components like movie cards, actions, and trailer views.

## Project Objectives
- Build a chat-driven movie assistant experience.
- Keep backend orchestration modular and provider-agnostic.
- Use typed contracts between backend and frontend.
- Implement phase-by-phase delivery with traceable reports.

## Current Stack
- Next.js (App Router)
- React
- TypeScript
- Framer Motion
- Lucide React

## Planned Architecture
- Frontend: chat UI, block renderer, movie cards, trailer modal, library views.
- API Layer: typed routes for chat, health, movies, and library actions.
- Orchestration Layer: intent handling, tool planning, data normalization, response synthesis.
- Provider Layer: pluggable provider adapters behind a shared interface.
- Data Layer: persistence for users, sessions, messages, saved items, and cache.

## Directory Layout
- `/app` - Next.js routes and API route handlers.
- `/components` - Reusable UI components.
- `/lib` - shared client/server helpers and constants.
- `/server` - orchestration, providers, schemas, services, utilities.
- `/types` - shared domain and contract types.
- `/phases` - implementation plans by phase.
- `/reports` - mapped implementation reports for each phase.

## Phase Plan Files
- `phases/README.md`
- `phases/phase-01-foundation.md`
- `phases/phase-02-core-chat-ui.md`
- `phases/phase-03-orchestration-and-tools.md`
- `phases/phase-04-library-and-persistence.md`
- `phases/phase-05-polish-and-release.md`

## Report Files (Mapped 1:1)
- `reports/report-01-phase-01.md`
- `reports/report-02-phase-02.md`
- `reports/report-03-phase-03.md`
- `reports/report-04-phase-04.md`
- `reports/report-05-phase-05.md`

## Phase-to-Report Mapping
- Phase 1 -> Report 01
- Phase 2 -> Report 02
- Phase 3 -> Report 03
- Phase 4 -> Report 04
- Phase 5 -> Report 05

## Implementation Workflow
1. Open the target phase file in `/phases`.
2. Implement only the in-scope deliverables.
3. Track all errors, fixes, and validations in the mapped `/reports` file.
4. Mark risks and blockers explicitly.
5. Do not begin the next phase until current report sign-off is complete.

## Report Requirements (Per Phase)
Every phase report must include:
- implementation summary
- errors encountered
- root causes
- fix details
- validation evidence
- files changed
- remaining risks
- sign-off status

## Conventions
- Keep contracts typed and schema-validated.
- Keep provider integrations behind interfaces.
- Prefer deterministic services for tool execution.
- Keep UI rendering driven by structured payloads.

## Local Development
Install dependencies:

```bash
npm install
```

Run development server:

```bash
npm run dev
```

Build for production check:

```bash
npm run build
```

## Provider Configuration

MovieChat supports multiple movie data adapters via environment variables.

- `MOVIE_PROVIDER=moviebox` uses the Moviebox adapter.
- If `MOVIE_PROVIDER` is not set to `moviebox`, the app uses TMDB when `TMDB_API_KEY` is present.
- If neither is configured, the app falls back to the mock provider.

Optional Moviebox settings:

- `MOVIE_PROVIDER_BASE_URL` (default: `https://moviebox.ph`)

Example `.env.local`:

```bash
MOVIE_PROVIDER=moviebox
MOVIE_PROVIDER_BASE_URL=https://moviebox.ph
```

## Deployment
- [Vercel Deployment Setup](docs/deployment-vercel.md)
- [Supabase Migration SQL](supabase/migrations/20260319_moviechat_init.sql)
- [Migration Apply Guide](scripts/apply-supabase-migration.md)

## Project Status
- Planning system installed.
- Phase and report scaffolding complete.
- Ready to start Phase 1 implementation after approval.
