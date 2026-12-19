"""Health metadata is public-safe and never used as a stale release marker."""
import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from app import app


class ReleaseHealthTests(unittest.TestCase):
    def test_release_id_is_the_expected_public_commit(self):
        sha1 = "a" * 40
        sha2 = "b" * 40
        with TestClient(app) as client:
            for env, expected in [
                ({"RENDER_GIT_COMMIT": sha1, "PORTFOLIO_RELEASE_SHA": sha2}, sha1),
                ({"RENDER_GIT_COMMIT": "", "PORTFOLIO_RELEASE_SHA": sha2}, sha2),
                ({"RENDER_GIT_COMMIT": "invalid", "PORTFOLIO_RELEASE_SHA": sha2}, None),
                ({"RENDER_GIT_COMMIT": "", "PORTFOLIO_RELEASE_SHA": ""}, None),
            ]:
                with self.subTest(expected=expected), patch.dict(os.environ, env):
                    response = client.get("/api/health")
                    self.assertEqual(response.json()["status"], "ok")
                    self.assertEqual(response.json()["commit"], expected)
                    self.assertEqual(response.headers["cache-control"], "no-store")


if __name__ == "__main__":
    unittest.main()
