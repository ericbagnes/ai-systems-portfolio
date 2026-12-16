# Capabilities and their boundaries

| Capability | Implemented evidence | Boundary |
|---|---|---|
| Deployed Command Center app | Conversation-centered interface, isolated visitor workspaces, versioned email/CRM workflow, automatic checks, approvals, scheduled follow-up and connection plan. | Visitor demo only; no external email delivery, production subscriptions or managed member identity. |
| Agentic orchestration | Separate public Operations OS pipeline: intake, classification, lookup, retrieval, drafting, risk rules, state and audit. | Public run uses synthetic records and mocked model behavior. It does not establish live-model accuracy. |
| Assessment and reporting | Offline scope checks, HTTP/source observations, saved ZAP/Nuclei alert imports, HTML/JSON reports and retest comparison. | No active scan, penetration test, live model red-team evaluation or compliance certification. Imported alerts need analyst validation. |
| Retention analytics | Currency-separated metrics, current/previous windows, workflow signals and fictional customer fixture generation. | No production customer export, campaign sending, deployed flow or demonstrated revenue lift in this repository. |
| Reliable execution | Locked JSON transactions and SQLite delivery claims persisted before a send. | Delivery receipt storage does not itself call a provider or reconcile uncertain delivery. |
| Request security | Origin/type checks, limiter failure handling, byte limits and bounded JSON parsing. | Origin checking is not authentication. The published module is an excerpt, not a complete deployed web application. |
| Publication security | Staged/history scanning, credential-path checks, pinned scanner, local hooks and CI. | Pattern scanners and local hooks cannot guarantee prevention of every disclosure. |
| Integration engineering | Public case studies explain CRM, reporting, messaging and scheduled automation builds. | Private operational source and customer configuration are intentionally excluded; case studies are not a new live service-health check. |

These projects demonstrate translating operating problems into working software, using AI tools while retaining engineering ownership, and checking adverse cases as well as happy paths. They do not establish experience with every enterprise stack or claim commercial outcomes that have not been measured.
