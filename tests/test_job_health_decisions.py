import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

"""Tests for job_health_decisions: each rule is checked with plain values, no scheduler involved."""
from datetime import datetime

import pytest

from job_health_decisions import credential_problem, decide, due_today, output_is_fresh, redact_tokens

MONDAY_10AM = datetime(2026, 12, 21, 10, 0)  # a Monday
JOB = {"kind": "scheduled", "hour": 9, "minute": 0}
FRESH = datetime(2026, 12, 21, 9, 5)
STALE = datetime(2026, 12, 20, 9, 5)


def run(job=JOB, now=MONDAY_10AM, installed=True, running=False, last_exit=0, mtime=FRESH, output=""):
    return decide(job, now, installed, running, last_exit, mtime, output)


def test_healthy_when_output_is_fresh_and_exit_is_zero():
    assert run()[:2] == ("healthy", "none")


def test_job_that_was_never_installed_is_reinstalled_even_with_no_error():
    # The real failure: three jobs never scheduled, nothing errored, nothing alerted.
    assert run(installed=False, last_exit=None, mtime=None)[:2] == ("broken", "reinstall")


def test_missed_run_is_caught_up():
    assert run(mtime=STALE)[:2] == ("broken", "catch_up")


def test_missing_output_file_counts_as_a_missed_run():
    assert run(mtime=None)[:2] == ("broken", "catch_up")


def test_failed_last_run_is_escalated_not_retried():
    assert run(last_exit=1)[:2] == ("broken", "escalate")


def test_credential_error_is_escalated_with_its_own_reason():
    status, action, reason = run(last_exit=1, output="HTTP 401 Unauthorized")
    assert (status, action) == ("broken", "escalate")
    assert "credential" in reason


def test_running_job_is_left_alone():
    assert run(running=True, mtime=None)[:2] == ("skipped", "none")


def test_job_not_due_yet_is_skipped():
    early = datetime(2026, 12, 21, 9, 10)  # inside the 15 minute grace window
    assert run(now=early, mtime=None)[:2] == ("skipped", "none")


def test_fresh_output_without_an_exit_status_is_unverified():
    assert run(last_exit=None)[:2] == ("broken", "escalate")


def test_weekday_only_job_is_not_due_on_the_weekend():
    weekday_job = {**JOB, "weekdays": [0, 1, 2, 3, 4]}
    sunday = datetime(2026, 12, 27, 10, 0)
    assert due_today(weekday_job, sunday) is False
    assert due_today(weekday_job, MONDAY_10AM) is True


def test_always_on_process_that_died_is_restarted():
    always = {"kind": "always_on"}
    assert run(job=always, running=False)[:2] == ("broken", "restart")
    assert run(job=always, running=True)[:2] == ("healthy", "none")
    assert run(job=always, installed=False)[:2] == ("broken", "reinstall")


@pytest.mark.parametrize("text,expected", [
    ("invalid_grant", True), ("Token has been revoked", True), ("403 Forbidden", True),
    ("credentials missing", True), ("connection reset", False), ("retrying in 5 seconds", False),
])
def test_credential_detection(text, expected):
    assert credential_problem(text) is expected


def test_output_freshness_boundary():
    assert output_is_fresh(JOB, MONDAY_10AM, datetime(2026, 12, 21, 9, 0)) is True
    assert output_is_fresh(JOB, MONDAY_10AM, datetime(2026, 12, 21, 8, 59)) is False


def test_bot_tokens_are_redacted_from_alerts():
    secret = "123456789:" + "A" * 35
    assert secret not in redact_tokens(f"failed calling bot{secret}/getMe")
