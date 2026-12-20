# Ops Queue

A small internal web app for QuickOps where a coordinator can inspect incoming requests, add new ones, filter the queue, and run skill/capacity-based assignment across agents.

Built with Next.js (App Router), TypeScript, SQLite (`better-sqlite3`), TanStack React Query, and Tailwind CSS.

## Running locally

Requirements: Node.js 20+ (developed on Node 24) and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. On the first API request, SQLite initializes `data/ops-queue.db` and seeds the 3 agents and 9 unassigned requests from `seed.json`.

### Environment variables

No `.env` is required for local development. If you want to store the SQLite file somewhere else, copy `.env.example` to `.env` and set `DB_PATH`:

```env
DB_PATH=data/ops-queue.db
```

To reset back to the initial seeded state, stop the server, delete `data/ops-queue.db` (plus `-wal`/`-shm` if present), and restart.

## Scripts

- `npm run dev` — start the Next.js dev server
- `npm run build` — production build
- `npm start` — run the production build
- `npm test` — run unit/integration tests (`node:test` via `tsx`)
- `npm run lint` — run ESLint
- `npm run typecheck` — run `tsc --noEmit`
- `npm run format` / `npm run format:check` — Prettier formatting

## API endpoints

All database access stays inside server-side helpers called by these route handlers. The UI communicates with them through React Query hooks (`src/hooks/useOpsQueue.ts`).

- `GET /api/agents` — returns `{ agents }`, including `assignedPoints`, `remainingPoints`, and `assignedCount` computed from current requests.
- `GET /api/requests` — returns `{ requests }` ordered by priority, creation time, then request ID. Optional query params:
  - `priority`: `1`, `2`, `3`, or `all`
  - `status`: `all`, `assigned`, `unassigned`, `pending`, `no_matching_skill`, or `no_capacity`
- `POST /api/requests` — validates and inserts a new unassigned request. Server generates `id` (`R###`) and `createdAt` (ISO timestamp). Returns `201 { request }` or `400 { error, fieldErrors }`.
- `POST /api/assign` — runs assignment inside a SQLite transaction and returns `{ newlyAssignedCount, unassignedIds }`.

### Validation rules

- `title`: trimmed string, 3–120 characters
- `priority`: integer `1`, `2`, or `3` (`1` is highest)
- `skill`: `api`, `ui`, `data`, or `security`
- `effortPoints`: integer `1`–`5`

## How assignment works

When `POST /api/assign` runs, it leaves already-assigned requests untouched (keeping their effort counted against their agent's capacity) and iterates through all unassigned requests in order:

1. Lowest `priority` number first (`1`, then `2`, then `3`)
2. Oldest `createdAt` timestamp first
3. Lowest request ID (natural numeric order)

For each request:

- Filter agents who have the required skill. If none do, record `no_matching_skill`.
- Filter those skilled agents to the ones with `remainingPoints >= effortPoints`. If none fit, record `no_capacity`.
- Otherwise, pick the agent who would have the most capacity left after taking the request, breaking ties by lowest agent ID.

Running assignment twice with no new requests produces `newlyAssignedCount: 0` and leaves every assignment and reason unchanged.

On the initial `seed.json` dataset, the first run assigns 6 requests:

- `R101` (P1, api, 3) → `A2` (Dev, 2 left)
- `R103` (P1, data, 2) → `A3` (Mira, 1 left)
- `R105` (P1, security, 1) → `no_matching_skill`
- `R102` (P2, ui, 2) → `A1` (Anika, 2 left)
- `R106` (P2, api, 3) → `no_capacity`
- `R107` (P2, ui, 2) → `A1` (Anika, 0 left)
- `R108` (P2, data, 3) → `no_capacity`
- `R104` (P3, api, 1) → `A2` (Dev, 1 left)
- `R109` (P3, data, 1) → `A2` (Dev, 0 left — ties `A3`, wins on lower ID)

Remaining unassigned: `["R105", "R106", "R108"]`.

## Project structure

```text
seed.json                 Initial agents and requests
src/
  db/
    db.ts                 SQLite connection, WAL setup, request ID generator
    init.ts               Schema creation
    seed.ts               One-time transactional seed loader
  lib/
    types.ts              Shared domain and filter types
    validation.ts         Shared request validator (used by API and form)
    queries.ts            SQLite query helpers and sort comparators
    assignment.ts         Transactional assignment engine
    api.ts                Typed fetch helpers and ApiError
  hooks/
    useOpsQueue.ts        React Query hooks and cache invalidation
  components/
    providers.tsx         QueryClientProvider wrapper
    OpsQueueDashboard.tsx Main page orchestrator
    AgentCapacityStrip.tsx Agent capacity cards
    CreateRequestForm.tsx New request form with inline validation
    QueueList.tsx         Filters, desktop table, mobile cards
    StatusBadges.tsx      Priority, skill, and assignment chips
  app/
    page.tsx              Renders OpsQueueDashboard (no direct DB imports)
    api/                  GET /api/agents, GET/POST /api/requests, POST /api/assign
tests/
  ops-queue.test.ts       Validation, seeding, assignment, filters, restart persistence
```

## Notes and tradeoffs

- **SQLite + `better-sqlite3`:** Keeps persistence local with zero external services, and WAL mode makes repeated reads/writes reliable. A global singleton avoids opening extra connections during Next.js dev hot reloads.
- **Seed guard:** Seeding is tracked via a `meta` row (`seeded = '1'`), so restarting against an existing DB never duplicates or resets data.
- **Shared validation:** The create-request form reuses `validateCreateRequest` for quick feedback, while `POST /api/requests` remains the source of truth and returns field-level errors on bad input.
- **ID ordering:** Natural numeric sorting (`localeCompare` with `{ numeric: true }`) is used so IDs like `R1000` or `A10` sort after `R999` and `A2` instead of lexicographically before them.
- **Responsive layout:** On `md+` screens the queue renders as a table alongside a sticky form sidebar; on narrow screens it stacks cleanly and switches the queue to cards so no horizontal scrolling is needed.
