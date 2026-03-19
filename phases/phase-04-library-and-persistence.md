# Phase 4 - Library, Persistence, and Caching

## Goal
Enable saved movies, conversation persistence, and performance caching.

## Scope
- Implement DB layer and repository services.
- Implement save/unsave/list library flows.
- Add provider response cache with TTL strategy.

## Deliverables
- Database migrations or schema deployment.
- API routes for library CRUD.
- Chat history persistence.
- Cache read-through/write-through behavior.

## Detailed Tasks
1. Implement DB connection and migrations.
2. Add repository layer for movies, sessions, saved movies.
3. Add `/api/library` endpoints.
4. Persist chat messages and request metadata.
5. Add cache keys and invalidation rules.
6. Add cache hit/miss monitoring.

## Acceptance Criteria
- Saved items persist and reload correctly.
- Cache improves repeated query latency.
- Data model supports future recommendation engine.
