# Frontend Architecture

```mermaid
flowchart TD
  A["app/layout.tsx"] --> B["Navigation (Desktop + Mobile Drawer)"]
  A --> C["app/page.tsx (Chat Screen)"]
  C --> D["ChatShell"]
  D --> E["MessageBubble"]
  D --> F["BlockRenderer"]
  F --> G["MovieCard"]
  F --> H["TrailerModal"]
  D --> I["Session History Loader"]
  D --> J["Auto-Scroll + Keyboard UX"]

  K["lib/api/chat.ts"] --> L["/api/chat"]
  M["lib/api/history.ts"] --> N["/api/chat/history + /api/chat/sessions"]
  O["lib/api/library.ts"] --> P["/api/library"]
  Q["lib/api/auth.ts"] --> R["/auth + Supabase Auth"]
```

## Notes
- UI is block-driven: backend returns normalized `uiBlocks`.
- Session list is accessible from side navigation (including mobile drawer).
- Refresh restore loads prior messages by `sessionId`.
