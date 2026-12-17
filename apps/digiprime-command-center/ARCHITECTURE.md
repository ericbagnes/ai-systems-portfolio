# Architecture and execution boundaries

## Deployed visitor application

```mermaid
flowchart LR
  A[Member interface] --> B[Worker: origin, method and session checks]
  B --> C[Workspace Durable Object]
  C --> D[SQLite profile, build, messages and evidence]
  C --> E[Validated workflow commands]
  E --> F[Configuration plus automatic checks]
  E --> G[Approval drafts and customer records]
  G --> H[Cloud alarm: one follow-up]
  C --> I[Shared quota coordinator]
  I --> J[Bounded Groq Free chat]
```

The browser never receives provider credentials. A signed visitor cookie identifies one workspace; the public Worker routes only to that workspace's Durable Object. Writes require a matching Origin, a request header and the session's CSRF token. Visitor data expires after 24 hours; leaving a workspace revokes access and schedules deletion. The public application is intentionally noindex.

## Authoritative journey

`public/journey.js` derives the current phase from persisted business information, build status, test hash and acceptance hash. `journey-engine.mjs` executes an allowlist of commands: build/check, result acceptance, example inquiry, status and connection-plan preparation. Requests have replay protection; identical build requests return the prior result rather than building again.

The build produces a versioned configuration for the supported email/CRM foundation. Checks exercise real database records. Member confirmation is separate from automated safeguards: a passing test does not prove the customer's custom business criteria or production readiness. Edits invalidate evidence and acceptance; connection plans for stale versions are not presented as current.

## AI and execution

Navigation/status questions and supported workflow commands use deterministic state and validated operations. General questions go to a bounded model call with business context and actual record summaries. A model response cannot execute arbitrary code, connect accounts or send messages. The UI renders escaped text with a small safe formatting subset.

The free-model path limits context, output and attempted replies. A global coordinator reserves conservative token capacity before dispatch; there is no paid fallback. Hosting/provider free-plan capacity remains finite. Model output still requires evaluation; prompt instructions alone are not proof against every hallucination.

## Delivery and scheduling

An inquiry creates a customer record and approval draft. Approval creates a demo outbox record and schedules one follow-up. Replay and repeat approval are idempotent; a reply stops queued and already-drafted follow-ups. Durable Object alarms run without depending on an open browser or the developer's Mac. No external email delivery occurs.

## Local adapter

`serve.mjs` and `api.mjs` provide a Node24/SQLite local test server. Local test accounts use salted scrypt hashes and HttpOnly sessions. The same execution engine is shared with the cloud adapter. The local server binds to127.0.0.1 and is not a production hosting arrangement.

## Production work remaining

Managed member identity/recovery, provider OAuth and credential vaulting, live integrations, subscriptions, operational monitoring, backups/restore verification and real-account acceptance. The visitor app's accepted demo state cannot activate production delivery.

## Application authorization

access.mjs owns the default-deny route/action permission map. The public Worker supplies workspace identity from the verified session and overwrites untrusted identity headers. The workspace object verifies that identity, loads its server-owned visitor role, and checks permissions before work. Visitor roles cannot call production or privileged operations. Session creation fails when signing or rate protection is incomplete. Bounded audit records contain canonical operation/outcome metadata only. Invitation-only email identity and server-verified Turnstile now precede visitor workspace creation; this is not MFA or production business activation. See SECURITY.md.

## Identity gate

AuthGate is a separate SQLite Durable Object for code challenges, opaque session hashes, stable account IDs, delivery budgets and one-use CAPTCHA hashes. The Worker alone forwards trusted identity to workspace objects. Each object checks its stored owner against that identity; `/api/me` treats an unavailable old workspace as absent without exposing its records. Server-owned email/service grants are rechecked on each request. No credentials are shipped to the browser. Real widget keys and a human CAPTCHA/email-code walkthrough are still required for live positive authentication evidence.

The identity object also stores a per-account introduction completion flag. The Worker relays it through `/api/me`; a cookie-authenticated, origin-checked endpoint records completion. It survives new identity sessions and cannot be written for an arbitrary supplied account. CAPTCHA adapters support Turnstile (default) or Google reCAPTCHA v2 checkbox selected by private configuration. Neither provider is bypassed when configuration is missing.

## Google identity option

Google Identity Services returns an ID token, never a Gmail access token. AuthGate stores auth_google challenges and auth_links subject/email mappings, verifies the signed token through google-auth.mjs and creates the same opaque access session used by email authentication. Browser cookie binding is forwarded only from trusted Worker cookie parsing. Multiple Set-Cookie headers are preserved through the Worker response. The official provider script is loaded by public/google-sign-in.js; there is no automatic One Tap login. Google configuration is independent of the email/CAPTCHA delivery configuration.

Cloudflare runtime verification on December 17 found that the authentication cleanup scheduler exceeded the runtime compound-SELECT limit after adding Google challenges. Scheduling now reads the minimum expiry from each allowlisted table separately. Tests enforce the observed limit, cover empty-table scheduling and cleanup, and the challenge was freshly verified in local workerd before deployment. Node SQLite defaults alone did not reproduce this Cloudflare limit.

Google button styling is an explicit integration prerequisite: CSP permits only the official https://accounts.google.com/gsi/style stylesheet in addition to same-origin CSS. The loader waits for that stylesheet before initializing/rendering the provider button. Failure and timeout expose restart recovery instead of unstyled provider markup. Lifecycle tests cover script-before-CSS ordering, CSS failure/retry and abandoned views; these tests do not replace a real browser inspection.

The saved screenshot showed that allowing the external Google stylesheet was insufficient: the current SDK inserts its main button CSS in a separate style element and copies document.currentScript.nonce. The Worker now generates a fresh 192-bit nonce per sign-in HTML response, places it in a meta tag and the style-src directive, and the loader sets the same nonce on the Google SDK script. Script-src remains restricted to the existing sources; unsafe-inline/eval remain disabled. The publishing gate normalizes only the known nonce placeholder when comparing exact HTML, and requires the live meta/header pair to match. Tests cover per-response uniqueness, template preservation and refusal to load without a nonce.

Google’s gradient G also uses a clip-path style attribute inside its SVG. A style-element nonce cannot authorize that attribute. The policy now permits only the exact SHA-256 hash of that Google-provided clipping declaration through style-src-attr unsafe-hashes; arbitrary inline styles remain blocked. The fixture records the exact vendor declaration used for that hash and the regression test computes its digest independently. The visible button now uses the supported compact light rectangular model (medium, 240px, original logo, English label).
