# Application access controls

## Current identity boundary

The public app requires an invited email identity before creating an expiring fictional-data workspace. Both requesting and verifying the email code require server-verified Cloudflare Turnstile (hostname, action, age and one-time use). Missing configuration fails closed. Email identity does not enable production business delivery, subscription verification, SSO or MFA.

## Enforced controls

- A server-assigned visitor role; profile fields, request headers and client-supplied role/workspace values cannot promote it.
- A default-deny permission map on every authenticated operation and allowlisted workflow command. A read-only role can only read its workspace and revoke its session. Unassigned member/admin roles receive no grants.
- HMAC-signed, expiring Secure/HttpOnly/SameSite=Strict cookies with a __Host prefix. Signing configuration must meet the minimum length requirement before sessions can be created.
- Workspace routing from the verified session. The Worker overwrites the internal workspace header; the destination object verifies that it owns the request.
- Origin and CSRF validation, explicit methods and JSON-body validation, HTTPS, approved hosts, security headers and fail-closed rate protection.
- A bounded per-workspace authorization audit log. It records canonical operation names, role, outcome and time; no cookies, provider keys, message bodies or raw unknown paths.
- Provider keys remain server-side. Public assets contain no credentials; private environment, source-control and runtime paths are not served. Commit/push hooks and GitHub Actions scan source/history.

## Limits

These are application-level demo permissions, not a configured Google Cloud IAM or production identity-provider deployment. Production members will need verified identity, tenant membership, role assignment, MFA policy, recovery/revocation and authorized account connections before access is enabled. Public repository scans do not prove absence of every possible secret or vulnerability.

## Verification

The focused checks include forged/expired sessions, workspace isolation, client role escalation, forged workspace headers, denied privileged routes, read-only permissions, missing rate protection, weak signing configuration and malformed transport requests. Dental CRM operations also enforce workspace ownership, CSRF, bounded updates, replay protection, fictional email domains, provider collision checks and cancellation of pending reminders. Live checks are recorded separately; no credential values or cookies are written into reports.

Report security issues privately through [DigiPrime](https://digiprime.ai/). Never include credentials in a public issue.

## Email identity and service grants

A private server directory assigns enabled email addresses to services. Six-digit codes expire after ten minutes, allow at most five guesses and are consumed atomically. Only an HMAC of each code is stored. Opaque eight-hour identity cookies are Secure, HttpOnly and SameSite Strict; only their SHA-256 hashes are stored. Revocation and service grants are checked on each request. Workspaces bind to stable server-owned account IDs. Per-IP/email request limits, a cooldown and a daily mail budget bound delivery; failed or ambiguous delivery is not automatically retried. Expired auth records are cleaned on requests and alarms. Account IDs persist to retain ownership continuity. Tests mock providers; successful real CAPTCHA and email delivery are not yet verified.

## Coverage and CAPTCHA provider selection

The same identity, service membership, ownership, CSRF, rate, expiry and secret controls protect every user; there is no owner email bypass. Both implemented portals are granted privately to the owner. No reusable weak password has been enabled. These controls reduce risk and do not guarantee breach prevention. The optional reCAPTCHA v2 checkbox adapter validates hostname, age, single use and error-free success; over-quota responses fail closed even if the provider reports success. Unknown providers and standard test keys are rejected. First-use completion is derived from the opaque identity cookie, never a client-supplied account ID.

## Google identity option

Google sign-in uses pinned jose6.3.1 to validate RS256 provider tokens with fixed Google JWKS, expected issuer/client audience, expiration/issue time and verified authoritative email. A five-minute one-use nonce is bound to an opaque Secure/HttpOnly/SameSite Strict browser cookie; client-provided binding fields are ignored. Provider errors, unknown members and missing configuration fail closed. No CAPTCHA bypass is added to email-code login; Google provides a separately verified identity path with rate and membership checks. Google links, account IDs and onboarding flags are private persistent identity records. Browser policy permits Google sign-in popups; CSP allows only its required identity endpoints in addition to existing CAPTCHA providers.
