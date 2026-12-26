# Measured numbers

These figures describe the private repository this portfolio was exported from, not the files in this one.

Measured on 2026-12-26 by `python tools/doc_numbers.py --write`. Do not edit by hand: other docs point here instead of
quoting figures that go stale. Rerun the command after a change; `--check` fails when this file is out of date.

| Signal | Value |
|---|---|
| Python tests passing | 1052 (0 failing) |
| Line coverage of `tools/` | 46.7% |
| Coverage floor enforced in CI | 46% |
| Tool files | 146, of which 61 at 0% coverage and 35 at 80% or more |
| Type checked files | 12 of 146 |
| Architecture ratchet, reading env vars directly | 12 file(s) |
| Architecture ratchet, making raw HTTP calls | 30 file(s) |
| Architecture ratchet, broad except clauses | 49 in 34 file(s) |
| Architecture ratchet, with raw stderr prints | 1 file(s) |
