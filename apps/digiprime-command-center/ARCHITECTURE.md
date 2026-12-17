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

## Connected workflows extension — December17,2026

[Connected workflows](https://app.digiprime.ai/operations/) adds a backend Google OAuth/PKCE connection path, tenant-bound AES-GCM token vault, exact account/content approvals, scheduled email/calendar actions and provider receipts. Current provider configuration and member authorization determine whether execution is available. The dedicated Google API client secret is still missing; no real account has been authorized or delivery verified. The earlier statements that no external execution path exists refer to the original sandbox, which remains separate. See [Google connection setup and boundaries](GOOGLE-CONNECTION-SETUP.md).

Gmail supports approved sending, not inbox monitoring or automatic reply detection. Calendar events target the primary calendar, check availability first and send no attendee invitations. Every dispatch revalidates the approving manager and account revision, caps daily actions, retains uncertain outcomes without retry and records its provider receipt. Live jobs and provider credentials are excluded from business snapshot restore. No production email or calendar operation was performed during development. Other provider-dependent services and payment processing remain separate outstanding work.

## Independent backup, owner alerts and payment adapters

Encrypted business copies now use a dedicated private R2 bucket outside the workspace database. Fourteen rotating daily slots are bound to each tenant and encrypted with a separate key; actual object bytes are read back and verified before a copy is marked successful. Managers with every workspace service can list, export or restore copies. Restore pauses queued external work; in-flight work must finish or be reviewed first. This is separate storage in the same Cloudflare account, not protection against loss of the entire account. Auth records/provider tokens are not exported; independent key/account recovery remains an operator responsibility.

Owner administration includes opt-in failure notifications through the configured transactional sender. Alerts disclose status counts and an administration link, with no customer content. Unchanged incidents are suppressed, attempts are rate-limited and uncertain notification delivery is not automatically retried. No real notification was sent during development.

Stripe checkout, hosted subscription management and signed webhook verification are implemented. They remain unavailable until the merchant secret, private subscription price and webhook secret are configured. Live mode also requires an explicit operator flag. Checkout return URLs never prove payment, pending/ambiguous attempts cannot create duplicate sessions, and subscription identity is verified against the provider. These billing records do not automatically grant services or enable external workflows. No real checkout or charge was performed.
