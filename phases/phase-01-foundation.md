# Phase 1 - Foundation and Contracts

## Goal
Build the technical foundation so all later feature work can happen fast and safely.

## Scope
- Establish strict project structure for frontend, backend, providers, schemas, and services.
- Define the typed contract between backend and UI.
- Add configuration and environment validation.
- Add basic error-handling and logging utilities.
- Add API route stubs and health checks.

## Deliverables
- Folder structure finalized for scalable feature development.
- Shared TypeScript types for domain models.
- Zod schemas for API input/output validation.
- Provider interface contract and mock provider implementation.
- Base chat route returning deterministic structured JSON.
- Basic database schema draft (SQL or migration-ready model).
- Project-level docs updated.

## Detailed Tasks
1. Project structure
- Create `/components`, `/lib`, `/server`, `/types`, `/phases`, `/reports`.
- Inside `/server`, create `/providers`, `/services`, `/orchestrator`, `/schemas`, `/utils`.
- Inside `/lib`, create `/api`, `/constants`, `/helpers`.

2. Environment and config
- Define required env vars in `.env.example`:
  - `OPENAI_API_KEY`
  - `TMDB_API_KEY`
  - `YOUTUBE_API_KEY`
  - `DATABASE_URL`
  - optional provider-specific vars
- Add startup validation utility to fail fast on missing critical env vars.

3. Core domain model design
- Define normalized models:
  - `Movie`
  - `Trailer`
  - `ReviewSummary`
  - `AvailabilityOption`
  - `ChatMessagePayload`
  - `UIBlock`
- Keep IDs provider-agnostic with an `externalIds` map.

4. Chat response contract
- Define strict response shape:
  - `message`
  - `intent`
  - `movies`
  - `uiBlocks`
  - `actions`
  - `followUps`
  - `meta`
- Add Zod schema and inferred TypeScript type.

5. Provider architecture
- Define provider interface with methods:
  - `searchMovies`
  - `getMovieDetails`
  - `getTrailer`
  - `getReviews`
  - `getAvailability`
- Add mock provider returning static fixture data.
- Ensure orchestrator consumes interface, not implementation.

6. API foundation
- Build `GET /api/health`.
- Build `POST /api/chat` stub that:
  - validates input
  - calls mock orchestrator
  - returns schema-valid payload
- Add consistent error response format.

7. Logging and observability baseline
- Add utility for structured logs with request ID.
- Log route start, route end, provider call time, and failures.

8. Database draft
- Create initial schema document with tables:
  - `users`
  - `chat_sessions`
  - `chat_messages`
  - `movies`
  - `movie_external_ids`
  - `saved_movies`
  - `provider_cache`
- Add relationships and indexes plan.

9. Testing baseline
- Add minimal tests for:
  - schema validation
  - chat route success path
  - chat route invalid payload path
- Ensure tests are phase-gated and fast.

## Acceptance Criteria
- `npm run build` passes.
- Core schemas compile without `any` leakage.
- `/api/health` returns success.
- `/api/chat` returns a valid structured payload.
- Mock provider can return at least 3 sample movies.
- Phase 1 report completed with evidence.

## Out of Scope
- Real provider integration.
- Final cinematic UI polish.
- Full auth flow.

## Risks
- Overengineering types too early.
- Contract drift between API and UI.
- Slow progress if scope is not controlled.

## Exit Checklist
- [x] Folder structure created.
- [x] Shared types created.
- [x] Zod schemas created.
- [x] Provider interface + mock implemented.
- [x] API stubs implemented.
- [x] Logging utility added.
- [x] DB draft documented.
- [x] Baseline tests added.
- [x] Report file updated.
