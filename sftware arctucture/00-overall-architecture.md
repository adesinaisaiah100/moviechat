# Overall Architecture

```mermaid
flowchart LR
  U["User (Web/Mobile Browser)"] --> FE["Next.js Frontend (App Router)"]
  FE --> API["API Routes (/api/*)"]
  API --> ORCH["AI Orchestrator"]
  ORCH --> LLM["OpenRouter LLM (Tool Calling)"]
  ORCH --> PVD["Provider Adapters (TMDB/Trailer/Reviews/Sources)"]
  API --> SVC["Domain Services"]
  SVC --> REPO["Repositories"]
  REPO --> SB["Supabase (Postgres + Auth + RLS)"]
  SVC --> CACHE["Cache Layer (Supabase table / Redis-ready)"]
  API --> OBS["Logging + Rate Limit + Error Handling"]
```

## Notes
- Conversational UI sends prompts to `/api/chat`.
- Orchestrator builds tool plans, executes providers, and normalizes blocks.
- Services persist sessions/messages/library and reuse cached provider results.
