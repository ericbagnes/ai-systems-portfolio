"""Fail-closed send receipts for DigiPrime follow-ups (no recipient PII).

An interrupted/uncertain send never becomes retryable automatically.
Reconcile it against provider records before an operator changes the receipt.
"""
from __future__ import annotations

import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone

from protected_state import STATE_DIR

DB_PATH = STATE_DIR / "digiprime-delivery.sqlite3"


@contextmanager
def connection() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    DB_PATH.parent.chmod(0o700)
    fd = os.open(DB_PATH, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    os.close(fd)
    DB_PATH.chmod(0o600)
    db = sqlite3.connect(DB_PATH, timeout=30)
    try:
        db.execute("PRAGMA synchronous=FULL")
        db.execute("CREATE TABLE IF NOT EXISTS deliveries (contact_id TEXT, step INTEGER, status TEXT NOT NULL, message_id TEXT, updated_at TEXT NOT NULL, PRIMARY KEY(contact_id, step))")
        db.commit()
        yield db
    finally:
        db.close()


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


def claim(contact_id: object, step: int) -> str:
    with connection() as db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT status FROM deliveries WHERE contact_id=? AND step=?", (str(contact_id), step)).fetchone()
        if row:
            db.commit()
            return str(row[0])
        db.execute("INSERT INTO deliveries VALUES (?, ?, 'sending', NULL, ?)", (str(contact_id), step, now()))
        db.commit()
        return "new"


def record(contact_id: object, step: int, status: str, message_id: str | None = None) -> None:
    if status not in {"accepted", "complete", "uncertain"}:
        raise ValueError("invalid delivery state")
    with connection() as db:
        with db:
            changed = db.execute("UPDATE deliveries SET status=?, message_id=COALESCE(?,message_id), updated_at=? WHERE contact_id=? AND step=?",
                                 (status, message_id, now(), str(contact_id), step)).rowcount
            if changed != 1:
                raise RuntimeError("delivery receipt missing")
