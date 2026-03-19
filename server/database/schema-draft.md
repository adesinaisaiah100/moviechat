# Database Schema Draft (Phase 1)

This draft defines the first-pass data model for MovieChat.

## Tables

### users
- id (uuid, pk)
- email (text, unique, not null)
- created_at (timestamptz, not null)

### chat_sessions
- id (uuid, pk)
- user_id (uuid, fk -> users.id, nullable for guest sessions)
- title (text, nullable)
- created_at (timestamptz, not null)
- updated_at (timestamptz, not null)

### chat_messages
- id (uuid, pk)
- session_id (uuid, fk -> chat_sessions.id, not null)
- role (text, not null) -- user | assistant | system
- content (text, not null)
- payload_json (jsonb, nullable) -- stores structured ui blocks and metadata
- created_at (timestamptz, not null)

### movies
- id (uuid, pk)
- canonical_title (text, not null)
- release_year (int, nullable)
- overview (text, nullable)
- poster_url (text, nullable)
- backdrop_url (text, nullable)
- rating (numeric(3,1), nullable)
- runtime_minutes (int, nullable)
- genres_json (jsonb, not null default '[]')
- created_at (timestamptz, not null)
- updated_at (timestamptz, not null)

### movie_external_ids
- id (uuid, pk)
- movie_id (uuid, fk -> movies.id, not null)
- source (text, not null) -- tmdb | imdb | provider-name
- external_id (text, not null)
- created_at (timestamptz, not null)

### saved_movies
- id (uuid, pk)
- user_id (uuid, fk -> users.id, not null)
- movie_id (uuid, fk -> movies.id, not null)
- tags_json (jsonb, not null default '[]')
- saved_at (timestamptz, not null)

### provider_cache
- id (uuid, pk)
- cache_key (text, unique, not null)
- source (text, not null)
- response_json (jsonb, not null)
- status (text, not null) -- success | stale | failed
- expires_at (timestamptz, not null)
- created_at (timestamptz, not null)
- updated_at (timestamptz, not null)

## Index Plan
- users(email)
- chat_sessions(user_id, updated_at)
- chat_messages(session_id, created_at)
- movies(canonical_title, release_year)
- movie_external_ids(source, external_id)
- saved_movies(user_id, saved_at)
- provider_cache(cache_key)
- provider_cache(expires_at)

## Relationship Notes
- One user can own many chat sessions.
- One chat session has many chat messages.
- One user can save many movies.
- One movie can map to many external IDs.
- provider_cache is source-specific and query-keyed.
