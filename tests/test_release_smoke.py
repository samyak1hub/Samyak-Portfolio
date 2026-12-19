"""Ensure the release probe rejects stale and incorrect responses."""
from pathlib import Path
import json
import unittest
from unittest.mock import patch

from scripts.smoke_release import CheckFailed, ReleaseSmoke, PUBLIC


class ReleaseSmokeTests(unittest.TestCase):
    def setUp(self):
        self.smoke = ReleaseSmoke("http://127.0.0.1:8000", "a" * 40)

    def test_stale_health_cannot_pass(self):
        health = {"status": "ok", "commit": "b" * 40}
        with patch.object(self.smoke, "request", return_value=(200, {"Cache-Control": "no-store"}, json.dumps(health).encode())):
            with self.assertRaisesRegex(CheckFailed, "different or unknown revision"):
                self.smoke.wait_ready(0)

    def test_unexpected_public_asset_cannot_pass(self):
        with patch.object(self.smoke, "request", return_value=(200, {}, b"not the approved resume")):
            with self.assertRaisesRegex(CheckFailed, "bytes differ"):
                self.smoke.check_asset(PUBLIC / "resume.pdf")

    def test_script_allowlist_must_not_be_relaxed(self):
        headers = {"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
                   "Content-Security-Policy": "script-src 'self' 'unsafe-inline'; style-src 'self'"}
        with self.assertRaisesRegex(CheckFailed, "script policy missing or unsafe"):
            self.smoke.check_headers("/index.html", headers)
        headers["Content-Security-Policy"] = "script-src 'self' 'sha256-example'; style-src 'unsafe-inline'"
        self.smoke.check_headers("/index.html", headers)


if __name__ == "__main__":
    unittest.main()
