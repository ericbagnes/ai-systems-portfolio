#!/usr/bin/env python3
"""Portable offline CLI; Python standard library only."""
import argparse
import json
from pathlib import Path

from engine import assess, compare, render_html


def main():
    parser = argparse.ArgumentParser(description="DigiPrime offline security assessment prototype")
    parser.add_argument("--scope", required=True, type=Path)
    parser.add_argument("--evidence", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--baseline", type=Path)
    args = parser.parse_args()
    report = assess(json.loads(args.scope.read_text()), json.loads(args.evidence.read_text()))
    comparison = compare(json.loads(args.baseline.read_text()), report) if args.baseline else None
    args.output.mkdir(parents=True, exist_ok=True, mode=0o700)
    (args.output / "report.json").write_text(json.dumps(report, indent=2))
    (args.output / "report.html").write_text(render_html(report, comparison))
    (args.output / "audit.jsonl").write_text("".join(json.dumps(e)+"\n" for e in report["audit_events"]))
    if comparison is not None:
        (args.output / "retest.json").write_text(json.dumps(comparison, indent=2))
    for name in ("report.json", "report.html", "audit.jsonl", "retest.json"):
        path = args.output / name
        if path.exists():
            path.chmod(0o600)
    print(json.dumps({"findings":len(report["findings"]),"severity":report["summary"],"observations":len(report["coverage"]),"origin":report["origin"],"output":str(args.output),"retest":comparison},indent=2))


if __name__ == "__main__":
    main()
