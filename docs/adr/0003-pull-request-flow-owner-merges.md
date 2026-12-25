# 0003. Pull request flow, owner merges

Status: accepted (since 2026-12-18)

## Context
Before this, every change went straight to `main`. About 720 files had piled up uncommitted and
local and GitHub `main` had drifted apart. The first pull request found two failures that passed
locally and only showed on a clean machine.

## Decision
Every meaningful change uses a branch and a pull request with CI. The owner merges; the agent
does not. Pull `main` before branching. Website work counts as done only after merge, deploy and a live check.

## Consequences
- GitHub branch protection needs a paid plan on a private repo, so this is enforced by process and CI, not a lock. Revisit when a collaborator gets access.
- Slower than committing to `main`, in exchange for reviewable history and a clean machine test.
- Details: this repository is a published export, so it keeps one commit; the private repository holds the pull request history.
