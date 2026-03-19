# Phase 2 - Core Chat UI and Rendering Engine

## Goal
Deliver the interactive chat interface and dynamic block renderer for movie responses.

## Scope
- Build chat screen layout and message feed.
- Implement render engine for structured UI blocks.
- Create movie card component system.
- Add trailer modal flow.

## Deliverables
- Chat page with responsive desktop/mobile behavior.
- Message model bound to structured backend payload.
- UI blocks: `movie_list`, `movie_highlight`, `review_summary`, `action_row`.
- Trailer modal integrated with embed-safe rendering.

## Detailed Tasks
1. Build chat layout shell.
2. Build message bubble components.
3. Build typed block renderer switch-map.
4. Build movie card with poster, metadata, and actions.
5. Add trailer modal with close/escape behavior.
6. Add loading/empty/error UI states.
7. Add optimistic message send behavior.

## Acceptance Criteria
- User can send prompt and receive rendered card blocks.
- Trailer opens and closes cleanly.
- Layout is mobile and desktop friendly.
- Build passes without type errors.
