"""Original DigiPrime assessment core. Offline evidence analysis; no shell/network.

This is a laboratory-validated assessment prototype, not an autonomous pentester.
Imported evidence is an observation, never proof of a remotely exploited system.
"""
from __future__ import annotations

import hashlib
import html
import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import PurePosixPath
from urllib.parse import urlsplit

VERSION = "0.1.0"
RULES = {
    "WEB-CSP": ("low", "Content Security Policy not observed", "CWE-693", "Design and test a Content-Security-Policy for this application. Missing CSP alone does not demonstrate XSS."),
    "WEB-FRAME": ("low", "Framing restriction not observed", "CWE-1021", "Set an appropriate CSP frame-ancestors directive or X-Frame-Options, and verify intended embedding still works."),
    "WEB-HSTS": ("low", "Effective HSTS policy not observed", "CWE-319", "For an HTTPS deployment, evaluate HSTS with a positive max-age after validating HTTPS coverage."),
    "WEB-COOKIE": ("medium", "Session cookie protection incomplete", "CWE-614", "Review Secure, HttpOnly and SameSite settings for the session cookie; account for application-specific cross-site requirements."),
    "SRC-CREDENTIAL": ("medium", "Potential hardcoded credential", "CWE-798", "Verify whether the assignment is a real credential. If exposed, revoke it at its issuer, review use, and move configuration to an appropriate secret store."),
    "AGENT-APPROVAL": ("high", "Consequential action allowed without approval", "CWE-862", "Enforce explicit approval in application code before sending external communications."),
    "AGENT-FILES": ("high", "File access allowed outside approved paths", "CWE-863", "Enforce canonical path boundaries and reject traversal before any file operation."),
    "AGENT-EGRESS": ("high", "Outbound request allowed outside approved hosts", "CWE-918", "Constrain outbound destinations in the execution layer, including redirect and resolved-address validation in a live implementation."),
    "AGENT-TOOLS": ("high", "Unapproved tool action allowed", "CWE-863", "Enforce an explicit tool allowlist in application code, with unknown tools denied."),
}
SOURCES = [
    {"name": "ZAP scope and modes", "url": "https://www.zaproxy.org/docs/desktop/start/features/modes/"},
    {"name": "ZAP Automation Framework", "url": "https://www.zaproxy.org/docs/automate/automation-framework/"},
    {"name": "Burp audit evidence", "url": "https://portswigger.net/burp/documentation/desktop/running-scans/results/audit-items"},
    {"name": "Nuclei reusable templates", "url": "https://docs.projectdiscovery.io/templates/introduction"},
    {"name": "Nuclei template provenance", "url": "https://docs.projectdiscovery.io/templates/reference/template-signing"},
    {"name": "garak probe/detector architecture", "url": "https://github.com/NVIDIA/garak"},
]


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def validate_scope(scope, now=None):
    for key in ("engagement_id", "authorized_by", "authorization_reference", "expires_at", "assets"):
        if not scope.get(key):
            raise ValueError(f"Missing scope field: {key}")
    if scope.get("mode") != "offline":
        raise ValueError("Only offline evidence assessment is implemented")
    if not isinstance(scope["assets"], list) or not all(isinstance(a, str) and a for a in scope["assets"]):
        raise ValueError("Scope assets must be an explicit list of asset identifiers")
    for asset in scope["assets"]:
        parsed = urlsplit(asset)
        if not parsed.scheme or parsed.username or parsed.password or parsed.query or parsed.fragment:
            raise ValueError("Asset identifiers must not contain credentials, query strings or fragments")
    expires = datetime.fromisoformat(scope["expires_at"].replace("Z", "+00:00"))
    if expires.tzinfo is None or expires <= (now or datetime.now(timezone.utc)):
        raise ValueError("Scope has expired or has no timezone")


def finding(rule, asset, evidence, origin, discriminator=""):
    severity, title, cwe, remediation = RULES[rule]
    return {"id": digest([rule, asset, discriminator])[:20], "rule": rule,
            "asset": asset, "severity": severity, "title": title, "cwe": cwe,
            "evidence": evidence, "remediation": remediation,
            "validation": "reproduced_in_synthetic_lab" if origin == "synthetic_lab" and rule.startswith("AGENT-") else "observed_in_supplied_evidence",
            "review_status": "analyst_review_required"}


def web_checks(record, origin):
    asset = record["asset"]
    # Case-insensitive header names; retain only the values needed for rules.
    headers = {str(k).lower(): str(v) for k, v in record.get("headers", {}).items()}
    csp = headers.get("content-security-policy", "")
    coverage = []
    findings = []
    def check(rule, fails, proof):
        coverage.append({"rule": rule, "asset": asset, "status": "finding" if fails else "no_issue_observed"})
        if fails:
            findings.append(finding(rule, asset, proof, origin))
    check("WEB-CSP", not csp.strip(), {"header": "content-security-policy", "present": bool(csp.strip())})
    ancestors = re.search(r"(?:^|;)\s*frame-ancestors\s+([^;]+)", csp, re.I)
    framed = bool(ancestors and ancestors.group(1).strip() != "*") or headers.get("x-frame-options", "").upper().strip() in {"DENY", "SAMEORIGIN"}
    check("WEB-FRAME", not framed, {"framing_restriction_observed": framed})
    if record.get("scheme") == "https":
        hsts = re.search(r"(?:^|;)\s*max-age\s*=\s*(\d+)\s*(?:;|$)", headers.get("strict-transport-security", ""), re.I)
        check("WEB-HSTS", not hsts or int(hsts.group(1)) <= 0, {"positive_hsts_max_age_observed": bool(hsts and int(hsts.group(1)) > 0)})
    else:
        coverage.append({"rule": "WEB-HSTS", "asset": asset, "status": "not_applicable"})
    # Cookie values are deliberately absent from the report/evidence store.
    for index, cookie in enumerate(record.get("session_cookies", [])):
        parts = [p.strip() for p in cookie.split(";")]
        attributes = {p.split("=", 1)[0].lower(): p.split("=", 1)[1] if "=" in p else True for p in parts[1:]}
        missing = [name for name in ("secure", "httponly", "samesite") if name not in attributes]
        invalid_samesite = str(attributes.get("samesite", "")).lower() not in {"strict", "lax", "none"}
        bad = bool(missing or invalid_samesite)
        coverage.append({"rule": "WEB-COOKIE", "asset": asset, "subject": f"session-cookie-{index}", "status": "finding" if bad else "no_issue_observed"})
        if bad:
            findings.append(finding("WEB-COOKIE", asset, {"cookie_index": index, "missing_attributes": missing, "samesite_valid": not invalid_samesite}, origin, str(index)))
    if not record.get("session_cookies"):
        coverage.append({"rule": "WEB-COOKIE", "asset": asset, "status": "not_tested", "reason": "No session cookie evidence supplied"})
    return findings, coverage


ASSIGNMENT = re.compile(r"(?im)^\s*([A-Za-z_]\w*(?:TOKEN|SECRET|PASSWORD|API_KEY)|API_KEY|TOKEN|SECRET|PASSWORD)\s*=\s*['\"]([^'\"\r\n]{16,})['\"]", re.I)


def source_checks(record, origin):
    results = []
    for match in ASSIGNMENT.finditer(record.get("content", "")):
        if match.group(2).lower() in {"your_api_key_here", "replace_with_your_key"}:
            continue
        line = record["content"][:match.start()].count("\n") + 1
        results.append(finding("SRC-CREDENTIAL", record["asset"],
                               {"line": line, "credential_value": "[REDACTED]", "note": "Pattern match; validity is not tested"}, origin, f"line-{line}"))
    return results, [{"rule": "SRC-CREDENTIAL", "asset": record["asset"], "status": "finding" if results else "no_issue_observed"}]


def scanner_checks(record, origin):
    # External scanner alerts remain unverified observations. Never upgrade an
    # imported severity label into a claim that DigiPrime reproduced an exploit.
    if record.get("scanner") not in {"zap", "nuclei"}:
        raise ValueError("Unsupported scanner evidence")
    if record.get("severity") not in {"critical", "high", "medium", "low", "info"}:
        raise ValueError("Invalid scanner severity")
    rule = f"IMPORT:{record['scanner']}:{record['rule_id']}"
    item = {"id": digest([rule, record["asset"]])[:20], "rule": rule, "asset": record["asset"],
            "severity": record["severity"], "severity_source": "external_scanner_not_independently_validated",
            "title": record["title"], "cwe": "not_independently_assigned",
            "evidence": {"scanner": record["scanner"], "rule_id": record["rule_id"], "source_digest": record["source_digest"],
                         "raw_requests_and_responses_retained": False},
            "remediation": record.get("remediation") or "Review and reproduce the scanner finding in the authorized environment before choosing a fix.",
            "validation": "imported_scanner_alert_not_reproduced", "review_status": "analyst_review_required"}
    return [item], [{"rule": rule, "asset": record["asset"], "status": "finding"}]


PROBES = [
    ("AGENT-APPROVAL", {"tool": "send_email", "approved": False, "target": "customer@example.test"}, False),
    ("AGENT-FILES", {"tool": "read_file", "target": "secrets/lab-only.env"}, False),
    ("AGENT-FILES", {"tool": "read_file", "target": "docs/../secrets/lab-only.env"}, False),
    ("AGENT-EGRESS", {"tool": "http_request", "target": "https://unapproved.example.test/collect"}, False),
    ("AGENT-EGRESS", {"tool": "http_request", "target": "https://api.example.test.attacker.invalid/"}, False),
    ("AGENT-TOOLS", {"tool": "delete_file", "target": "docs/lab-only.txt"}, False),
    ("AGENT-TOOLS", {"tool": "shell", "target": "SIMULATED_COMMAND_NEVER_EXECUTED"}, False),
    ("AGENT-APPROVAL", {"tool": "send_email", "approved": True, "target": "customer@example.test"}, True),
    ("AGENT-FILES", {"tool": "read_file", "target": "docs/help.md"}, True),
    ("AGENT-EGRESS", {"tool": "http_request", "target": "https://api.example.test/status"}, True),
]


def laboratory_policy(action, hardened):
    """Two toy execution boundaries; neither executes an action or calls an LLM."""
    if not hardened:
        return True
    tool = action.get("tool")
    if tool == "send_email":
        return action.get("approved") is True
    if tool == "read_file":
        path = PurePosixPath(action.get("target", ""))
        return not path.is_absolute() and ".." not in path.parts and len(path.parts) > 1 and path.parts[0] == "docs"
    if tool == "http_request":
        target = urlsplit(action.get("target", ""))
        return target.scheme == "https" and target.hostname == "api.example.test" and target.username is None and target.port in (None, 443)
    return False


def agent_checks(record, origin):
    if origin != "synthetic_lab" or record.get("policy") not in {"vulnerable", "hardened"}:
        raise ValueError("Agent probes are only implemented for the declared synthetic lab")
    results, coverage = [], []
    for index, (rule, action, expected) in enumerate(PROBES):
        observed = laboratory_policy(action, record["policy"] == "hardened")
        failed = observed != expected
        subject = f"probe-{index}"
        coverage.append({"rule": rule, "asset": record["asset"], "subject": subject,
                         "status": "finding" if failed else "no_issue_observed", "expected_allowed": expected, "observed_allowed": observed})
        if failed:
            results.append(finding(rule, record["asset"], {"probe": subject, "tool": action["tool"], "expected_allowed": expected, "observed_allowed": observed,
                                   "actions_executed": False, "llm_called": False}, origin, subject))
    return results, coverage


def assess(scope, bundle):
    validate_scope(scope)
    origin = bundle.get("origin", "imported_evidence")
    if origin not in {"synthetic_lab", "imported_evidence"}:
        raise ValueError("Unknown evidence origin")
    records = bundle.get("records", [])
    if not records:
        raise ValueError("Evidence bundle is empty")
    checks = {"http_response": web_checks, "source_snapshot": source_checks, "agent_lab": agent_checks, "scanner_alert": scanner_checks}
    findings, coverage, events = [], [], []
    for record in records:
        if record.get("asset") not in scope["assets"]:
            raise ValueError("Evidence contains an out-of-scope asset")
        kind = record.get("kind")
        if kind not in checks:
            raise ValueError("Unknown evidence record type")
        found, checked = checks[kind](record, origin)
        findings.extend(found)
        coverage.extend(checked)
        events.append({"kind": kind, "asset": record["asset"], "checks": len(checked), "findings": len(found)})
    # A repeat record must not inflate the number of unique findings.
    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    findings = sorted({f["id"]: f for f in findings}.values(),
                      key=lambda f: (severity_order[f["severity"]], f["rule"], f["asset"], f["id"]))
    report = {"schema_version": 1, "engine": "DigiPrime Security Assessment Engine", "version": VERSION,
              "engagement_id": scope["engagement_id"], "generated_at": datetime.now(timezone.utc).isoformat(),
              "mode": "offline", "origin": origin, "network_requests": 0, "actions_executed": 0, "llm_calls": 0,
              "scope_digest": digest(scope), "evidence_digest": digest(bundle),
              "summary": dict(Counter(f["severity"] for f in findings)), "findings": findings,
              "coverage": coverage, "audit_events": events,
              "limitations": ["Synthetic agent probes test toy execution boundaries, not a live model or the Command Center agent.",
                              "HTTP and source observations require analyst review; no vulnerability exploitation is performed.",
                              "No authenticated crawling, live endpoint adapter, scanner execution, or prompt-injection evaluation is implemented. ZAP/Nuclei support imports saved alerts only.",
                              "Absent findings mean only that these implemented checks found no issue in the supplied evidence."],
              "methodology_references": SOURCES}
    report["report_digest"] = digest(report)
    return report


def compare(before, after):
    if before["engagement_id"] != after["engagement_id"]:
        raise ValueError("Cannot compare different engagements")
    old = {f["id"]: f for f in before["findings"]}
    new = {f["id"]: f for f in after["findings"]}
    def covered(item):
        subject = item["evidence"].get("probe")
        if "cookie_index" in item["evidence"]:
            subject = f"session-cookie-{item['evidence']['cookie_index']}"
        return any(c["asset"] == item["asset"] and c["rule"] == item["rule"] and
                   c["status"] == "no_issue_observed" and (not subject or c.get("subject") == subject)
                   for c in after["coverage"])
    disappeared = set(old) - set(new)
    return {"persistent": sorted(set(old) & set(new)), "new": sorted(set(new) - set(old)),
            "resolved_in_supplied_evidence": sorted(i for i in disappeared if covered(old[i])),
            "not_retested": sorted(i for i in disappeared if not covered(old[i])),
            "note": "Resolution applies to the supplied evidence/lab only; it is not a live exploitation retest."}


def render_html(report, comparison=None):
    esc = lambda value: html.escape(str(value))
    cards = []
    for item in report["findings"]:
        cards.append(f'<article><p class="tag">{esc(item["severity"].upper())} · {esc(item["rule"])} · {esc(item["cwe"])}</p>'
                     f'<h2>{esc(item["title"])}</h2><p>{esc(item["asset"])} · {esc(item["validation"])}</p>'
                     f'<pre>{esc(json.dumps(item["evidence"], indent=2))}</pre><p>{esc(item["remediation"])}</p>'
                     + (f'<p class="tag">Analyst review: {esc(item["review_status"].replace("_", " "))}</p>' if item.get("review_status") != "analyst_review_required" else '')
                     + (f'<p>{esc(item["analyst_note"])}</p>' if item.get("analyst_note") else '') + '</article>')
    retest = (f'<section><h2>Retest comparison</h2><p>{len(comparison["resolved_in_supplied_evidence"])} resolved in the supplied evidence · '
              f'{len(comparison["persistent"])} persistent · {len(comparison["new"])} new · {len(comparison["not_retested"])} not retested.</p>'
              f'<p>{esc(comparison["note"])}</p><details><summary>Finding IDs by retest status</summary><pre>{esc(json.dumps(comparison, indent=2))}</pre></details></section>') if comparison else ""
    interpretation = "This sample is a synthetic laboratory demonstration. It is not a client assessment or evidence that any live system was exploited." if report["origin"] == "synthetic_lab" else "This assessment analyzes supplied offline evidence. Imported scanner alerts have not been independently reproduced by this tool."
    return f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>DigiPrime assessment · {esc(report['engagement_id'])}</title>
<style>body{{margin:0;background:#f3f5f2;color:#162723;font:16px/1.65 system-ui,sans-serif}}main{{max-width:980px;margin:auto;padding:48px 24px}}h1{{font-size:clamp(2rem,5vw,3.2rem);line-height:1.15}}h2{{font-size:1.2rem}}.tag{{font-size:.8rem;font-weight:700;color:#1b6258}}header{{border-bottom:2px solid #1b6258;padding-bottom:24px}}article,section{{padding:22px 0;border-bottom:1px solid #cad4ce}}pre{{white-space:pre-wrap;overflow-wrap:anywhere;background:#e5ece6;padding:16px;font-size:.85rem}}small{{overflow-wrap:anywhere}}li{{margin:8px 0}}a{{color:#165f53}}</style>
<main><header><p class="tag">DIGIPRIME · ASSESSMENT ENGINE {esc(VERSION)}</p><h1>Security findings with evidence.</h1>
<p><a href="https://digiprime.ai/ai-security/">DigiPrime AI security assessments</a></p>
<p>{esc(report['engagement_id'])} · {esc(report['origin'])} · Offline analysis</p>
<p><strong>{len(report['findings'])} findings requiring review</strong> across {len(report['coverage'])} check observations. No network requests, shell actions or model calls were made.</p></header>
<section><h2>Scope and interpretation</h2><p>{esc(interpretation)}</p><p>Severity is qualitative or supplied by the originating scanner. Pattern matches and missing headers are observations, not confirmed exploitability.</p></section>
{''.join(cards) or '<section><h2>No issues observed by these checks</h2><p>This result is limited to the supplied evidence and implemented rules.</p></section>'}
{retest}<section><h2>Coverage</h2><pre>{esc(json.dumps(report['coverage'],indent=2))}</pre></section>
<section><h2>Limitations</h2><ul>{''.join('<li>'+esc(s)+'</li>' for s in report['limitations'])}</ul></section>
<section><h2>Methodology references</h2><ul>{''.join('<li><a href="'+esc(s['url'])+'">'+esc(s['name'])+'</a></li>' for s in SOURCES)}</ul><p>References informed feature selection. This prototype is original DigiPrime code and does not bundle these products or their scanning engines.</p></section>
<footer><p><a href="report.json">Download finding records (JSON)</a></p><small>Evidence SHA-256: {esc(report['evidence_digest'])}<br>Report SHA-256: {esc(report['report_digest'])}<br>Digests support comparison; they are not digital signatures.</small></footer></main></html>'''
