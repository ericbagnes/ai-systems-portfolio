# DigiPrime Command Center

A deployed, conversation-led application for building and trying a business email workflow.

**[Open the live app](https://app.digiprime.ai/)** · [Architecture](ARCHITECTURE.md) · [Workflow engine](journey-engine.mjs) · [Cloud API](cloud-worker.mjs) · [Regression tests](cloud.test.mjs)

## Try it in a few minutes

1. Open the shared DigiPrime sign-in page. An invited email, a server-verified CAPTCHA and a single-use email code are required. Multiple assigned services open a hub; a single service opens its workspace. Missing security configuration keeps access locked.
2. Choose **Use a fictional example**, name your Command Center, and confirm the business information and desired outcome.
3. Choose **Build my system**. The backend builds the email/CRM configuration and runs five safeguards automatically.
4. Review an actual example reply and confirm **This matches my outcome**.
5. Try an inquiry in **Activity & approvals**, or prepare the next steps in **Connections**.

The entrance now enforces invitation-only email identity. Real Turnstile keys must be configured before sign-in can work. Paid subscriptions and external business connections are not active. Use fictional data: demo workspaces expire after 24 hours and never deliver real customer emails.

## What is implemented

- A branded public entrance and conversation-centered workspace with business setup, activity, approvals and connection planning.
- Separate SQLite-backed Cloudflare Durable Objects for visitor workspaces, signed Secure/HttpOnly sessions, CSRF protection and route-method enforcement.
- Versioned email assistant, customer records and one scheduled follow-up. Drafts require approval; repeated events and approvals do not duplicate delivery records; a reply stops follow-up.
- One build action that runs five execution checks and presents the business result for member review. Changed requirements invalidate prior evidence and acceptance.
- State-aware workflow commands through chat or buttons. Navigation and next-step guidance come from saved state rather than a model inventing controls.
- Bounded Groq Free chat for general questions, with per-workspace limits and a shared quota coordinator. There is no paid-model fallback in the deployed visitor app.
- A persisted connection plan and an assisted-connection request that opens an email draft for the visitor to review and send themselves.

## Run locally

Node 24+ is required. Run npm ci to install the pinned JOSE verification library. Provider credentials and paid calls are not needed for the local workflow and mocked regression suite.

```sh
cd apps/digiprime-command-center
npm ci
npm test
npm start
```

Open **http://127.0.0.1:4178** and choose **Open a private test workspace**. The local adapter supports test accounts and separate private sessions. General model chat is optional; the guided workflow commands work without an API key. The local server deliberately rejects other hosts and should not be exposed publicly.

The cloud adapter is configured in `wrangler.jsonc`. Supply your own Cloudflare account, domain configuration and server-side `SESSION_SECRET`, `GROQ_API_KEY`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `BREVO_API_KEY`, `AUTH_SENDER_EMAIL` and a private `MEMBER_ACCESS_DIRECTORY` JSON array of enabled email/service grants before deploying a fork. Never put credentials in source or browser JavaScript. Local runtime files belong in ignored `.state/` and `.wrangler/` directories.

## Verification

The focused tests cover execution records, approval and event deduplication, reply cancellation, stale configurations, tenant authorization, CSRF, signed sessions, quota reservations, replay protection and the complete guided build/confirmation/handoff journey. Tests use temporary databases, fictional records and mocked provider responses.

The live application was separately checked on December 16, 2026: full guided journey, automatic build checks, persisted acceptance and connection plan, and exact deployed assets. Earlier live checks also verified an actual Groq response and a real scheduled follow-up alarm. Browser automation was unavailable for a fresh visual walkthrough of the latest member redesign; automated checks are not a substitute for that review.

## Dental clinic workspace

**[Try DigiPrime Dental](https://app.digiprime.ai/dental/)**. Open the fictional clinic preview to use the CRM, update contact stages, create appointment requests, confirm or cancel them, complete callbacks and review reminder drafts. Changes persist in the isolated visitor workspace. Provider collisions, duplicate updates and reminders for cancelled appointments are rejected. Clinic naming, timezone settings, activity history and a record-based workflow guide are included. This guide is not general AI chat.

Use fictional information only. Demo contacts require an `@example.test` email. There are no real practice-management, phone, email or SMS connections, production member accounts or patient-care functionality. Approvals never send messages. Records expire with the visitor workspace. The general Command Center remains a separate module in the same app.

## Access controls

The public app assigns a restricted visitor role on the server and denies member/admin or production operations. The Access & security screen shows this boundary and session expiry; it does not claim production sign-in or MFA is configured. See [application security controls](SECURITY.md).

## Current boundary

This is a working public demo with a real interface, backend records and cloud execution. Calendar, lead sourcing, voice, website and finance builders remain planned. It does not establish live customer delivery, production subscription billing, managed member identity/recovery or a complete autonomous full-stack development service. Live business operation requires authorized integrations, real-account checks and member approval.

Built by [Eric Bagnes](https://github.com/ericbagnes) for [DigiPrime](https://digiprime.ai/). Fonts: JetBrains Mono and Public Sans; their licenses are included in `public/assets/fonts/licenses/`.

## Sign-in verification boundary

Authentication tests mock CAPTCHA and transactional email providers; they send no real email. They verify single-use codes and CAPTCHA tokens, failed guesses, replay/concurrent requests, session revocation, directory removal, provider outages, direct-link blocking and account-bound workspace recovery. A successful live human CAPTCHA and email-code walkthrough remains required after configuration. Cloudflare Turnstile is the bot check; this is not Google reCAPTCHA or MFA. The local adapter is for workflow development and does not implement the cloud identity boundary.

## Member entry and CAPTCHA options

Returning members use the compact sign-in at `/`; new members can open `/?join=1` for access instructions, invitation activation and the reviewed email request. The initial workspace introduction is saved per verified account; later visits resume the selected workspace. `/?workspaces=1` opens the hub explicitly.

Turnstile remains the default. To use Google reCAPTCHA v2 checkbox, privately set `AUTH_CAPTCHA_PROVIDER=recaptcha-v2`, `RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY` instead of Turnstile keys. Configure the widget for app.digiprime.ai. Test keys, wrong hostnames, expired tokens, replay, provider error and quota error responses are rejected. The interface loads only the selected provider widget. Real keys and a human walkthrough are still required. Password sign-in is not enabled; invited owners use the same email-code verification as other members. No weak owner password was saved.

## Sign in with Google

Google Identity Services is implemented as a separate sign-in method. It does not need CAPTCHA credentials or a Google client secret. Create a dedicated **Web application** OAuth client for DigiPrime, configure its consent branding/domain and authorized JavaScript origin **https://app.digiprime.ai**, then privately set `GOOGLE_SIGN_IN_CLIENT_ID` and use the required publishing gate. Do not reuse the credentials that authorize Gmail, calendar, Search Console or other operational tools. No Gmail or calendar scopes are requested. The button stays disabled until a real client ID is configured. Live provider sign-in remains unverified.

The server verifies Google's RS256 JWT signature against Google's fixed JWKS URL, audience, issuer, expiry, issue time, verified email and a single-use, browser-bound nonce. Google identities must still match the private enabled email/service directory. Gmail addresses and hosted Google Workspace identities are supported; other third-party email addresses on consumer Google accounts must use email-code verification instead. `eric@digiprime.ai` therefore needs to be a Google Workspace identity to use Google sign-in directly; a different personal Gmail address is not automatically an owner. Account/session ownership and per-service grants remain unchanged.

Apple sign-in is not implemented. Its separate developer program and web configuration remain prerequisites. No paid Apple enrollment was started.
