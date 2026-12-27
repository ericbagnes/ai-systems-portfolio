#!/usr/bin/env python3
"""Decision rules for a self healing check of scheduled jobs.

This is the decision core of a health check that runs twice a day over a registry of scheduled
jobs. It holds no scheduler calls, no file reads and no messaging, so every rule can be tested
with plain values. The code that talks to the scheduler, restarts a job or sends an alert lives
in the private repository and calls these functions.

The rules came from a real failure: three automations had silently never been scheduled, and
nothing errored, so nothing alerted. The rules therefore treat "no error" as no evidence.

A job is a dict with: kind ("scheduled" or "always_on"), hour, minute, optional weekdays
(0 is Monday), and optional grace_minutes (default 15).

Actions: none, reinstall, restart, catch_up, escalate. A failed last run is never retried
automatically. It is escalated to a person, because a retry can repeat a send or a payment.
"""
import re
from datetime import timedelta

DEFAULT_GRACE_MINUTES = 15

# Output that means a credential problem. A restart cannot fix these, so they go to a person.
CREDENTIAL_ERROR = re.compile(
    r"invalid_grant|token (has been )?(expired|revoked)|unauthorized|\b401\b|\b403\b|credentials? (missing|invalid)",
    re.IGNORECASE,
)
TOKEN_PATTERN = re.compile(r"(?:bot)?[0-9]{8,12}:[A-Za-z0-9_-]{30,}")


def redact_tokens(text):
    """Remove chat bot tokens from text before it goes into a log or an alert."""
    return TOKEN_PATTERN.sub("[REDACTED_TOKEN]", text)


def fire_time(job, now):
    return now.replace(hour=job["hour"], minute=job["minute"], second=0, microsecond=0)


def due_today(job, now):
    """True once today's scheduled run is old enough that it should have finished."""
    if job["kind"] != "scheduled":
        return False
    weekdays = job.get("weekdays")
    if weekdays is not None and now.weekday() not in weekdays:
        return False
    grace = timedelta(minutes=job.get("grace_minutes", DEFAULT_GRACE_MINUTES))
    return now >= fire_time(job, now) + grace


def output_is_fresh(job, now, output_mtime):
    """True when the job wrote output at or after today's scheduled time."""
    if output_mtime is None:
        return False
    return output_mtime >= fire_time(job, now)


def credential_problem(output):
    return bool(CREDENTIAL_ERROR.search(output or ""))


def decide(job, now, installed, running, last_exit, output_mtime, output=""):
    """Return (status, action, reason) for one job.

    status: healthy, skipped, broken. action: none, reinstall, restart, catch_up, escalate.
    """
    if job["kind"] == "always_on":
        if not installed:
            return "broken", "reinstall", "always on job is not installed"
        if not running:
            return "broken", "restart", "always on process is not running"
        return "healthy", "none", "always on process is running"

    if not installed:
        return "broken", "reinstall", "scheduled job is not installed, so it can never run"
    if running:
        return "skipped", "none", "job is running now; not touching it"
    if last_exit not in (0, None):
        if credential_problem(output):
            return "broken", "escalate", f"last exit {last_exit} with a credential error; a person must fix it"
        return "broken", "escalate", f"last exit {last_exit}; not retried automatically"
    if not due_today(job, now):
        return "skipped", "none", "not due yet"
    if not output_is_fresh(job, now, output_mtime):
        return "broken", "catch_up", "scheduled run left no output today"
    if last_exit is None:
        return "broken", "escalate", "output is fresh but no exit status was recorded; outcome unverified"
    return "healthy", "none", "fresh output and exit 0"
