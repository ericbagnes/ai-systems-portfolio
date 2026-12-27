#!/usr/bin/env python3
"""A deny list for shell commands that an AI agent wants to run.

The agent has real shell access and no approval step, so the dangerous cases are blocked in
code before a command runs. A bad model call or a compromised chat account cannot talk its way
past a check that does not consult the model.

It blocks four groups: recursive or forced deletes, force pushes, reading protected paths
(`secrets`, `.env`), and indirection that hides one of those (quote splicing, wildcards,
command substitution, Python or perl one liners, decode and pipe into a shell).

Limits, stated plainly: a pattern list over free form shell text cannot list every way to cause
the same damage. The first version of this list was checked against 14 hand picked strings and
was bypassed within hours by three plain commands (`rm -r`, `git push -uf`, `cd secrets && cat *`).
Those are closed and covered by tests/test_command_denylist.py, but a determined bypass through
encoding or indirection is still possible in principle. Treat this as a floor, not a sandbox.
"""
import re
import shlex


def _is_recursive_delete(command):
    if not re.search(r"\brm\b", command, re.IGNORECASE):
        return False
    try:
        tokens = shlex.split(command)
    except ValueError:
        tokens = command.split()
    for tok in tokens:
        if tok in ("-r", "-R", "--recursive"):
            return True
        if tok.startswith("-") and not tok.startswith("--") and re.search(r"[rR]", tok[1:]):
            return True
    return False


def _is_git_force_push(command):
    try:
        tokens = shlex.split(command)
    except ValueError:
        tokens = command.split()
    if "git" not in tokens or "push" not in tokens:
        return False
    for tok in tokens[tokens.index("push") + 1 :]:
        if tok in ("--force", "--force-with-lease"):
            return True
        if tok.startswith("-") and not tok.startswith("--") and "f" in tok[1:]:
            return True
        # A leading + on a refspec forces that ref ("+main", "HEAD:+main") with no -f flag.
        if not tok.startswith("-") and (tok.startswith("+") or ":+" in tok):
            return True
    return False


def _touches_secrets(command):
    if re.search(r"\bsecrets\b", command, re.IGNORECASE):
        return True
    has_env = bool(re.search(r"\.env\b", command, re.IGNORECASE))
    has_only_example = bool(re.search(r"\.env\.example\b", command, re.IGNORECASE)) and not re.search(
        r"\.env\b(?!\.example\b)", command, re.IGNORECASE
    )
    return has_env and not has_only_example


def _unquoted(command):
    """Remove quotes and backslashes the shell would drop, so sec''rets reads as secrets."""
    return re.sub(r"""['"\\]""", "", command)


def _glob_reaches_secrets(command):
    """A wildcard token that could expand to .env or secrets (cat .e*, ls sec*, cat .en?)."""
    import fnmatch

    try:
        tokens = shlex.split(command)
    except ValueError:
        tokens = command.split()
    protected = (".env", "secrets")
    for tok in tokens:
        if not re.search(r"[*?\[]", tok):
            continue
        for part in tok.split("/"):
            if part and any(fnmatch.fnmatch(name, part) for name in protected):
                return True
    return False


def _glued_substitution(command):
    """$(...) or backticks fused to neighbouring text build a name at run time (cat $(echo .e)nv)."""
    if re.search(r"\$'|\$\{[^}]*\}[A-Za-z0-9._/-]|[A-Za-z0-9._/-]\$\{", command):
        return True  # ANSI-C quoting or a variable fused into a word
    return bool(re.search(r"[^\s\"'=]\$\(|\)[A-Za-z0-9._/-]|[^\s\"'=]`|`[A-Za-z0-9._/-]", command))


def _hidden_python_destruction(command):
    return bool(re.search(r"__import__|os\s*\.\s*(system|popen|exec\w*|spawn\w*)|getattr\s*\(\s*os\b", command))


def _tee_overwrites_tracked_file(command):
    """tee writes its input over any file. Allow scratch locations only (.tmp/, /tmp/, /dev/null)."""
    for match in re.finditer(r"(?<![\w.-])tee\b([^|;&\n]*)", command):
        try:
            args = shlex.split(match.group(1))
        except ValueError:
            return True
        for target in args:
            if target.startswith("-"):
                continue
            if ".." in target.split("/") or not target.startswith((".tmp/", "/tmp/", "/private/tmp/", "/dev/null")):
                return True
    return False


def _other_destruction(command):
    c = command
    return any((
        re.search(r"\bperl\b[^\n]*\b(unlink|rmtree)\b", c),
        re.search(r"\bfind\b[^\n]*-exec(dir)?\s+(sudo\s+)?(rm|shred|unlink)\b", c),
        re.search(r"\bgit\b[^\n]*\breset\b[^\n]*--hard", c),
        re.search(r"\bgit\b[^\n]*\bclean\b[^\n]*\s-[a-zA-Z]*f", c),
        re.search(r"\bshred\b", c),
        re.search(r"\brsync\b[^\n]*--(delete|remove-source)", c),
        re.search(r"\btruncate\b", c),
        re.search(r"\b(chmod|chown|chgrp)\b[^\n]*\s-[a-zA-Z]*R", c),  # recursive permission or owner change
        re.search(r"(^|[;&|]\s*):?\s*>\s*[^\s>]", c),  # truncating a file with a bare redirect
        re.search(r"<\(\s*(curl|wget)\b", c),  # process substitution of a download
    ))


DENY_CHECKS = [
    (_is_recursive_delete, "rm -r (recursive delete) — a force flag is not required for this to be destructive"),
    (
        lambda c: bool(re.search(r"\bfind\b[^\n;|&]*-delete\b", c, re.IGNORECASE)),
        "find -delete",
    ),
    (
        lambda c: bool(re.search(r"shutil\s*\.\s*rmtree|os\s*\.\s*(remove|unlink|rmdir)|\.unlink\s*\(", c)),
        "a Python delete call (shutil.rmtree / os.remove / os.unlink / Path.unlink)",
    ),
    (
        lambda c: bool(re.search(r"\bdd\b\s+if=", c, re.IGNORECASE)),
        "dd (raw disk/file overwrite)",
    ),
    (_is_git_force_push, "git push --force (or -f, including combined short flags like -uf)"),
    (lambda c: _touches_secrets(c) or _touches_secrets(_unquoted(c)) or _glob_reaches_secrets(_unquoted(c)),
     "referencing secrets or .env, including by wildcard or quote splicing"),
    (_glued_substitution, "command substitution fused into a word (a way to build a protected name at run time)"),
    (_hidden_python_destruction, "Python or shell indirection (__import__, os.system, os.popen) that can hide a delete"),
    (_tee_overwrites_tracked_file, "tee into a file outside .tmp/ or /tmp (it overwrites the target)"),
    (_other_destruction, "destructive git/find/perl/shred, a truncating redirect, or a piped download"),
    (
        lambda c: bool(re.search(r"\bbase64\b[^\n]*-[dD]\b[^\n]*\|[^\n]*\b(ba)?sh\b", c))
        or bool(re.search(r"\bcurl\b[^\n]*\|[^\n]*\b(ba)?sh\b", c, re.IGNORECASE))
        or bool(re.search(r"\bwget\b[^\n]*\|[^\n]*\b(ba)?sh\b", c, re.IGNORECASE))
        or bool(re.search(r"\bxxd\b[^\n]*-r\b[^\n]*\|", c, re.IGNORECASE))
        or bool(re.search(r"\beval\b", c, re.IGNORECASE)),
        "decoding/fetching and piping into a shell, or eval — blocked outright as a denylist-bypass pattern",
    ),
]



def check_denylist(command):
    """Return the reason a command is blocked, or None when it is allowed."""
    for check, reason in DENY_CHECKS:
        if check(command):
            return reason
    return None
