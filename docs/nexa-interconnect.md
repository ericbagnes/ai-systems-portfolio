# Nexa Interconnect

**Status: prototype built and lab-tested; awaiting funding approval for a supervised real-server pilot and further validation.**

Nexa Interconnect connects distributed computing hubs and data centers, routes approved TCP services between sites and runs approved container tasks. The Nexa work is for Bison Wireless.

## Implemented prototype

- Go control plane, hub agents and command-line tools.
- Hub enrollment, health checks, revocation and default-deny service routes.
- Approved container images pinned by digest, permitted tenants/sites and resource limits.
- Operator/customer screens, monitoring, signed audit records and configuration rollback.
- Linux installation, release, backup and site setup tooling.

## Recorded lab evidence

The December 30, 2026 report for revision f99f7b7 records 234 passing tests with the Go race detector, 249 of 249 mutation checks caught, and clean formatting/go vet checks. These are dated project records, not tests rerun for this portfolio update or proof of production reliability.

## Next stage

Funding approval enables a supervised pilot on rented servers across real internet links, followed by further operating validation, independent security review and ownership/licensing review.

The lab ran on one laptop. Real hub hardware, multi-site deployment, high availability, GPU support, audit-log rotation and production acceptance remain outstanding. Email delivery against a real mail service remains unverified. No production deployment or independent penetration test is claimed.

Built with Claude Code and Codex, with engineering ownership across requirements, implementation, review and lab verification. This public overview contains no implementation source, credentials, client records or private operational data.
