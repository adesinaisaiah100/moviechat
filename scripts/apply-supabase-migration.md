# Apply Supabase Migration

## Prerequisites
- Supabase project created
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` configured in `.env`
- SQL migration available at `supabase/migrations/20260319_moviechat_init.sql`

## Option 1: Supabase Dashboard
1. Open Supabase project dashboard.
2. Go to SQL Editor.
3. Paste contents of `supabase/migrations/20260319_moviechat_init.sql`.
4. Run query.

## Option 2: Supabase CLI
```bash
supabase db push
```

## Verify
Run these checks in SQL editor:
```sql
select count(*) from public.chat_sessions;
select count(*) from public.chat_messages;
select count(*) from public.movies;
select count(*) from public.saved_movies;
select count(*) from public.provider_cache;
```
