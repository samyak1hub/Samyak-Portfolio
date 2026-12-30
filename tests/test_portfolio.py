import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app as portfolio
from admin_auth import make_hash

class PortfolioTests(unittest.TestCase):
    def setUp(self):
        self.contact_env = patch.dict(os.environ, {'ENABLE_CONTACT_STORAGE':'1'})
        self.contact_env.start()
        self.addCleanup(self.contact_env.stop)
        self.tempdir = tempfile.TemporaryDirectory()
        self.old_db = portfolio.DB
        portfolio.DB = str(Path(self.tempdir.name) / "messages.db")
        self.client = TestClient(portfolio.app)

    def tearDown(self):
        self.client.close()
        portfolio.DB = self.old_db
        self.tempdir.cleanup()

    def test_homepage_and_assets(self):
        self.assertEqual(self.client.get("/").status_code, 200)
        for asset in ("portrait.webp", "urbantwin.webp", "stockpredict.webp", "haqbol.webp", "resume.pdf"):
            self.assertEqual(self.client.get("/" + asset).status_code, 200, asset)

    def test_feature_pages(self):
        for page in ("urbantwin.html", "stockpredict.html", "haqbol.html", "recruiter.html", "playground.html", "engineering.css", "blog.html", "activity.html", "terminal.html", "favicon.svg", "robots.txt", "sitemap.xml", "assistant.html"):
            self.assertEqual(self.client.get("/" + page).status_code, 200, page)

    def test_health(self):
        self.assertEqual(self.client.get("/api/health").json()["status"], "ok")

    def test_contact_disabled_by_default(self):
        with patch.dict(os.environ, {'ENABLE_CONTACT_STORAGE':'0'}):
            self.assertEqual(self.client.post('/api/contact', json={'name':'Test','email':'test@example.com','message':'A valid test message'}).status_code,503)

    def test_contact_validation(self):
        self.assertEqual(self.client.post("/api/contact", json={"name":"Test","email":"bad","message":"Valid long message"}).status_code, 422)

    def test_contact_saves(self):
        response = self.client.post("/api/contact", json={"name":"Test User","email":"test@example.com","message":"Interested in discussing a software project."})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["saved"])

    def test_admin_requires_secret(self):
        with patch.dict(os.environ, {"ADMIN_PASSWORD_HASH":""}):
            self.assertEqual(self.client.get("/api/admin/messages", auth=("admin","wrong")).status_code,401)

    def test_admin_analytics(self):
        with patch.dict(os.environ, {"ADMIN_PASSWORD_HASH":make_hash("test-secret")}):
            for path in ("/admin", "/admin.html", "/api/admin/analytics"):
                self.assertEqual(self.client.get(path).status_code, 401)
            auth = ("admin", "test-secret")
            self.assertEqual(self.client.get("/admin", auth=auth).status_code, 200)
            self.client.get("/urbantwin.html")
            self.client.get("/urbantwin.html", headers={"DNT":"1"})
            result = self.client.get("/api/admin/analytics", auth=auth)
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json()["total"], 1)
            self.assertEqual(result.headers["cache-control"], "no-store")

    def test_assistant(self):
        response = self.client.post("/api/ask", json={"question":"How does UrbanTwin forecast traffic?"})
        self.assertEqual(response.status_code,200)
        self.assertIn("simulation", response.json()["answer"] .lower())
        self.assertEqual(response.json()["sources"][0]["url"], "/urbantwin.html")

    def test_assistant_comparison_and_unknown(self):
        result = self.client.post("/api/ask", json={"question":"Compare UrbanTwin and HaqBol"}).json()
        self.assertEqual(len(result["sources"]), 2)
        result = self.client.post("/api/ask", json={"question":"What is the weather tomorrow?"}).json()
        self.assertEqual(result["sources"], [])

if __name__ == "__main__":
    unittest.main()
