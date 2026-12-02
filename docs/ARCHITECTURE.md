# Architecture & Engineering Notes

## 1. Dual-Mode Messaging Engine (`useChat` + `useChatStore`)

`src/logic/hooks/useChat.ts` abstracts persistence behind a single reactive API consumed by all UI components:

- **Authenticated Mode (Supabase):**
  - Uses Postgres Change Data Capture (`postgres_changes` on `INSERT`, `UPDATE`, `DELETE` filtered by `room_id`) plus broadcast `typing` events.
  - Maintains `is_online` and `last_seen` via visibility-aware heartbeats.
  - Uploads images, videos, audio notes, and documents to the `media` Supabase Storage bucket with automatic DataURL fallback if Storage isn't provisioned yet.
- **Guest / Demo Mode:**
  - Persists rooms, messages, statuses, call logs, and blocked IDs in namespaced `localStorage` buckets keyed by the guest cookie ID.
  - Simulates realistic delivery (`sent` → `delivered` → `read`), typing indicators, and context-aware 1:1 & group replies.

## 2. Per-Room State Isolation

All AI Coach state (`roomModes`, `coachStyleByRoom`, `coachInsightsByRoom`) is indexed by `roomId` in `src/logic/store.ts`. Switching rooms never leaks insights, typing states, reply targets, or selection state across threads.

## 3. Non-Recursive Postgres Row-Level Security (`docs/db/schema.sql`)

Self-referential policies on `room_participants` trigger infinite recursion in PostgreSQL when querying membership. To prevent recursion while preserving strict tenant isolation, `docs/db/schema.sql` defines a `SECURITY DEFINER` helper:

```sql
create or replace function public.get_my_room_ids()
returns setof uuid
language sql
security definer
stable
as $$
  select room_id from public.room_participants where user_id = auth.uid();
$$;
```

All `SELECT` and `UPDATE` policies on `rooms`, `room_participants`, and `messages` reference `public.get_my_room_ids()`.

## 4. AI Coach Pipeline (`src/logic/coachEngine.ts` + `/api/analyze`)

1. **Normalization (`normalizeMessagesForAnalysis`):** Slices to the latest 60 non-deleted messages, labels group senders individually, and replaces media/document URLs with semantic tags (`[Sent a photo]`, `[Sent a voice message]`, `[Shared a document: ...]`, `[Created a poll: ...]`).
2. **Inference:** Sends structured context (`mode`, `style`, `userPrompt`, `isGroup`) to Groq `llama-3.3-70b-versatile` with `response_format: { type: "json_object" }`.
3. **Sanitization (`normalizeGroqResponse`):** Clamps `interestScore` to `[0, 100]` and caps array lengths (`redFlags`/`greenFlags` ≤ 2, `summary`/`suggestions` ≤ 3).
4. **Local Fallback (`buildLocalFallbackAnalysis`):** If `GROQ_API_KEY` is unset, computes deterministic engagement scores and flags from question density, emoji/warmth markers, turn balance, and terse-reply heuristics.

## 5. UI, Motion & Accessibility

- **Color Schemes:** `:root` sets `color-scheme: light dark` alongside explicit `.light` and `.dark` CSS tokens and `<meta name="color-scheme">` via Next.js `viewport`.
- **Top-Layer Modals:** Modals (Forward, New Group, Poll Creator, Lightbox, Message Details, Delete Confirmation, Status Viewer) use native `<dialog>` with `.showModal()`, `closedby="any"`, and `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop`.
- **Reduced Motion:** `MotionConfig reducedMotion="user"` wraps Framer Motion trees, and CSS keyframe animations (such as typing dots) are scoped inside `@media (prefers-reduced-motion: no-preference)`.
