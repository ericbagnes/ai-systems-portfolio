# Eric Bagnes — AI systems that do useful work

I build business workflows with Claude Code, Codex, Python, JavaScript and APIs. My focus is getting from an ambiguous operating problem to a working system, then checking its output, controlling its permissions and handling failures.

Founder of [DigiPrime](https://digiprime.ai). Based in the Philippines; working remotely.

## Try the live Command Center

**[Open app.digiprime.ai](https://app.digiprime.ai/)** · **[Review the application source](apps/digiprime-command-center/README.md)**

A deployed invited-member application with Google/email identity, persistent workspaces, a guided email/CRM workflow, automatic checks, outcome confirmation and approvals. The backend uses Cloudflare Workers, SQLite Durable Objects, server-enforced service/role permissions and bounded free AI calls. The application includes 98 focused regression tests.

**[Dental workspace](https://app.digiprime.ai/dental/)** · **[Member settings](https://app.digiprime.ai/settings/)**

The dental CRM uses fictional contacts and appointment/reminder records. Member settings include usage, encrypted independent backup storage/recovery, imported lead lists, a manual finance ledger and invoice records. Connected workflows add OAuth/PKCE, an encrypted credential vault, approved email/calendar actions, cloud scheduling and provider receipts. Owner opt-in alerts and a signed Stripe subscription adapter are included. The owner manages invited memberships and service assignments.

Real Google API account authorization, merchant configuration and provider acceptance remain outstanding; patient systems remain disconnected. Calendar, outreach, receptionist and website tools currently save planning briefs. A real human Google/CAPTCHA/email login and fresh browser visual checks remain unverified. See the application README for the exact operational boundaries.

## Start here

| Build | In plain language | What you can inspect |
|---|---|---|
| [DigiPrime Command Center](apps/digiprime-command-center/README.md) | Build and try an email/customer workflow through a guided conversation. | Live interface, cloud backend, automatic safeguards, approvals and runnable tests. |
| [Agentic Operations OS](https://github.com/ericbagnes/agentic-ops-os) | Turn incoming support messages into tracked cases, draft a response and route risky actions to a person. | Runnable synthetic pipeline, state machine, evaluation harness and dashboard. [Case study](https://digiprime.ai/case-studies/agentic-ops-os/) |
| [Hustle Plan](docs/hustle-plan.md) | A quiz that matches a person to one side hustle and a step by step roadmap. [Live web preview](https://hustle.digiprime.ai/) | Expo and Supabase source, server functions, migrations, design docs and Jest tests. The app will not build from this export alone. |
| [Security assessment engine](apps/digiprime-security-assessor/README.md) | Turn supplied security evidence into prioritized findings and compare a retest without treating missing evidence as a fix. | Original Python CLI, saved-report importers, synthetic fixtures and adversarial tests. |
| [Engineering controls](docs/engineering-controls.md) | How changes are kept safe: architecture rules that can only improve, retries that cannot send a duplicate, and tests checked for teeth. | Runnable architecture check, retry and send ledger tests, and three decision records. |
| [Retention analytics](docs/retention.md) | Identify which email journey is losing performance, keeping currencies and comparison periods separate. | Deterministic calculations, fictional data generator and reproducible tests. |
| [Reliable workflow state](docs/reliability.md) | Preserve updates across concurrent processes and prevent an uncertain email send from being automatically retried. | File locking, atomic JSON writes, SQLite send receipts and failure tests. |
| [Website request controls](docs/web-security.md) | Reject hostile or oversized form requests before a business integration receives them. | Origin/type checks, streaming body limits, rate-limiter failure handling and tests. |
| [Secret publication guard](SECURITY.md) | Block credential paths and detected secrets before commits and pushes. | Checksum-pinned scanner, real Git hooks, history scans and adversarial gate tests. |

**For a quick technical review:** try the live Command Center, then inspect its workflow engine and cloud tests. The assessment engine, retention analytics and agentic pipeline provide further examples of data handling, approval boundaries and evaluation.

## What I have built and accomplished

- Built an end-to-end agentic operations demo that separates model classification/drafting from deterministic permissions, state changes and audit records. Its public demo uses synthetic records; mock evaluations do not measure a live model's quality.
- Built a security assessment prototype with explicit scope/expiry validation, redacted evidence, stable finding IDs and coverage-aware retests. The included vulnerable fixture produces 12 findings; the hardened fixture resolves those 12 in the supplied lab evidence.
- Built retention analysis that separates markets, computes revenue per recipient and modeled contribution, and surfaces planted checkout/contribution problems in synthetic data. These are diagnostic signals, not automatic causal conclusions or measured customer revenue gains.
- Built internal operational safeguards for concurrent state writes and delivery receipts. A send in an uncertain state remains blocked until a person reconciles it with the provider.
- Built form controls that fail closed when the rate limiter is unavailable and enforce a body limit while streaming, rather than trusting Content-Length.
- Built a publication guard that scans staged content and full reachable history, including a secret introduced and deleted in earlier commits. Scanner errors block publishing.

## Other working systems and delivery experience

The private Command Center also contains scheduling, monitoring, CRM and messaging integrations. The following are public engineering case studies of internal builds; they are not claims of paid client results or a fresh health check of every service:

| System | Business purpose | Public explanation |
|---|---|---|
| Automation monitoring and watchdog | Detect a missing schedule, dead process or stale output; repair bounded mechanical failures and escalate judgment calls. | [How the monitor and its independent watchdog work](https://digiprime.ai/case-studies/self-healing-monitoring/) |
| Agent shell safeguards | Block destructive or secret reading commands from an AI agent that has shell access, in code, before they run. Started from three real bypasses found hours after first release. | [`tools/command_denylist.py`](tools/command_denylist.py) with [32 attack and legitimate cases](tests/test_command_denylist.py). A pattern list is a floor, not a sandbox; limits are stated in the file. |
| Scheduled job health rules | The decision rules behind the monitoring above, as pure functions: reinstall a job that never ran, restart a dead process, catch up a missed run, escalate failures and credential errors instead of retrying. | [`tools/job_health_decisions.py`](tools/job_health_decisions.py) with [tests](tests/test_job_health_decisions.py). These are the rules restated without the private job list or scheduler code; the running checker is not in this repository. |
| KPI reporting | Produce repeatable operating reports and mark unavailable metrics as missing. | [KPI reporting case study](https://digiprime.ai/case-studies/kpi-reporting/) |
| Lead intake and follow-up | Connect intake, CRM records and follow-up steps with explicit validation boundaries. | [Lead intake case study](https://digiprime.ai/case-studies/n8n-lead-intake/) |
| Website delivery | Build and deploy a Cloudflare website with business integrations. The public source repository is an earlier snapshot, not the complete current deployment. | [Live website](https://digiprime.ai) · [Source snapshot](https://github.com/ericbagnes/digiprime-landing) |
| Claude Code and Codex collaboration | Coordinate engineering work through shared instructions, deterministic tools and review. | [Collaboration case study](https://digiprime.ai/case-studies/claude-codex-collaboration/) |

## Run the published code

Python 3.11+ on macOS/Linux and Node 24+. The demos need no credentials, paid model calls or external service access. Installing pytest and bootstrapping the security scanner require downloads if not already installed.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest apps/digiprime-security-assessor/tests tests -q
.venv/bin/python tools/architecture_check.py
node --test tests/retention.test.mjs tests/form-security.test.mjs
python3 apps/digiprime-security-assessor/assessor.py --scope apps/digiprime-security-assessor/fixtures/scope.json --evidence apps/digiprime-security-assessor/fixtures/vulnerable.json --output .tmp/assessment
```

The assessment command creates readable HTML and JSON under `.tmp/assessment`. Only fictional laboratory evidence is included. Run `python3 tools/secret_guard.py install` after cloning, then `.venv/bin/python tests/test_secret_guard.py` to exercise the actual blocking hooks.

## How I approach a build

```mermaid
flowchart LR
  A[Business problem] --> B[Scope and acceptance criteria]
  B --> C[AI for bounded judgment]
  C --> D[Validated deterministic tools]
  D --> E[Approval where required]
  E --> F[Persisted result and audit evidence]
  F --> G[Evaluation and recovery]
```

I use WAT: workflows define the task, agents coordinate decisions, and tools execute repeatable operations. AI assistance does not replace debugging, security review or verifying actual outputs.

## Scope and evidence

This is a curated public export containing a self-contained Command Center application and original implementation excerpts, with fresh history and fictional fixtures. It contains no production credentials, private dashboards, customer records or private Command Center history. The [source manifest](SOURCE_MANIFEST.json) fingerprints the exported source files and identifies the fictional-URL adaptation. [Verification](docs/verification.md) records what was run against this export. The [capability boundaries](docs/capabilities.md) explain what is implemented and what remains a demonstration.

Contact: [DigiPrime](https://digiprime.ai) · [GitHub](https://github.com/ericbagnes)
