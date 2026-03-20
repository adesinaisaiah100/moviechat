# Deployment and Security Architecture

```mermaid
flowchart TD
  DEV["Developer"] --> GH["GitHub Repository"]
  GH --> VC["Vercel Build + Deploy"]
  VC --> APP["Next.js Runtime"]
  APP --> SB["Supabase (DB + Auth)"]
  APP --> OR["OpenRouter API"]
  APP --> EXT["External Data Providers"]

  SEC1["Env Secrets (Vercel)"] --> APP
  SEC2["RLS Policies (Supabase)"] --> SB
  SEC3["Route Validation + Rate Limits"] --> APP
  SEC4["Error Boundaries + Audit Logs"] --> APP
```

## Notes
- Production uses Vercel environment secrets for all provider keys.
- Supabase RLS enforces per-user access to sessions/library data.
- Rate limiting and validation protect public API routes.
