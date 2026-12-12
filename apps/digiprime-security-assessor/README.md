# Offline security assessment engine

Turns explicitly scoped, supplied evidence into findings with remediation guidance, HTML/JSON output and a coverage-aware retest. This is original DigiPrime Python code, published with fictional laboratory inputs.

## Run a demonstration

From the repository root:

```sh
python3 apps/digiprime-security-assessor/assessor.py --scope apps/digiprime-security-assessor/fixtures/scope.json --evidence apps/digiprime-security-assessor/fixtures/vulnerable.json --output .tmp/assessment/baseline
python3 apps/digiprime-security-assessor/assessor.py --scope apps/digiprime-security-assessor/fixtures/scope.json --evidence apps/digiprime-security-assessor/fixtures/hardened.json --baseline .tmp/assessment/baseline/report.json --output .tmp/assessment/retest
python3 -m pytest apps/digiprime-security-assessor/tests -q
```

Open `.tmp/assessment/baseline/report.html` to read the findings. The vulnerable fixture produces 12 findings across 15 observations. The hardened fixture produces zero remaining findings in those checks; the comparison identifies 12 resolved in supplied evidence.

## Implemented

- Explicit authorization reference, asset scope, offline mode and expiry checks.
- Passive checks of supplied response-header/session-cookie metadata.
- Pattern-based source credential observations with values redacted from reports.
- Ten deterministic probes against toy execution boundaries for approval, path, host and tool restrictions; no actions are executed.
- Saved ZAP JSON and Nuclei HTTP JSONL alert imports. Raw requests/responses and URL queries are not retained.
- Stable finding IDs, qualitative severity, coverage, event records and report/evidence digests.
- Retests distinguish persistent, new, resolved-in-evidence and not-retested findings.

## Limits

This is an offline assessment prototype, not an autonomous penetration tester. It calls no model, launches no scanner, probes no live target and verifies no credential. Toy-boundary tests do not measure a model's prompt-injection resistance. Imported alerts need independent analyst review. Missing headers do not prove exploitation; absent findings do not establish security. Digests are not signatures.

Manifest authorization fields are operator assertions, not verified client signatures. The current fixture scope expires at the end of 2027; use a valid, explicitly authorized scope for later offline work. Real client evidence must remain private. Metadata minimization and redaction patterns do not guarantee arbitrary third-party evidence contains no confidential data.
