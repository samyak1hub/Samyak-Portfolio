"""Offline credential creation and bounded admin verification."""
import hashlib
import re
import secrets
from threading import BoundedSemaphore

_slots = BoundedSemaphore(2)


def _derive(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3,
                          maxmem=64 * 1024 * 1024, dklen=32)


def make_hash(password):
    salt = secrets.token_bytes(16)
    return f"scrypt-v1:{salt.hex()}:{_derive(password, salt).hex()}"


def verify_password(password, record):
    match = re.fullmatch(r"scrypt-v1:([a-f0-9]{32}):([a-f0-9]{64})", record)
    if not match or not password or len(password) > 256:
        return False
    if not _slots.acquire(blocking=False):
        return False
    try:
        actual = _derive(password, bytes.fromhex(match[1]))
        return secrets.compare_digest(actual, bytes.fromhex(match[2]))
    finally:
        _slots.release()


if __name__ == "__main__":
    from getpass import getpass
    password = getpass("New admin password: ")
    if not (16 <= len(password) <= 256 and password.isascii() and password.isprintable()):
        raise SystemExit("Use 16–256 printable ASCII characters for HTTP Basic.")
    if password != getpass("Confirm: "):
        raise SystemExit("Passwords differ.")
    print(make_hash(password))
