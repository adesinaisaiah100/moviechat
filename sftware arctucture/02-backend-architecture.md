# Backend Architecture

```mermaid
flowchart TD
  REQ["Incoming Request"] --> VAL["Zod Validation Schemas"]
  VAL --> RL["Rate Limiter"]
  RL --> CTL["Route Handlers (app/api/*/route.ts)"]
  CTL --> SVC["Application Services"]
  SVC --> ORCH["Orchestrator (chat flow)"]
  SVC --> REPO["Repositories"]
  REPO --> DB["Supabase/Postgres"]
  SVC --> CACHE["Cache Service"]
  CTL --> RES["HTTP Response Helpers"]
  CTL --> ERR["Error Boundary + Logging"]
```

## Notes
- Thin routes, heavy service/repository layering.
- Validation, resilience, and logging are centralized.
- Health, chat, history, sessions, and library endpoints share the same patterns.
