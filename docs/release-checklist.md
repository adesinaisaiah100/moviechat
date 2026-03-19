# Release Checklist (Phase 5)

## Functional
- [ ] Chat prompt submission works end-to-end.
- [ ] Session is persisted and restored after page refresh.
- [ ] Sidebar lists sessions with title, preview, and timestamp.
- [ ] Clicking a session loads its message history.
- [ ] Movie save action persists to library API.
- [ ] Library API can list, save, and delete items.

## API Hardening
- [ ] Rate limits return `429` with retry metadata when exceeded.
- [ ] Validation failures return `422` with structured error payloads.
- [ ] Server errors return `500` without leaking sensitive internals.

## Reliability
- [ ] Route-level error boundary shows retry action.
- [ ] Global error boundary can recover application shell.
- [ ] Chat history endpoint handles missing/invalid session ID cleanly.

## Performance
- [ ] Cache hit/miss values appear in chat response meta.
- [ ] Repeated queries hit cache and reduce provider work.

## Quality Gates
- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] Manual smoke test for desktop and mobile layouts.

## Operational Notes
- [ ] Confirm `MOVIECHAT_DB_PATH` strategy for target environment.
- [ ] Decide migration plan from local JSON DB to production datastore.
- [ ] Document backup/cleanup procedure for persisted chat data.
