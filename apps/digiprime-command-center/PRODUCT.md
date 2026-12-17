# DigiPrime Command Center

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Business owners who know the result they want but need guidance defining, connecting, building and operating the systems to accomplish it.

## Product Purpose

A branded member area intended for app.digiprime.ai. Guide each business through an ordered setup, gather requirements and acceptance criteria, connect authorized accounts, build, test, obtain acceptance and operate its own named Command Center.

## Product Principles

- Start with a prescribed setup step, not an open-ended question or empty chat.
- Ask for a company logo; offer help developing one when absent.
- Members can name their Command Center.
- Show prerequisites, next steps, test evidence and unresolved blockers.
- Activation requires real integration tests and member acceptance; a prototype demonstration is not production evidence.

## Brand Commitments

Inherit DigiPrime: JB Mono headings, Public Sans body and controls, teal accents. Use the existing website typography source when assembling assets.

## Capabilities and Constraints

The cloud-hosted visitor application has separate persistent workspaces, signed expiring sessions, guided business setup, a versioned email/CRM/follow-up foundation, automatic safeguard checks, outcome confirmation, bounded general AI chat and a saved connection plan. It does not deliver real customer email or activate production business connections. Other builders remain planned. The public interface shows no membership price.

## Seamless member journey — December16,2026

The product owner rejected the checklist-shaped member area and manual Testing step. The member should see a prescribed conversation, a build plan and the demonstrated business result. Configuration plus safeguard checks run together. The member reviews an example response and confirms the desired outcome; technical evidence is optional detail. Conversation is the primary workspace, with Activity & approvals, Business details and Connections one click away. Authoritative saved state determines the next step. Workflow chat commands execute only allowlisted backend actions with tenant authorization, CSRF, request replay protection and phase checks. The public demo still does not connect real business accounts or activate live delivery. A saved connection plan and reviewed email handoff replace the former dead end.

## Dental member preview — December 17, 2026

The /dental/ surface provides an executable fictional clinic CRM, appointment requests with provider collision checks and staff confirmation, callback completion, reminder draft review, clinic naming/timezone settings and activity history. A record-based clinic guide answers supported operational questions without model calls or clinical advice. Its limitation is visible in the interface. This is a visitor preview, not production member authentication or patient-care software. No live phone, practice calendar, email or SMS account is connected. Changes persist in the visitor's isolated backend workspace and expire with that session. A clear connection plan precedes real clinic onboarding.

## Shared entrance and service assignments — December 17, 2026

The app root is a shared DigiPrime entrance. Command Center is at /command-center/; dental remains /dental/. A server-owned service assignment controls access to the corresponding APIs and the workspace selector. Fictional single-service and multi-service preview accounts demonstrate routing. Users cannot promote an existing session by changing its requested preset, client role, service list or redirect. Account branding derives from saved, authorized module information. Commerce and security workspaces are explicitly planned and cannot be opened.

The shared entrance now requires invitation-only email-code authentication and server-verified Cloudflare Turnstile before any workspace session. A private server-owned access directory assigns services; subscriptions are not verified. Missing security configuration locks access. Email identity is separate from production business activation: operations still use fictional records and expiring preview workspaces. SSO and MFA are not enabled.

## Returning members and first-use access

The default entrance is a compact returning-member sign-in. `?join=1` opens a separate new-member explanation and reviewed email access request; this does not create an account or verify payment. Invited users activate through the same email verification. A server-persisted account flag records completion of the first-use introduction. Returning members resume the active assigned workspace; `?workspaces=1` deliberately opens the hub. Setup and execution remain guided inside each workspace. The private owner email has both implemented service grants; planned portals remain unavailable.

## Google identity option

Google sign-in is an optional alternative to email-code authentication. It opens only privately assigned services. The server binds each signed identity token to the requesting browser and one-use nonce. No automatic public registration, broad Google API consent or owner email alias is created. Google remains unavailable until its dedicated web client ID is configured; Apple is deferred.

## Member operations foundation

Owner-approved permanent member accounts use stable workspace assignments independent of expiring identity sessions. A private owner directory supports client managers, team members and read-only staff, with revocation checked on every request. Workspace settings provide seven rolling business snapshots, controlled JSON export/restore, monthly usage reservations under a 100 USD ceiling, connection plans and manual invoice tracking. Lead import/deduplication and a per-currency finance ledger execute locally in the tenant database. Calendar, outreach, receptionist and website tools save validated business plans; provider authorization and real execution are still separate, visible prerequisites. Dental remains fictional-data only. Owner administration and settings extend the existing forest/white Operate interface, using shared fonts and explicit status/error/empty states.

## Connected email and calendar execution

Persistent Command Center managers can authorize separate business accounts through actor-bound OAuth/PKCE. The /operations/ surface prescribes account authorization, exact email/event preparation, explicit account/content approval, cloud scheduling and provider receipts. Automatic isolated checks are marked as sandbox evidence. Real execution stays locked until DigiPrime configures its dedicated Google API client and a member authorizes access. Encrypted provider credentials and live job approvals are excluded from business snapshots. Read-only staff and Dental-only accounts cannot authorize external actions. This does not implement inbox reading, reply detection, mass outreach, attendee invitations or patient operations.

Private independent backup copies, owner opt-in operational alerts and a server-priced Stripe subscription adapter are implemented. Real merchant setup and provider acceptance remain required. Encrypted backup storage remains in the same Cloudflare account; whole-account/key disaster recovery is a separate operator responsibility.
