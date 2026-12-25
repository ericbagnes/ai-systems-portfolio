# 0002. Fail closed secret guard in three places

Status: accepted

## Context
The repo holds integrations for several services. A leaked key is expensive and deleting a file
later does not undo exposure.

## Decision
Block secrets at commit, at push and in CI (`tools/secret_guard.py`). The scanner is a pinned,
checksum verified Gitleaks release. Unsupported platforms, scan errors and findings all block.
No finding is silently allowlisted. Forbidden paths (`.env*`, `secrets/`, `.state/`, `.tmp/`) are blocked by path as well as content.

## Consequences
- Local hooks can be bypassed, so CI repeats the full history scan on push, pull request and twice daily.
- A real leak still requires revoking and rotating the credential; the guard reduces the chance, it does not erase exposure.
- Details: see `tools/secret_guard.py` and its tests.
