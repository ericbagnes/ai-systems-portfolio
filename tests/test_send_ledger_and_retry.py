import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

import threading

import pytest
import requests

import reliability as rel


def http_error(code):
    resp = requests.Response()
    resp.status_code = code
    return requests.HTTPError(response=resp)


class Flaky:
    def __init__(self, failures, error):
        self.calls, self.failures, self.error = 0, failures, error

    def __call__(self):
        self.calls += 1
        if self.calls <= self.failures:
            raise self.error
        return "ok"


def no_wait(delays):
    return dict(sleep=delays.append, jitter=lambda: 1.0)


@pytest.mark.parametrize("exc,expected", [
    (requests.Timeout(), True), (requests.ConnectionError(), True), (http_error(429), True),
    (http_error(503), True), (http_error(400), False), (http_error(401), False), (http_error(404), False),
    (ValueError("bad"), False), (KeyError("x"), False),
])
def test_which_errors_count_as_transient(exc, expected):
    assert rel.is_transient(exc) is expected


def test_retries_transient_errors_then_succeeds_with_growing_delays():
    delays = []
    fn = Flaky(2, requests.Timeout())
    assert rel.retry_call(fn, base_delay=1.0, **no_wait(delays)) == "ok"
    assert fn.calls == 3 and delays == [1.0, 2.0]


def test_gives_up_after_the_attempt_limit_and_raises_the_last_error():
    fn = Flaky(99, requests.Timeout())
    with pytest.raises(requests.Timeout):
        rel.retry_call(fn, attempts=3, **no_wait([]))
    assert fn.calls == 3


@pytest.mark.parametrize("error", [http_error(400), http_error(404), ValueError("bad request")])
def test_never_retries_a_request_that_was_wrong(error):
    fn = Flaky(99, error)
    with pytest.raises(type(error)):
        rel.retry_call(fn, **no_wait([]))
    assert fn.calls == 1


def test_delay_is_capped_and_jittered():
    delays = []
    with pytest.raises(requests.Timeout):
        rel.retry_call(Flaky(99, requests.Timeout()), attempts=6, base_delay=10, max_delay=15, sleep=delays.append, jitter=lambda: 0.0)
    assert max(delays) <= 15 and min(delays) >= 5 * 0.99  # jitter floor is half the delay


def test_attempts_must_be_positive():
    with pytest.raises(ValueError):
        rel.retry_call(lambda: 1, attempts=0)


@pytest.fixture
def ledger(tmp_path):
    return rel.SendLedger(tmp_path / "ledger.json")


def test_an_action_runs_once_per_key(ledger):
    sent = []
    assert ledger.run_once("msg-1", lambda: sent.append("a") or "sent") == (True, "sent")
    assert ledger.run_once("msg-1", lambda: sent.append("b") or "sent") == (False, None)
    assert sent == ["a"] and ledger.state("msg-1") == "done"


def test_a_failed_action_retains_an_uncertain_receipt(ledger):
    def boom():
        raise RuntimeError("smtp down")

    with pytest.raises(RuntimeError):
        ledger.run_once("msg-2", boom)
    assert ledger.state("msg-2") == "uncertain"
    with pytest.raises(rel.UncertainDeliveryError):
        ledger.run_once("msg-2", lambda: pytest.fail("must not resend"))


def test_provider_acceptance_followed_by_timeout_is_not_retryable(ledger):
    accepted = []

    def lost_response():
        accepted.append("provider accepted")
        raise requests.Timeout("response lost after acceptance")

    with pytest.raises(requests.Timeout):
        ledger.run_once("lost-response", lost_response)
    assert ledger.state("lost-response") == "uncertain"
    with pytest.raises(rel.UncertainDeliveryError):
        ledger.run_once("lost-response", lost_response)
    assert accepted == ["provider accepted"]


def test_interrupted_claim_is_not_reported_as_success(ledger):
    assert ledger.claim("interrupted")
    with pytest.raises(RuntimeError, match="reconcile"):
        ledger.run_once("interrupted", lambda: pytest.fail("must not dispatch"))


def test_pre_delivery_retry_completes_once(ledger):
    """This fixture knows the first failure occurred before delivery, unlike a timeout in production."""
    delivered = []
    state = {"n": 0}

    def send():
        state["n"] += 1
        if state["n"] == 1:
            raise requests.Timeout()
        delivered.append("m")
        return "sent"

    ran, result = ledger.run_once("msg-3", lambda: rel.retry_call(send, **no_wait([])))
    assert (ran, result, delivered) == (True, "sent", ["m"])
    assert ledger.run_once("msg-3", lambda: rel.retry_call(send, **no_wait([]))) == (False, None)
    assert delivered == ["m"]


def test_concurrent_claims_have_exactly_one_winner(ledger):
    wins, lock = [], threading.Lock()

    def attempt():
        if ledger.claim("race"):
            with lock:
                wins.append(1)

    threads = [threading.Thread(target=attempt) for _ in range(12)]
    [t.start() for t in threads]
    [t.join() for t in threads]
    assert len(wins) == 1


@pytest.mark.parametrize("key", ["", "   "])
def test_empty_keys_are_rejected(ledger, key):
    with pytest.raises(ValueError):
        ledger.claim(key)


def test_a_corrupt_ledger_value_does_not_crash_reads(ledger):
    ledger.path.parent.mkdir(parents=True, exist_ok=True)
    ledger.path.write_text("[]")
    assert ledger.state("x") is None


# --- get_with_retry (reads only)
class FakeGet:
    def __init__(self, statuses):
        self.statuses, self.calls, self.kwargs = list(statuses), 0, []

    def __call__(self, url, **kw):
        self.calls += 1
        self.kwargs.append(kw)
        resp = requests.Response()
        resp.status_code = self.statuses[min(self.calls, len(self.statuses)) - 1]
        resp.url = url
        return resp


@pytest.fixture
def fast(monkeypatch):
    monkeypatch.setattr(rel.time, "sleep", lambda s: None)


def test_get_retries_a_transient_status_then_returns_the_good_response(monkeypatch, fast):
    fake = FakeGet([503, 429, 200])
    monkeypatch.setattr(rel.requests, "get", fake)
    assert rel.get_with_retry("http://x").status_code == 200
    assert fake.calls == 3


def test_get_returns_404_untouched_without_retrying(monkeypatch, fast):
    fake = FakeGet([404])
    monkeypatch.setattr(rel.requests, "get", fake)
    assert rel.get_with_retry("http://x").status_code == 404 and fake.calls == 1


@pytest.mark.parametrize("status", [400, 401, 403])
def test_get_does_not_retry_a_wrong_request(monkeypatch, fast, status):
    fake = FakeGet([status])
    monkeypatch.setattr(rel.requests, "get", fake)
    assert rel.get_with_retry("http://x").status_code == status and fake.calls == 1


def test_get_that_never_recovers_raises_so_fail_closed_callers_stay_closed(monkeypatch, fast):
    fake = FakeGet([500])
    monkeypatch.setattr(rel.requests, "get", fake)
    with pytest.raises(requests.HTTPError):
        rel.get_with_retry("http://x", attempts=3)
    assert fake.calls == 3


def test_get_retries_connection_errors_and_always_sets_a_timeout(monkeypatch, fast):
    calls = []

    def boom(url, **kw):
        calls.append(kw)
        if len(calls) < 2:
            raise requests.ConnectionError("reset")
        return FakeGet([200])(url, **kw)

    monkeypatch.setattr(rel.requests, "get", boom)
    assert rel.get_with_retry("http://x", params={"a": 1}).status_code == 200
    assert calls[0]["timeout"] == 15 and calls[0]["params"] == {"a": 1}


def test_there_is_no_post_retry_helper():
    # Retrying a send is how people get two emails. Keep it impossible by construction.
    assert not hasattr(rel, "post_with_retry")


def test_rejected_by_server_only_for_a_4xx_answer():
    def err(code):
        r = requests.Response()
        r.status_code = code
        return requests.HTTPError(str(code), response=r)
    assert all(rel.rejected_by_server(err(c)) for c in (400, 401, 403, 404, 422, 429))
    assert not any(rel.rejected_by_server(err(c)) for c in (408, 500, 502, 503))
    assert not rel.rejected_by_server(requests.ConnectionError("x"))
    assert not rel.rejected_by_server(requests.Timeout("x"))
    assert not rel.rejected_by_server(requests.HTTPError("no response"))
    assert not rel.rejected_by_server(ValueError("x"))


def test_a_proven_not_delivered_failure_releases_the_claim_so_a_retry_runs(ledger):
    def refuse():
        raise ValueError("refused")
    with pytest.raises(ValueError):
        ledger.run_once("k", refuse, not_delivered=lambda e: isinstance(e, ValueError))
    assert ledger.state("k") is None
    assert ledger.run_once("k", lambda: "sent") == (True, "sent")


def test_any_other_failure_stays_uncertain_even_with_a_not_delivered_test(ledger):
    def reset():
        raise ConnectionError("reset")
    with pytest.raises(ConnectionError):
        ledger.run_once("k", reset, not_delivered=lambda e: isinstance(e, ValueError))
    assert ledger.state("k") == "uncertain"
    with pytest.raises(rel.UncertainDeliveryError):
        ledger.run_once("k", lambda: "again")
