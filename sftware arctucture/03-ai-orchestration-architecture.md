# AI Orchestration Architecture

```mermaid
flowchart LR
  IN["User Prompt"] --> INT["Intent Router"]
  INT --> PLAN["Tool Planner"]
  PLAN --> SEL["Provider Selection"]
  SEL --> T1["TMDB Adapter"]
  SEL --> T2["Trailer Adapter"]
  SEL --> T3["Reviews Adapter"]
  SEL --> T4["Watch Source Adapter"]
  PLAN --> LLM["OpenRouter Model (Tool-Call Capable)"]
  T1 --> NORM["Normalizer"]
  T2 --> NORM
  T3 --> NORM
  T4 --> NORM
  LLM --> NORM
  NORM --> OUT["Structured Output (text + uiBlocks + actions)"]
```

## Notes
- Intent parsing controls whether to search, fetch details, or save library items.
- Planner defines tool order and fallback behavior.
- Normalizer guarantees frontend-safe payloads.
