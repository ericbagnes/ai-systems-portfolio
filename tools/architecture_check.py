#!/usr/bin/env python3
"""Architecture ratchet: stop the shared platform layer from being bypassed.

The repo has shared modules (config.py for env vars, reliability.py for retries,
log.py for logging). Adoption was optional, so it drifted. This check makes the
safe path the only path for NEW code without forcing a rewrite of old code.

Rules (counted per file under tools/, excluding the shared modules themselves):
  env   direct os.environ / os.getenv use (use tools/config.py instead)
  http  raw requests.get/post/... calls (route through reliability.retry_call
        or a client module so transient failures are retried the same way)
  stderr  print(..., file=sys.stderr) diagnostics (log through tools/log.py, which redacts
        secrets; printing a tool's result to stdout is fine)
  except  `except Exception`, `except BaseException` or a bare `except:` (catch the
        specific error you can handle; a broad catch hides real failures. A deliberate
        last resort boundary, such as a bot's top level loop, stays in the baseline.)
Plus two structural rules:
  skills  every skill must exist in both .claude/skills and .agents/skills
  layers  module level imports may only point downward:
            foundation (config, log, reliability, ...)  imports no other tool
            clients and oauth helpers (*_client, *_oauth) import foundation or clients
            everything else (jobs, bots, builders) may import any layer
          Imports inside a function are deferred on purpose (CLI helpers, smoke tests)
          and are not counted.

A baseline file records today's counts. A file may stay at or below its baseline
but may never go above it, and a new file starts at zero. When you reduce a count,
run with --update to lock in the improvement. Never raise a baseline to pass.

Informational (never fails): print() counts, to track adoption of log.py.

Usage:
  python tools/architecture_check.py            # check, exit 1 on regression
  python tools/architecture_check.py --update   # lower the baseline after fixes
  python tools/architecture_check.py --report   # adoption summary
"""
from __future__ import annotations

import argparse
import ast
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"
BASELINE = TOOLS / "architecture_baseline.json"

# The shared layer itself is allowed to touch the primitives it wraps.
EXEMPT = {"config.py", "log.py", "reliability.py", "architecture_check.py"}

RULES: dict[str, re.Pattern[str]] = {
    "env": re.compile(r"\bos\.(environ|getenv)\b"),
    "http": re.compile(r"\brequests\.(get|post|put|patch|delete|request)\("),
    "stderr": re.compile(r"\bfile\s*=\s*sys\.stderr\b"),
    "except": re.compile(r"^\s*except\s*(?::|[^:\n]*\b(?:Exception|BaseException)\b[^:\n]*:)", re.MULTILINE),
}
FOUNDATION = {
    "config", "log", "reliability", "llm_trace", "prompt_registry",
    "protected_state", "delivery_journal", "commercial_email_guard",
}
CLIENT_SUFFIXES = ("_client", "_oauth")
CLIENT_EXTRA = {"slack_post", "snapshot_store", "google_oauth"}
PRINT = re.compile(r"^\s*print\(", re.MULTILINE)


def scan(tools_dir: Path = TOOLS) -> dict[str, dict[str, int]]:
    """Return {filename: {rule: count}} for files with at least one hit."""
    found: dict[str, dict[str, int]] = {}
    for path in sorted(tools_dir.glob("*.py")):
        if path.name in EXEMPT:
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        counts = {rule: len(rx.findall(text)) for rule, rx in RULES.items()}
        counts = {rule: n for rule, n in counts.items() if n}
        if counts:
            found[path.name] = counts
    return found


def regressions(current: dict[str, dict[str, int]], baseline: dict[str, dict[str, int]]) -> list[str]:
    problems: list[str] = []
    for name, counts in current.items():
        for rule, n in counts.items():
            allowed = baseline.get(name, {}).get(rule, 0)
            if n > allowed:
                hint = {
                    "env": "use tools/config.py",
                    "http": "use reliability.retry_call or a client module",
                    "except": "catch the specific exception you can handle",
                    "stderr": "log through tools/log.py, which redacts secrets",
                }[rule]
                problems.append(f"{name}: {rule} count {n} exceeds baseline {allowed} ({hint})")
    return problems


def skill_drift(root: Path = ROOT) -> list[str]:
    claude, agents = root / ".claude" / "skills", root / ".agents" / "skills"
    if not claude.is_dir() or not agents.is_dir():
        return []
    a = {p.name for p in claude.iterdir() if (p / "SKILL.md").is_file()}
    b = {p.name for p in agents.iterdir() if (p / "SKILL.md").is_file()}
    problems = [f"skill {n} exists only in .claude/skills" for n in sorted(a - b)]
    problems += [f"skill {n} exists only in .agents/skills" for n in sorted(b - a)]
    return problems


def _layer(name: str) -> int:
    if name in FOUNDATION:
        return 0
    if name.endswith(CLIENT_SUFFIXES) or name in CLIENT_EXTRA:
        return 1
    return 2


def _module_level_imports(source: str) -> set[str]:
    """Names imported at module level, including inside module level if/try blocks."""
    found: set[str] = set()

    def visit(nodes: list[ast.stmt]) -> None:
        for node in nodes:
            if isinstance(node, ast.Import):
                found.update(a.name.split(".")[0] for a in node.names)
            elif isinstance(node, ast.ImportFrom) and node.level == 0 and node.module:
                found.add(node.module.split(".")[0])
            elif isinstance(node, (ast.If, ast.Try)):
                for block in (node.body, node.orelse, *(h.body for h in getattr(node, "handlers", [])),
                              getattr(node, "finalbody", [])):
                    visit(block)

    visit(ast.parse(source).body)
    return found


def layer_violations(tools_dir: Path = TOOLS) -> list[str]:
    modules = {p.stem for p in tools_dir.glob("*.py")}
    problems: list[str] = []
    for path in sorted(tools_dir.glob("*.py")):
        me = _layer(path.stem)
        if me == 2:
            continue
        try:
            imported = _module_level_imports(path.read_text(encoding="utf-8", errors="replace"))
        except SyntaxError:
            continue
        for dep in sorted((imported & modules) - {path.stem}):
            if _layer(dep) > me:
                kind = "foundation" if me == 0 else "client"
                problems.append(f"{path.name}: {kind} module imports upward at module level: {dep}")
    return problems


def load_baseline(path: Path = BASELINE) -> dict[str, dict[str, int]]:
    if not path.is_file():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def lowered(current: dict[str, dict[str, int]], baseline: dict[str, dict[str, int]]) -> dict[str, dict[str, int]]:
    """New baseline: current counts, but never above the old baseline."""
    merged: dict[str, dict[str, int]] = {}
    for name, counts in current.items():
        for rule, n in counts.items():
            allowed = baseline.get(name, {}).get(rule, 0)
            merged.setdefault(name, {})[rule] = min(n, allowed)
    return {k: {r: n for r, n in v.items() if n} for k, v in merged.items() if any(v.values())}


def report() -> str:
    files = [p for p in TOOLS.glob("*.py") if p.name not in EXEMPT]
    text = {p.name: p.read_text(encoding="utf-8", errors="replace") for p in files}
    uses = lambda mod: sum(1 for t in text.values() if re.search(rf"^(from|import) {mod}\b", t, re.MULTILINE))  # noqa: E731
    printers = sum(1 for t in text.values() if PRINT.search(t))
    cur = scan()
    lines = [
        f"tools scanned: {len(files)}",
        f"import config: {uses('config')}  reliability: {uses('reliability')}  log: {uses('log')}  llm_trace: {uses('llm_trace')}",
        f"files using print(): {printers}",
        f"files with direct env access: {sum(1 for c in cur.values() if 'env' in c)}",
        f"files with raw requests calls: {sum(1 for c in cur.values() if 'http' in c)}",
    ]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--update", action="store_true", help="lower the baseline to current counts")
    ap.add_argument("--report", action="store_true", help="print an adoption summary")
    ap.add_argument("--init", action="store_true", help="seed the baseline from current counts (first run only)")
    args = ap.parse_args(argv)

    current, baseline = scan(), load_baseline()
    if args.report:
        print(report())
        return 0
    if args.init:
        BASELINE.write_text(json.dumps(current, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        print(f"baseline seeded: {BASELINE.relative_to(ROOT)}")
        return 0
    if args.update:
        BASELINE.write_text(json.dumps(lowered(current, baseline), indent=2, sort_keys=True) + "\n", encoding="utf-8")
        print(f"baseline written: {BASELINE.relative_to(ROOT)}")
        return 0

    problems = regressions(current, baseline) + skill_drift() + layer_violations()
    for p in problems:
        print(f"FAIL {p}")
    if problems:
        return 1
    print("architecture check: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
