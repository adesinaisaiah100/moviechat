# Data and Persistence Architecture

```mermaid
erDiagram
  chat_sessions ||--o{ chat_messages : "has"
  movies ||--o{ saved_movies : "referenced by"
  chat_sessions ||--o{ saved_movies : "owned by session user"
  movies ||--o{ provider_cache : "cache key relates to movie"

  chat_sessions {
    uuid id
    uuid user_id
    text title
    timestamptz created_at
    timestamptz updated_at
  }
  chat_messages {
    uuid id
    uuid session_id
    text role
    jsonb content
    jsonb ui_blocks
    timestamptz created_at
  }
  movies {
    uuid id
    text external_id
    text title
    int release_year
    jsonb metadata
  }
  saved_movies {
    uuid id
    uuid user_id
    uuid movie_id
    timestamptz created_at
  }
  provider_cache {
    uuid id
    text cache_key
    jsonb payload
    timestamptz expires_at
  }
```

## Notes
- Supabase migration creates base tables and indexes.
- Cache-first lookup reduces repeated provider calls.
- Sessions/messages power history replay.
