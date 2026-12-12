import json
import os
from pathlib import Path
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import protected_state
import delivery_journal


def test_concurrent_processes_preserve_every_update(tmp_path):
    path = tmp_path / 'counter.json'
    code = 'from pathlib import Path; import sys; from protected_state import update_json; update_json(Path(sys.argv[1]), lambda v: v.update(count=v.get("count",0)+1), {})'
    env = {**os.environ, 'PYTHONPATH': str(Path(protected_state.__file__).parent)}
    def increment(_):
        subprocess.run([sys.executable, '-c', code, str(path)], env=env, check=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(increment, range(18)))
    assert json.loads(path.read_text())['count'] == 18
    assert path.stat().st_mode & 0o777 == 0o600


def test_interrupted_mutation_preserves_committed_state(tmp_path):
    path = tmp_path / 'state.json'
    protected_state.write_json(path, {'safe': True})
    def fail(value):
        value.clear()
        raise RuntimeError('interrupted')
    with pytest.raises(RuntimeError):
        protected_state.update_json(path, fail, {})
    assert json.loads(path.read_text()) == {'safe': True}


def test_competing_delivery_claims_produce_only_one_new_operation(monkeypatch, tmp_path):
    monkeypatch.setattr(delivery_journal, 'DB_PATH', tmp_path / 'delivery.sqlite3')
    # Initialize the schema before competing writes.
    with delivery_journal.connection():
        pass
    with ThreadPoolExecutor(max_workers=6) as pool:
        claims = list(pool.map(lambda _: delivery_journal.claim('fictional-contact', 1), range(12)))
    assert claims.count('new') == 1
    assert claims.count('sending') == 11
    delivery_journal.record('fictional-contact', 1, 'uncertain')
    assert delivery_journal.claim('fictional-contact', 1) == 'uncertain'
    assert delivery_journal.DB_PATH.stat().st_mode & 0o777 == 0o600


def test_invalid_receipt_and_missing_claim_fail_explicitly(monkeypatch, tmp_path):
    monkeypatch.setattr(delivery_journal, 'DB_PATH', tmp_path / 'delivery.sqlite3')
    with pytest.raises(ValueError):
        delivery_journal.record('fictional-contact', 1, 'retry')
    with pytest.raises(RuntimeError, match='missing'):
        delivery_journal.record('fictional-contact', 1, 'accepted')


def test_relative_state_scope_rejects_traversal():
    for path in ['/etc/example', '../outside', 'nested/../../outside']:
        with pytest.raises(ValueError):
            protected_state.state_path(path)
