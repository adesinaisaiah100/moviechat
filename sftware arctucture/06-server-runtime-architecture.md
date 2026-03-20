# Server Runtime Architecture

```mermaid
sequenceDiagram
  participant UI as "Client UI"
  participant API as "Next API Route"
  participant SVC as "Chat Service"
  participant ORC as "Orchestrator"
  participant REP as "Repositories"
  participant DB as "Supabase"
  participant LLM as "OpenRouter/Providers"

  UI->>API: POST /api/chat
  API->>API: validate + rate limit
  API->>SVC: executeChatRequest()
  SVC->>REP: load/create session
  REP->>DB: read/write session + messages
  SVC->>ORC: build plan + run tools
  ORC->>LLM: model/tool calls
  ORC-->>SVC: normalized response
  SVC->>REP: persist assistant output
  REP->>DB: insert message/uiBlocks
  SVC-->>API: response payload
  API-->>UI: text + uiBlocks + session metadata
```

## Notes
- API layer remains stateless; persistence is delegated to repositories.
- Session continuity is preserved across refresh by `sessionId`.
