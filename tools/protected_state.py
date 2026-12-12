"""Private, persistent operational state; file-locked JSON transactions.

.state is excluded from git and must be included in encrypted backups.
It is persistent local storage, not an off-device recovery copy.
"""
import fcntl
import json
import os
import tempfile
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE_DIR = ROOT / ".state"


def state_path(legacy_relative):
    relative = Path(legacy_relative)
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("state path must be relative")
    return STATE_DIR / "operational" / relative


@contextmanager
def locked(path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    if path.is_symlink():
        raise ValueError("state destination must not be a symlink")
    lock = path.with_name(path.name + ".lock")
    fd = os.open(lock, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "a") as handle:
        fcntl.flock(handle, fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(handle, fcntl.LOCK_UN)


def atomic_write(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, tmp = tempfile.mkstemp(prefix=".write-", dir=path.parent)
    try:
        with os.fdopen(fd, "w") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp, path)
        directory = os.open(path.parent, os.O_RDONLY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def read_json(path, default):
    path = Path(path)
    return json.loads(path.read_text()) if path.exists() else default


def write_json(path, value):
    with locked(path):
        atomic_write(path, json.dumps(value, indent=2) + "\n")


def update_json(path, mutate, default):
    with locked(path):
        value = read_json(path, default)
        result = mutate(value)
        atomic_write(path, json.dumps(value, indent=2) + "\n")
        return result
