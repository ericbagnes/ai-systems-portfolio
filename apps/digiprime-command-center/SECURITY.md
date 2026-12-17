# Application security controls

## Identity and authorization

The cloud app requires an enabled invited identity. Google RS256 ID tokens are checked with pinned JOSE, fixed provider keys, expected audience/issuer, expiration and authoritative verified email. A short-lived, one-use nonce binds sign-in to its initiating browser. Google sign-in requests no Gmail or Calendar authorization.

Email login requires server-verified CAPTCHA and a delivered single-use code. Codes expire after ten minutes, allow five guesses and are stored only as HMACs. CAPTCHA tokens are reserved before verification and cannot be replayed. The enterprise CAPTCHA adapter uses a dedicated server-side service account with the verifier role, fixed Google endpoints, hostname/age/validity checks and an 8,000-assessment monthly app cap. Provider or quota failure denies login. Legacy Turnstile and reCAPTCHA v2 adapters remain supported. The deployed provider and real human login evidence must be checked separately.

Opaque eight-hour identity cookies are Secure, HttpOnly and SameSite Strict; only their hashes are stored. Workspace cookies are signed and expire independently of persistent business data. Membership, tenant and service grants are checked on every request. Disabling a member revokes active identity sessions. No password or owner email bypass is enabled; MFA is not enforced by the application.

The configured owner alone manages member grants. Workspace roles are owner, manager, member and viewer, with default-deny operation checks. Manager access does not grant platform administration. Partial-service staff cannot read another service's business records, shared connection details or invoice amounts, export or restore a shared workspace, or run its other service jobs. Client role, tenant, identity and token fields cannot replace trusted server headers. Real external activation remains denied.

## Request and data protection

- HTTPS/approved hosts, explicit HTTP methods, bounded JSON bodies, Origin and CSRF checks, signed sessions and fail-closed IP rate limiting.
- Protected portal/settings/admin documents require identity; owner-only administration is also checked server-side.
- Restrictive CSP, per-document Google style nonce and a narrowly hashed vendor logo style; provider keys never enter public assets.
- Bounded authorization metadata logs without credentials, cookies, email-code values or message bodies. Runtime invocation logs are disabled; explicit health error logging is enabled.
- Private environment files, runtime data and keys stay out of Git. Commit/push hooks and repository security scanning must remain enabled.

## Recovery and operational limits

Daily snapshots and manual exports contain business data and must be handled privately. They exclude credentials, auth sessions, usage and access assignments. Restore is transactional, restricted to a stored same-workspace snapshot and full-service manager/owner access, verifies integrity and resets workflow acceptance. Usage cannot be refunded by restoring old business data. Snapshot creation limits and failed retries are explicit. Same-database snapshots do not protect against loss of the whole account; independent backup and native recovery rehearsal remain outstanding.

The $100 monthly AI ceiling applies to the integrated chat path with token/call reservations and no paid fallback. It does not enforce costs for disconnected third-party services. Manual billing records do not charge cards. Hourly asset/configuration checks are limited health evidence, not end-to-end sign-in or external provider tests. No external incident notification delivery is configured.

Dental records remain fictional. Real patient processing requires a separate privacy/security/vendor readiness review; this implementation is not a HIPAA certification or evidence of breach immunity. Real Google/CAPTCHA/email login, browser/mobile behavior, account recovery and external integration acceptance require additional verification.

Report security issues privately through [DigiPrime](https://digiprime.ai/). Never place credentials in a public issue.

## Connected workflows extension — December17,2026

[Connected workflows](https://app.digiprime.ai/operations/) adds a backend Google OAuth/PKCE connection path, tenant-bound AES-GCM token vault, exact account/content approvals, scheduled email/calendar actions and provider receipts. Current provider configuration and member authorization determine whether execution is available. The dedicated Google API client secret is still missing; no real account has been authorized or delivery verified. The earlier statements that no external execution path exists refer to the original sandbox, which remains separate. See [Google connection setup and boundaries](GOOGLE-CONNECTION-SETUP.md).

Gmail supports approved sending, not inbox monitoring or automatic reply detection. Calendar events target the primary calendar, check availability first and send no attendee invitations. Every dispatch revalidates the approving manager and account revision, caps daily actions, retains uncertain outcomes without retry and records its provider receipt. Live jobs and provider credentials are excluded from business snapshot restore. No production email or calendar operation was performed during development. Other provider-dependent services and payment processing remain separate outstanding work.

## Independent backup, owner alerts and payment adapters

Encrypted business copies now use a dedicated private R2 bucket outside the workspace database. Fourteen rotating daily slots are bound to each tenant and encrypted with a separate key; actual object bytes are read back and verified before a copy is marked successful. Managers with every workspace service can list, export or restore copies. Restore pauses queued external work; in-flight work must finish or be reviewed first. This is separate storage in the same Cloudflare account, not protection against loss of the entire account. Auth records/provider tokens are not exported; independent key/account recovery remains an operator responsibility.

Owner administration includes opt-in failure notifications through the configured transactional sender. Alerts disclose status counts and an administration link, with no customer content. Unchanged incidents are suppressed, attempts are rate-limited and uncertain notification delivery is not automatically retried. No real notification was sent during development.

Stripe checkout, hosted subscription management and signed webhook verification are implemented. They remain unavailable until the merchant secret, private subscription price and webhook secret are configured. Live mode also requires an explicit operator flag. Checkout return URLs never prove payment, pending/ambiguous attempts cannot create duplicate sessions, and subscription identity is verified against the provider. These billing records do not automatically grant services or enable external workflows. No real checkout or charge was performed.
