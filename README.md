# forreal

**Real-time messaging paired with an AI communication coach that reads tone, intent, and conversational momentum.**

`forreal` combines a responsive, tactile messaging interface (curved bubble tails, spring tapbacks, Undo Send, audio waveforms, polls, stories, group threads, and voice/video calls) with a per-room AI Coach powered by **Groq (`llama-3.3-70b-versatile`)** and a deterministic local fallback engine.

---

## Architecture

```mermaid
flowchart LR
    UI["Next.js App Router UI<br/>(Frosted Vibrancy + Spring Motion)"] --> Store["Zustand Store<br/>(Per-Room State & Cache)"]
    Store --> Hook["useChat Dual-Mode Engine"]
    Hook -->|"Guest / Demo Mode"| Local["localStorage + Simulated Receipts/Replies"]
    Hook -->|"Authenticated Mode"| Supa["Supabase<br/>(Postgres CDC Realtime + RLS + Storage)"]
    UI --> API["POST /api/analyze"]
    API --> Norm["coachEngine.normalizeMessagesForAnalysis<br/>(60-msg sliding window + media tags)"]
    Norm -->|"GROQ_API_KEY set"| Groq["Groq Llama 3.3 70B<br/>(Strict JSON Mode)"]
    Norm -->|"No API Key / Offline"| Fallback["Heuristic Signal Scorer"]
```

For a deeper technical breakdown (RLS recursion prevention, optimistic UI invariants, and accessibility standards), see [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

---

## Capabilities

| Domain | Implemented Features |
| :--- | :--- |
| **Messaging** | 1:1 & Group chats, curved consecutive-message tails, `"Delivered"` / `"Read"` receipts, live 3-dot typing bubble, quoted replies, inline edits (`Edited`), `Undo Send` / `Delete for Me`, message pinning, starring, multi-select forwarding, and in-chat + global message search. |
| **Media & Interactive** | Photos & videos with native `<dialog>` lightbox, downloadable document cards, `MediaRecorder` audio voice notes with `1x / 1.5x / 2x` waveform playback, emoji picker, and live group polls. |
| **Social & Calls** | 24-hour Status Stories (viewer + reply-to-story), Voice & Video call overlay with mute/camera/timer controls and call history log. |
| **forreal Coach** | Per-room cached analysis (no cross-chat leaking), `Chill` / `Work` / `Love` modes, 5 tone presets (`Balanced`, `Witty`, `Warm`, `Direct`, `Flirty`), custom coaching goals, Engagement Score, Green/Red signals, Icebreakers, and 1-click **Draft** or **Send** replies. |
| **Security & Persistence** | Non-recursive Postgres RLS policies via `SECURITY DEFINER` `get_my_room_ids()`, zero client-exposed LLM secrets, plus full local Guest/Demo mode out of the box. |

---

## Project Structure

```text
forreal/
├── docs/
│   ├── ARCHITECTURE.md             # System design, RLS, and AI pipeline documentation
│   ├── ci-workflow.example.yml     # Ready-to-use GitHub Actions CI template
│   └── db/schema.sql               # Postgres tables, triggers, storage notes, and RLS policies
├── scripts/
│   ├── check_models.mjs            # Groq model availability diagnostic
│   ├── test_groq.mjs               # Groq JSON inference smoke check
│   └── test_realtime.mjs           # Supabase CDC realtime subscription check
└── src/
    ├── app/
    │   ├── api/analyze/route.ts    # AI Coach endpoint (Groq + local fallback)
    │   ├── login/page.tsx          # Email, Google OAuth, and Guest entry
    │   ├── setup-profile/page.tsx  # First-time profile onboarding
    │   └── page.tsx                # Auth-gated landing or main workspace
    ├── backend/supabase/           # Browser & SSR Supabase clients
    ├── frontend/components/
    │   ├── call/                   # CallOverlay (audio/video call UI)
    │   ├── chat/                   # ChatWindow, MessageBubble, MessageActions, CoachPanel, ContactInfo
    │   ├── landing/                # Animated product showcase landing page
    │   ├── layout/                 # Left navigation rail, responsive layout, MotionConfig
    │   └── sidebar/                # Sidebar, StatusView, CallsView, StarredView, SettingsView
    └── logic/
        ├── coachEngine.ts          # Message normalizer, response sanitizer & heuristic fallback
        ├── coachEngine.test.ts     # Coach unit tests (node:test)
        ├── hooks/useChat.ts        # Dual-mode realtime & guest chat engine
        ├── store.ts                # Zustand state container
        ├── store.test.ts           # Store isolation & deduplication tests
        └── types.ts                # Shared domain contracts
```

---

## Quickstart

### 1. Install & Run (Zero-Config Guest Demo)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, click **Try Live Demo as Guest**, and explore multi-room chats, group polls, voice notes, stories, calls, and **forreal Coach** immediately.

### 2. Full Production Setup (Supabase + Groq)

1. Copy `env.example` to `.env.local`:
   ```bash
   cp env.example .env.local
   ```
2. Populate `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GROQ_API_KEY` (when omitted, `/api/analyze` automatically falls back to the local heuristic scorer)
3. Apply `docs/db/schema.sql` in the Supabase SQL Editor, enable Realtime replication for `messages`, `rooms`, and `profiles`, and create a public Storage bucket named `media`.

---

## Quality & Verification

```bash
npm run check   # Runs TypeScript typecheck, ESLint, and Node unit tests
npm run build   # Verifies production Next.js Turbopack build
```
