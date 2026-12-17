# Architecture and execution boundaries

```mermaid
flowchart LR
  A[Member browser] --> B[Worker: Origin, rate and session checks]
  B --> C[AuthGate: verified identities and membership]
  B --> D[Workspace Durable Object: SQLite business records]
  D --> E[Validated workflow operations and approvals]
  D --> F[Usage reservations]
  F --> G[Shared quota coordinator]
  G --> H[Groq Free]
  D --> I[Daily business snapshots]
  J[Hourly cloud schedule] --> C
```

## Identity and workspace routing

AuthGate stores code challenges, hashed sessions, stable account IDs, Google nonce/link records, membership assignments and owner audit metadata. A private configuration seeds the directory; owner-managed database assignments become authoritative when member mode is enabled. Only the configured owner receives platform administration. Provider and code verification converge on the same identity boundary.

The Worker obtains roles, individual service grants and the union of workspace services from AuthGate. It overwrites internal routing headers before contacting the assigned Durable Object. That object checks tenant/ownership, service scope and permissions before execution. Persistent members share a stable workspace assignment; viewer roles cannot mutate business data. Active owned previews may be adopted after separate ownership and membership checks. Signing out revokes identity without deleting member business data. Legacy visitor previews retain their temporary lifecycle.

## Business execution

`journey-engine.mjs` executes an allowlist of build/check, acceptance, inquiry, status and connection-plan commands. Configuration checks exercise real internal database records. Changing requirements invalidates prior acceptance. Approving a draft creates only an internal outbox record; one follow-up can run on a cloud alarm and a reply cancels it. No external message delivery occurs.

Dental operations maintain fictional contacts, appointment requests, conflicts and reminders. The platform module adds imported lead records, a manual finance ledger, saved planning briefs, connection requirements and manual invoice records. Planning forms do not connect providers or provision software. No customer payment is collected.

## AI and operational controls

General chat receives bounded business context and cannot execute arbitrary code. The member usage ledger reserves token/cost capacity before provider calls; a separate shared coordinator bounds daily free-provider use. Ambiguous work retains reservations. Current dispatch uses Groq Free, with no paid fallback. Future providers need priced reservations and their own limits before activation.

Cloud alarms retain up to seven daily business snapshots; failed captures back off rather than looping. Manager restore uses a digest-checked stored snapshot inside a transaction and preserves access/usage records. Snapshots live in the same database and are not independent disaster recovery. JSON export is available within documented row/size limits. Cloudflare native bookmarks are recorded when available, but a full native recovery rehearsal is outstanding.

An hourly Worker schedule stores actual asset readiness and Google configuration presence. Explicit failure logs and owner status are available; no external notification sink is connected. These checks cannot prove real sign-in, customer delivery or business outcomes.

## Local and deployment boundaries

The Node24 local adapter shares the workflow engine but uses development test accounts. It binds to loopback and is not the cloud identity implementation. Tests use temporary SQLite data and mocked providers; separate local Cloudflare runtime fixtures are private and never shipped.

Production publication uses the repository's required release gate, source/credential scans, exact public asset comparison and anonymous-access verification. Private member routes remain noindex and outside the sitemap. Real provider consent, payment accounts, offsite backup, recovery procedures, browser checks and customer acceptance remain separate setup requirements.
