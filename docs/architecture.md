# SponsorHub Architecture

SponsorHub is a Next.js (App Router) application with a PostgreSQL database
accessed through Prisma. The stack runs in two Docker containers
(`sponsorhub-app` on host port 3001, `sponsorhub-db` on host port 5433).

## Request flow

```mermaid
flowchart LR
    subgraph Browser
        UI["React client views<br/>(Dashboard, Sponsors,<br/>Agreements, Fulfillment)"]
    end
    subgraph "Next.js app (container sponsorhub-app, host port 3001)"
        Pages["Server pages<br/>(thin wrappers)"]
        API["REST API routes<br/>/api/sponsors<br/>/api/agreements<br/>/api/benefits<br/>/api/fulfillments<br/>/api/dashboard<br/>/api/health"]
        Services["Service layer<br/>(business rules,<br/>transactions, row locks)"]
        Validation["Zod validation"]
    end
    subgraph "PostgreSQL (container sponsorhub-db, host port 5433)"
        DB[("Prisma-managed schema<br/>Sponsor, Agreement,<br/>Benefit, Fulfillment")]
    end

    UI -->|"fetch (REST, AbortController,<br/>data-version refetch)"| API
    Pages --> UI
    API --> Validation --> Services
    Services -->|"Prisma Client"| DB
```

## Layers

1. **Server pages (thin wrappers)** — `src/app/page.tsx` and the
   `sponsors/`, `agreements/`, `fulfillment/` pages render the corresponding
   client view once and pass static options (e.g. filter choices) as props.
   They intentionally contain no data fetching.

2. **Client views** — `src/components/{dashboard,agreements,fulfillment,sponsors}/*View.tsx`
   own their data lifecycle: they fetch JSON from the REST API with
   `AbortController`-based cancellation and a sequence guard (stale responses
   are discarded), and keep the URL in sync via `history.replaceState` so
   filters are shareable.

3. **Data-version freshness** — `src/lib/data-version.ts` holds a module-level
   version counter exposed through `useSyncExternalStore`. Every mutating modal
   calls `bumpDataVersion()` after a successful request; open views subscribed
   through `useDataVersion()` refetch immediately, so all visible data reflects
   the mutation without manual page reloads. (The shared hook is
   `src/lib/use-client-fetch.ts`.)

4. **REST API routes** — `src/app/api/**/route.ts`. Each handler parses input
   with a Zod schema (`src/lib/validation.ts`), delegates to the service layer,
   and maps `ApiError` types to HTTP statuses (400 validation, 404 missing,
   409 business-rule conflict).

5. **Service layer** — `src/lib/services/*.ts` contains all business rules and
   database access. Multi-step mutations run inside
   `prisma.$transaction` with explicit row locks taken in a single consistent
   order (Agreement → Benefit) to prevent races such as a delivery landing on
   an agreement that is concurrently cancelled, or an agreement date change
   silently stranding benefit due dates.

6. **Prisma / PostgreSQL** — `prisma/schema.prisma` defines the four models and
   enums; migrations live in `prisma/migrations/`. The container runs
   `prisma migrate deploy` on start (non-destructive); seeding is a separate,
   idempotent manual step.

## Testing strategy

- **Service suites** (`npm test`, 55 tests): business rules, metrics, and
  concurrency regressions against an isolated `sponsorhub_test` database.
- **HTTP integration suite** (`npm run test:http`, 20 tests): boots the real
  production build on port 3100 against the same isolated database and verifies
  the full path HTTP → route → Zod → service → Prisma → PostgreSQL, including
  both end-to-end workflows and dashboard freshness after mutations.

## Key metrics semantics

- Fulfillment rate = delivered units ÷ committed units (per benefit; aggregated
  at agreement, sponsor, and dashboard level).
- "Active" KPIs count only `ACTIVE` agreements with
  `startDate ≤ today ≤ endDate`; sponsorship amounts count `ACTIVE` and
  `COMPLETED` agreements.
- The dashboard's "Agreement Start Year" filter attributes a cross-year
  agreement entirely to the year its `startDate` falls in.
