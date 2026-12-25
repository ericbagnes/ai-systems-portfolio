"""Shared logging for tools: one format, and secrets are redacted before they reach any handler.

Usage:
    from log import get_logger
    log = get_logger(__name__)
    log.info("synced %d rows", n)

Output goes to stderr, so a tool's stdout (data other tools or the agent read) is never polluted.
"""
import logging
import os
import re
import sys

_SECRET = re.compile(
    r"(?i)(bearer\s+[a-z0-9._~+/=-]{8,}"
    r"|(?:api[_-]?key|token|secret|password|authorization)\s*[=:]\s*(?:bearer\s+|basic\s+)?\S+"
    r"|(?:sk|xox[a-z]|ghp|gho|pat)[-_][a-z0-9_-]{12,}"
    r"|eyJ[a-z0-9_-]{10,}\.[a-z0-9_-]{10,}\.[a-z0-9_-]{5,})"
)


def redact(text: str) -> str:
    return _SECRET.sub("[redacted]", text)


class _RedactingFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        return redact(super().format(record))


def get_logger(name: str) -> logging.Logger:
    logger = logging.getLogger(name)
    if not any(getattr(h, "_wat", False) for h in logger.handlers):
        handler = logging.StreamHandler(sys.stderr)
        handler.setFormatter(_RedactingFormatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
        handler._wat = True  # type: ignore[attr-defined]
        logger.addHandler(handler)
        logger.propagate = False
    logger.setLevel(os.environ.get("LOG_LEVEL", "INFO").upper())
    return logger
