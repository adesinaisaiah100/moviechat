# Vercel Deployment Setup

This guide covers production deployment for MovieChat on Vercel with Supabase, OpenRouter, and Upstash.

## 1) Create services
- Supabase project (database + auth)
- Upstash Redis database (REST API)
- OpenRouter account + model access
- TMDB API key

## 2) Apply DB migration
Run SQL from:
- `supabase/migrations/20260319_moviechat_init.sql`

You can use Supabase SQL Editor or CLI.

## 3) Configure Vercel environment variables
Set these in Vercel Project Settings -> Environment Variables:

- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`
- `OPENROUTER_BASE_URL` (default: `https://openrouter.ai/api/v1`)
- `TMDB_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Optional fallback envs:
- `MOVIECHAT_DB_PATH` (local file DB fallback; not recommended for Vercel)

## 4) Auth token flow
The API requires authentication.
- Frontend must send `Authorization: Bearer <supabase_access_token>`.
- In local dev/non-production only, `x-dev-user-id` is accepted.
- The Settings page (`/settings`) now supports sign-in/sign-up/sign-out via Supabase Auth and auto-syncs the access token into API headers.

## 5) RLS policy checks
Validate these after migration:
- Users can only read/write their own `chat_sessions` and `saved_movies`.
- `chat_messages` are only accessible through owned sessions.
- `movies` is readable by authenticated users.
- `provider_cache` stays service-role managed.

Quick sanity checks:
```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
```

## 6) Production readiness checks
- `npm test`
- `npm run build`
- Verify routes:
  - `/api/chat`
  - `/api/chat/history`
  - `/api/chat/sessions`
  - `/api/library`

## 7) Vercel deploy
- Connect Git repo to Vercel
- Set `Production` env vars
- Deploy
- Smoke test with a real Supabase-authenticated token

## 8) Post-deploy verification
- Chat prompt persists messages and sessions in Supabase
- Library save/list/delete works per authenticated user
- Rate limiting reports 429 on sustained burst
- Session history sidebar loads from `/api/chat/sessions`
