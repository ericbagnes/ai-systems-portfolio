# DigiPrime Command Center

A conversation-led business workspace with invited member access, an email/CRM workflow foundation and a fictional dental CRM.

**[Open the app](https://app.digiprime.ai/)** · [Member settings](https://app.digiprime.ai/settings/) · [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Member access

Returning members sign in at `/`; `/?join=1` explains requesting access. Google Identity Services and CAPTCHA-protected single-use email codes use the same enabled membership directory. Missing configuration fails closed. Google sign-in requires an authoritative Gmail or hosted Google Workspace identity. A personal Gmail address is not automatically an owner of a separate business address. No reusable owner password is enabled; Apple sign-in is not implemented.

Service grants choose the Dental workspace, Command Center or shared hub. A saved introduction appears once per verified account. The configured owner can manage enabled memberships, service assignments, shared workspaces and manager/member/viewer roles at `/admin/`. Adding a member does not send an invitation email. Billing status is an administrative record; it does not charge anyone or automatically enforce subscriptions.

## Working capabilities

- Persistent member workspace records survive logout and new sessions. Login sessions still expire. Existing owned active previews can be adopted without losing business records. Legacy visitor previews remain temporary.
- Guided email/CRM configuration, five backend execution checks, example inquiries, approval drafts, one follow-up and explicit outcome acceptance. These use internal records; approving a draft never sends customer email.
- Fictional dental contacts, appointment requests, provider conflict checks, callbacks, reminder drafts and clinic settings. Use fictional information only; this is not connected to practice-management systems or suitable for real patient records.
- Validated, deduplicated imported lead lists and a manual income/expense ledger with separate currency totals. Lead sourcing and bank feeds are not connected.
- Saved outreach, calendar, website/SEO and receptionist briefs. These collect required information and retain plans; they do not deploy websites, book calendars or operate phones.
- Member settings for usage, business snapshots, JSON export/restore, connection plans, manual invoice records and unresolved operational events.

## Usage and recovery

General AI chat uses Groq Free with no paid fallback. Each member workspace has a $100 monthly accounting ceiling, one million tokens and 1,000 attempted general AI calls. A shared daily free-provider quota also applies. Reservations precede provider dispatch; ambiguous failures retain their reservation. Current free-provider cost is zero. The ceiling does not cover hosting, email, phone, bank or other future provider charges; each integration needs its own spending control before activation.

Daily business snapshots retain the latest seven copies in the same workspace database. Manager/owner export and restore require access to every service in that workspace. Exports are capped at 5,000 rows per table and 2.5 MB; excess fails rather than silently truncating. Restore checks the digest and workspace, preserves usage/security records, creates a pre-restore snapshot and pauses pending workflow work for review. These snapshots are not an independent offsite backup. Native Cloudflare recovery and disaster recovery across deleted accounts have not been rehearsed.

An hourly cloud task records asset readiness and Google configuration for owner review. Backup failures use bounded retry delays and a single unresolved event. Cloud runtime error logging is enabled; no external alert destination is connected.

## Run and test locally

Node 24+ is required:

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:4178. The local adapter supports private workflow test accounts; it does not implement the cloud membership boundary and must not be exposed publicly. The cloud adapter is `cloud-worker.mjs` with SQLite Durable Objects. Provider credentials belong only in a private environment store. Use your own account, domain and owner configuration when deploying a fork.

## Verification and remaining setup

The regression suite covers workflow outcomes, approval/replay behavior, identity/signature verification, service and tenant isolation, role enforcement, persistence, revocation, usage caps, backup restore, provider failures and Google button loading policy. Providers are mocked and test records are fictional. The actual Cloudflare local runtime is checked separately; automated checks do not establish browser appearance or real login success.

A real human Google sign-in and CAPTCHA/email-code walkthrough remain unverified. Live customer email/calendar/phone connections, payment processing, provider-specific spending controls, independent backup storage, external alert delivery, recovery procedures and real-business acceptance still require setup. No production external workflow is activated by an accepted internal demonstration. The member application is intentionally noindex and excluded from the public sitemap.

Built by [Eric Bagnes](https://github.com/ericbagnes) for [DigiPrime](https://digiprime.ai/). Fonts: JetBrains Mono and Public Sans; licenses are in `public/assets/fonts/licenses/`.

## Connected workflows extension — December17,2026

[Connected workflows](https://app.digiprime.ai/operations/) adds a backend Google OAuth/PKCE connection path, tenant-bound AES-GCM token vault, exact account/content approvals, scheduled email/calendar actions and provider receipts. Current provider configuration and member authorization determine whether execution is available. The dedicated Google API client secret is still missing; no real account has been authorized or delivery verified. The earlier statements that no external execution path exists refer to the original sandbox, which remains separate. See [Google connection setup and boundaries](GOOGLE-CONNECTION-SETUP.md).

Gmail supports approved sending, not inbox monitoring or automatic reply detection. Calendar events target the primary calendar, check availability first and send no attendee invitations. Every dispatch revalidates the approving manager and account revision, caps daily actions, retains uncertain outcomes without retry and records its provider receipt. Live jobs and provider credentials are excluded from business snapshot restore. No production email or calendar operation was performed during development. Other provider-dependent services and payment processing remain separate outstanding work.

## Independent backup, owner alerts and payment adapters

Encrypted business copies now use a dedicated private R2 bucket outside the workspace database. Fourteen rotating daily slots are bound to each tenant and encrypted with a separate key; actual object bytes are read back and verified before a copy is marked successful. Managers with every workspace service can list, export or restore copies. Restore pauses queued external work; in-flight work must finish or be reviewed first. This is separate storage in the same Cloudflare account, not protection against loss of the entire account. Auth records/provider tokens are not exported; independent key/account recovery remains an operator responsibility.

Owner administration includes opt-in failure notifications through the configured transactional sender. Alerts disclose status counts and an administration link, with no customer content. Unchanged incidents are suppressed, attempts are rate-limited and uncertain notification delivery is not automatically retried. No real notification was sent during development.

Stripe checkout, hosted subscription management and signed webhook verification are implemented. They remain unavailable until the merchant secret, private subscription price and webhook secret are configured. Live mode also requires an explicit operator flag. Checkout return URLs never prove payment, pending/ambiguous attempts cannot create duplicate sessions, and subscription identity is verified against the provider. These billing records do not automatically grant services or enable external workflows. No real checkout or charge was performed.
