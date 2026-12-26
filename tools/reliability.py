#!/usr/bin/env python3
"""Reliability helpers: bounded retries for transient errors, and idempotent sends.

retry_call   Retry only errors that can succeed later (timeouts, connection resets, HTTP 429
             and 5xx), with exponential backoff and jitter, and give up after a few tries.
             Never retries a request that failed because it was wrong (HTTP 4xx other than 429).

SendLedger   An action keyed by a unique string runs at most once. The key is claimed BEFORE
             the action, so two overlapping runs cannot both send. An exception retains an
             uncertain receipt: the provider may have accepted before its response was lost.
             Interrupted or uncertain work requires reconciliation, never automatic resend.
"""
from __future__ import annotations

import random
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any, TypeVar

import requests

from log import get_logger
from protected_state import read_json, state_path, update_json

log = get_logger(__name__)
T = TypeVar("T")


class UncertainDeliveryError(RuntimeError):
    """A prior attempt may have delivered; do not report success or dispatch again."""

TRANSIENT_STATUS = {429, 500, 502, 503, 504}


def is_transient(exc: BaseException) -> bool:
    """True for errors that may succeed on a later attempt."""
    if isinstance(exc, (requests.ConnectionError, requests.Timeout, TimeoutError, ConnectionError)):
        return True
    if isinstance(exc, requests.HTTPError) and exc.response is not None:
        return exc.response.status_code in TRANSIENT_STATUS
    return False


def retry_call(
    fn: Callable[[], T],
    *,
    attempts: int = 4,
    base_delay: float = 1.0,
    max_delay: float = 30.0,
    transient: Callable[[BaseException], bool] = is_transient,
    sleep: Callable[[float], None] = time.sleep,
    jitter: Callable[[], float] = random.random,
) -> T:
    if attempts < 1:
        raise ValueError("attempts must be at least 1")
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except Exception as exc:
            if attempt == attempts or not transient(exc):
                raise
            delay = min(max_delay, base_delay * (2 ** (attempt - 1))) * (0.5 + jitter() / 2)
            log.warning("transient %s, retry %d/%d in %.1fs", type(exc).__name__, attempt, attempts - 1, delay)
            sleep(delay)
    raise AssertionError("unreachable")


def get_with_retry(url: str, *, attempts: int = 4, timeout: float = 15, **kwargs: Any) -> requests.Response:
    """requests.get with bounded retries for transient failures. READS ONLY.

    Never use this for a request that changes something: a POST that timed out may
    already have been accepted, and retrying it would do the thing twice. Sends and
    creates go through SendLedger instead.

    Returns the response untouched for any non-transient status (so a caller can still
    handle 404 itself and call raise_for_status for the rest). A transient status
    (429, 5xx) that survives every attempt raises requests.HTTPError, so a caller that
    fails closed on errors keeps doing so.
    """
    def once() -> requests.Response:
        resp = requests.get(url, timeout=timeout, **kwargs)
        if resp.status_code in TRANSIENT_STATUS:
            resp.raise_for_status()
        return resp

    # Looked up at call time (not bound as a default) so tests can replace sleeping.
    return retry_call(once, attempts=attempts, sleep=lambda seconds: time.sleep(seconds))


class SendLedger:
    """Records which idempotency keys were claimed or completed. Keys must not contain secrets
    or personal data: use a hash or an internal id, for example a pending item id."""

    def __init__(self, path: Path | None = None) -> None:
        self.path = path or state_path("send_ledger.json")

    def _read(self) -> dict[str, str]:
        data = read_json(self.path, {})
        return data if isinstance(data, dict) else {}

    def claim(self, key: str) -> bool:
        """Atomically reserve the key. False means it was already claimed or done."""
        if not key or not key.strip():
            raise ValueError("idempotency key must not be empty")

        def mutate(data: dict[str, str]) -> bool:
            if key in data:
                return False
            data[key] = "claimed"
            return True

        return bool(update_json(self.path, mutate, {}))

    def done(self, key: str) -> None:
        update_json(self.path, lambda data: data.__setitem__(key, "done"), {})

    def release(self, key: str) -> None:
        """Operator-only release of a claim proven not to have reached the provider.

        Never call this automatically on an exception. Uncertain receipts cannot be
        released through this method; reconcile provider records first.
        """
        def mutate(data: dict[str, str]) -> None:
            if data.get(key) == "claimed":
                del data[key]

        update_json(self.path, mutate, {})

    def resolve(self, key: str, *, delivered: bool) -> str:
        """Operator reconciliation of an unresolved key after checking the provider's own records.

        delivered=True records it as done (the action happened, never repeat it). delivered=False
        removes the key so the action may run again. Only a "claimed" or "uncertain" key can be
        resolved; a done or unknown key raises ValueError. Returns the new state."""
        def mutate(data: dict[str, str]) -> str:
            current = data.get(key)
            if current not in ("claimed", "uncertain"):
                raise ValueError(f"key is {current!r}, only claimed or uncertain keys can be resolved")
            if delivered:
                data[key] = "done"
                return "done"
            del data[key]
            return "released"

        return str(update_json(self.path, mutate, {}))

    def state(self, key: str) -> str | None:
        return self._read().get(key)

    def run_once(self, key: str, action: Callable[[], T], *,
                 not_delivered: Callable[[BaseException], bool] | None = None) -> tuple[bool, T | None]:
        """Run action at most once for this key. Returns (ran, result).

        not_delivered: optional test applied to an exception. Return True ONLY when the error
        proves the provider did not act (see rejected_by_server). The claim is then released so
        the action can be retried after the cause is fixed. Any other failure stays "uncertain"."""
        if not self.claim(key):
            status = self.state(key)
            if status != "done":
                raise UncertainDeliveryError("Delivery is unresolved; reconcile provider records before retrying.")
            log.info("skipping duplicate action for completed key")
            return False, None
        try:
            result = action()
        except BaseException as exc:
            if not_delivered is not None and not_delivered(exc):
                self.release(key)
            else:
                update_json(self.path, lambda data: data.__setitem__(key, "uncertain"), {})
            raise
        self.done(key)
        return True, result


def rejected_by_server(exc: BaseException) -> bool:
    """True when the error is an HTTP 4xx answer, which means the server refused the request
    and did nothing (for example an expired token). 408 is excluded: a timeout is ambiguous."""
    if not isinstance(exc, requests.HTTPError) or exc.response is None:
        return False
    code = exc.response.status_code
    return 400 <= code < 500 and code != 408


def describe(ledger: SendLedger) -> dict[str, Any]:
    data = ledger._read()
    return {"keys": len(data), "claimed": sum(v == "claimed" for v in data.values())}
