# Engineering controls

This repository is a published export of a larger private working repository. It keeps the parts that can be shown without exposing clients, prospects or credentials. This page explains the controls that decide whether a change is allowed to land, and how to run them yourself.

## Run them

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python tools/architecture_check.py        # architecture rules, exit 1 on a regression
.venv/bin/python -m pytest -q                        # tests
node --test tests/retention.test.mjs tests/form-security.test.mjs
```

The same commands run in CI on every push.

## Architecture rules that can only get better

`tools/architecture_check.py` enforces rules on the code in `tools/`:

| Rule | What it blocks |
|---|---|
| env | Reading environment variables directly instead of through one config module |
| http | Raw `requests.get` or `requests.post` calls that skip the shared retry layer |
| stderr | Diagnostics printed to stderr instead of the shared logger, which redacts secrets |
| except | `except Exception`, `except BaseException` and bare `except:` |
| layers | A foundation module importing upward, or a client module importing a job |
| skills | A skill that exists for one coding agent but not the other |

The rules are ratchets. `tools/architecture_baseline.json` records today's counts per file. A file may stay at its count or go down. It may never go up, and a new file starts at zero. When a count drops, the baseline is lowered so the improvement is locked in. Raising a baseline to make a check pass is the one thing the process forbids.

This is how a codebase that grew quickly gets safer without a rewrite. The private repository started with 12 files reading environment variables directly and 40 making raw HTTP calls. Neither number can grow. The raw HTTP count has since fallen to 31 files; the environment count is still 12.

## Retries that cannot cause a duplicate

`tools/reliability.py` has two tools and one rule.

- `retry_call` and `get_with_retry` retry only errors that can succeed later: timeouts, connection resets, HTTP 429 and 5xx. They never retry a request that was simply wrong (a 400, 401 or 404).
- `get_with_retry` is for reads. There is deliberately no retrying POST helper, and a test asserts it stays that way. A write that timed out may already have been accepted, and retrying it is how a customer gets two emails.
- `SendLedger` handles sends. A keyed action runs at most once. The key is claimed before the action, so two overlapping runs cannot both send, and a crash and rerun cannot send a second copy.

## Tests that are checked for teeth

A passing test only matters if it can fail. For the tests that guard consequences, the check was done by hand: break the code on purpose, confirm the test fails, restore it. Examples from the private repository:

- Removing HTML escaping from a dashboard renderer fails the escaping test.
- Skipping the command denylist before a shell call fails 21 tests.
- Removing a lockdown check fails the lockdown test.

Where a test only passes against a fake, the fake is held to the real behavior (for example a response object that carries its status code, because a real one always does).

## Measured in the private repository on 2026-12-25

These cannot be reproduced from this export. They are listed so the mechanisms above can be read in context.

| Signal | Value |
|---|---|
| Tests, coverage, coverage floor, ratchet counts | In [measured.md](measured.md), generated and dated, for the private repository this was exported from |
| Dependencies | Hashed lockfile, pinned Python version, 0 open advisories |
| CI workflows | 7 |

## Limits, stated plainly

- Coverage is below half (exact figure and date in [measured.md](measured.md)). It started with the code that has consequences and is being widened. Most one off scripts have no tests.
- One person merges every change. CI is the second check, not a second reviewer.
- This export does not include the private tools, so the architecture baseline here describes only the files present.
- The rules cannot see a mistake in a place they do not look. A new class of error needs a new rule.
