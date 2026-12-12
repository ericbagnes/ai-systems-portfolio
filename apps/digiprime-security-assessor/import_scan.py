#!/usr/bin/env python3
"""Normalize saved ZAP JSON / Nuclei HTTP JSONL reports; never execute scanners."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

from engine import validate_scope

SECRETS = re.compile(r"(?:xkeysib-[A-Za-z0-9_-]+|sk-ant-[A-Za-z0-9_-]+|(?:bot)?\d{8,12}:[A-Za-z0-9_-]{30,})")


def clean(value):
    return SECRETS.sub("[REDACTED]", re.sub(r"<[^>]+>", "", str(value)))[:1500]


def asset_url(value):
    parsed = urlsplit(value)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Only HTTP(S) scanner asset URLs without embedded credentials are supported")
    return urlunsplit((parsed.scheme.lower(), parsed.netloc.lower(), parsed.path or "/", "", ""))


def normalize(raw, scanner, scope):
    validate_scope(scope)
    fingerprint = hashlib.sha256(raw.encode()).hexdigest()
    records = []
    def add(url, rule_id, title, severity, remediation=""):
        asset = asset_url(url)
        if asset not in scope["assets"]:
            raise ValueError("Scanner export contains an out-of-scope asset")
        identifier = str(rule_id)
        if not re.fullmatch(r"[A-Za-z0-9_.:-]{1,150}", identifier):
            raise ValueError("Unsupported scanner rule identifier")
        records.append({"kind": "scanner_alert", "asset": asset, "scanner": scanner, "rule_id": identifier,
                        "title": clean(title), "severity": severity, "remediation": clean(remediation), "source_digest": fingerprint})
    if scanner == "zap":
        for site in json.loads(raw).get("site", []):
            for alert in site.get("alerts", []):
                severity = {"0":"info", "1":"low", "2":"medium", "3":"high"}.get(str(alert.get("riskcode")))
                if not severity:
                    raise ValueError("Unknown ZAP risk code")
                for instance in alert.get("instances", []):
                    add(instance["uri"], alert["pluginid"], alert.get("name", "Scanner alert"), severity, alert.get("solution", ""))
    elif scanner == "nuclei":
        for line in raw.splitlines():
            if not line.strip():
                continue
            item = json.loads(line)
            info = item["info"]
            severity = info.get("severity", "info")
            if severity not in {"critical", "high", "medium", "low", "info"}:
                raise ValueError("Unknown Nuclei severity")
            add(item["matched-at"], item["template-id"], info.get("name", "Scanner alert"), severity, info.get("remediation", ""))
    else:
        raise ValueError("Unsupported scanner format")
    if not records:
        raise ValueError("No supported alerts imported; an empty export is not evidence of a clean assessment")
    return {"origin":"imported_evidence", "records":records}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--format", required=True, choices=["zap", "nuclei"])
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--scope", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    bundle = normalize(args.input.read_text(), args.format, json.loads(args.scope.read_text()))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(bundle, indent=2))
    args.output.chmod(0o600)
    print(json.dumps({"imported_alerts":len(bundle["records"]), "format":args.format, "output":str(args.output)}))


if __name__ == "__main__":
    main()
