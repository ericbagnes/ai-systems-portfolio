# Verification of the public export

Run date: December 13, 2026. Tests run locally on macOS with Python 3.11 and Node 24.18.0. Git-hook tests also ran with system Python 3.9.

| Check | Observed result |
|---|---|
| Offline assessment and import tests | 19 passed. Includes scope rejection, expiry, redaction, escaping, empty imports and missing retest coverage. |
| Workflow reliability tests | 5 passed. Includes 18 concurrent process updates and 12 competing delivery claims. |
| JavaScript excerpt tests | 5 passed. Covers arithmetic, currency separation, planted signals, invalid payloads and limiter/stream failures. |
| Secret-guard adversarial tests | 9 passed. Includes real pre-commit blocking, deleted-secret history detection, pre-push blocking and scanner-error handling. |
| Assessment CLI baseline | 12 findings across 15 observations from deliberately vulnerable fictional inputs. |
| Assessment CLI retest | Zero findings in the hardened fictional evidence; 12 resolved-in-evidence, none untested. HTML and JSON reports generated. |
| Separate public Agentic Operations OS | Fresh mock run processed 20 fictional messages: 12 awaited approval, 8 were marked resolved. Dashboard and evaluation report generated. No Slack notifications or paid model calls. |
| Existing public Git history review | Profile, Operations OS and website snapshot passed credential-path and Gitleaks history scans before publication changes. |

## Interpreting the Operations OS evaluation

The fresh **mock** run scored 80% category accuracy on 10 hand-authored classification cases, 60% risk-field accuracy, 70% urgency-field accuracy and 30% exact all-field matches. Its three response checks passed a simple mock length heuristic. These results demonstrate a runnable evaluation/reporting path; they do not establish live-model quality or suitability for unattended customer support. The prototype labels low-risk cases resolved in its local database; it does not actually deliver a customer response.

## What was inspected

Published implementation excerpts were selected by an explicit source allowlist. Their fingerprints are recorded in `SOURCE_MANIFEST.json`; third-party product URLs in retention fixtures were replaced with reserved fictional URLs. New portfolio explanations, tests and CI configuration were reviewed along with the Git index. Generated reports, local databases, scanner binaries, virtual environments and operational state are ignored and excluded from commits.

Credential scanning is a publication control, not proof that arbitrary private files would be safe to publish. No private Command Center history is included. Public engineering case studies are contextual references, not a fresh audit of current production health.

## Command Center application — December 16, 2026

The exported application has 18 deterministic tests covering workflow execution, approvals, duplicate prevention, reply cancellation, stale builds, tenant authorization, CSRF, signed expiring sessions, quotas and a complete guided build-to-result journey. Tests use temporary databases and mocked model responses.

Separate live checks at app.digiprime.ai exercised the new guided phases, one-action build plus five safeguards, replay protection, accepted-state persistence, next-step guidance and a saved connection plan. No model call or external email was required for that end-to-end check. Earlier live checks verified an actual Groq reply and cloud follow-up alarm. The latest member redesign did not receive a fresh visual browser walkthrough because computer automation was unavailable.

Executable application source and browser assets are exported unchanged. The deployment configuration omits the production account identifier and domain route so another developer must supply their own hosting configuration. No runtime databases, chats, customer records, credentials, private repository history or deployment state are exported.

## Application access hardening — December 16, 2026

The application suite now has 22 checks, including server-owned visitor roles, denied member/admin/production operations, forged workspace headers, read-only grants, fail-closed rate protection, HTTPS and request validation. The public app still has no production identity provider or MFA activation. Application controls and their limits are documented in apps/digiprime-command-center/SECURITY.md.
