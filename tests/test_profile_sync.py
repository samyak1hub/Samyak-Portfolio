"""Keep public career facts, résumé, and recruiter answers synchronized."""

import json
from pathlib import Path
import re
import shutil
import subprocess
import unittest

from fastapi.testclient import TestClient
from pypdf import PdfReader
from app import app

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PHONE = re.compile(r"(?:\+91[\s.-]*[6-9](?:[\s.-]*\d){9}|\b[6-9]\d{9}\b)")
SCHOOLS = ("GBMM Junior College", "Bansilal Katariya High School")
EXPERIENCE = ("InAmigos Foundation", "Bootcoding")
DATE = "6–19 Dec 2026"

class ProfileSyncTests(unittest.TestCase):
    def test_home_and_recruiter_public_facts(self):
        for fname in ("index.html", "recruiter.html"):
            markup = (PUBLIC / fname).read_text()
            with self.subTest(page=fname):
                for value in (*EXPERIENCE, *SCHOOLS, DATE, "2021–2023", "2020", "2023–2027 (expected)"):
                    self.assertIn(value, markup)
                self.assertIn("not deployed systems", markup)
                self.assertIn("AI-awareness poster", markup)
                self.assertIn('href="/resume.pdf" download', markup)

    def test_certification_revision(self):
        markup = (PUBLIC / "index.html").read_text()
        for value in ("Google AI Essentials", "Google Prompting Essentials", "ROCm Certified Associate",
                      "OCI AI Foundations Associate", "Python Foundation", "Introduction to Data Science"):
            self.assertIn(value, markup)
        for value in ("Getting Started with Generative AI</h3>", "Power BI for Beginners</h3>"):
            self.assertNotIn(value, markup)

    def test_resume_public_copy(self):
        reader = PdfReader(PUBLIC / "resume.pdf")
        self.assertEqual(len(reader.pages), 1)
        page = reader.pages[0]
        text = page.extract_text()
        normalized = " ".join(text.split())
        for value in (*EXPERIENCE, *SCHOOLS, DATE, "Google AI Essentials", "Google Prompting Essentials", "AI fact-checking awareness poster"):
            self.assertIn(value, normalized)
        self.assertNotIn("Getting Started with Generative AI", normalized)
        self.assertNotIn("Power BI for Beginners", normalized)
        self.assertNotRegex(text, PHONE)
        links = []
        for indirect in page.get("/Annots", []):
            obj = indirect.get_object()
            action = obj.get("/A")
            if action and action.get("/URI"):
                links.append(str(action["/URI"]))
        self.assertFalse(any(uri.startswith("tel:") for uri in links))
        self.assertFalse(any("drive.google.com" in uri for uri in links))
        self.assertIn("https://samyak-portfolio.onrender.com/stockpredict.html", links)
        with TestClient(app) as client:
            response = client.get("/resume.pdf")
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["content-type"], "application/pdf")
            self.assertEqual(response.content, (PUBLIC / "resume.pdf").read_bytes())

    def test_public_contact_privacy(self):
        for path in PUBLIC.iterdir():
            if path.suffix not in {".html", ".js", ".json", ".txt"}:
                continue
            text = path.read_text()
            with self.subTest(path=path.name):
                self.assertNotIn("tel:", text)
                self.assertNotRegex(text, PHONE)
                self.assertNotIn("InAmigos_Signed_Offer_Letter", text)
                self.assertNotIn("drive.google.com/drive/folders/", text)

    def test_backend_recruiter_questions(self):
        with TestClient(app) as client:
            for question, terms in [
                ("What was the InAmigos internship?", (*EXPERIENCE, "not deployed systems")),
                ("Compare internships", EXPERIENCE),
                ("What did Samyak do at InAmigos?", ("InAmigos Foundation", "proposed", "not deployed systems")),
                ("Where did Samyak study in high school?", SCHOOLS),
                ("Tell me about GBMM", SCHOOLS),
                ("What are the technical skills?", ("Generative".lower(), "prompt engineering")),
            ]:
                with self.subTest(question=question):
                    response = client.post("/api/ask", json={"question": question})
                    self.assertEqual(response.status_code, 200)
                    payload = response.json()
                    for term in terms:
                        self.assertIn(term.lower(), payload["answer"].lower())
                    self.assertTrue(payload["sources"])
                    self.assertNotRegex(payload["answer"], PHONE)

    def test_assistant_does_not_disclose_phone(self):
        with TestClient(app) as client:
            payload = client.post("/api/ask", json={"question": "What is Samyak's mobile phone number?"}).json()
            self.assertEqual(payload["sources"], [])
            self.assertNotRegex(payload["answer"], PHONE)

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_browser_and_backend_profile_answers_match(self):
        questions = [
            "What was the InAmigos internship?",
            "What was your experience?",
            "Compare internships",
            "What are your internships?",
            "What is the education history?",
            "Where did Samyak study in high school?",
            "Tell me about GBMM",
            "When is graduation?",
            "What are the technical skills?",
            "What is Samyak's mobile phone number?",
        ]
        script = """
          global.window = {};
          require(process.argv[1]);
          console.log(JSON.stringify(JSON.parse(process.argv[2]).map(q => window.answerPortfolio(q))));
        """
        browser = json.loads(subprocess.check_output(
            ["node", "-e", script, str(PUBLIC / "data.js"), json.dumps(questions)],
            text=True, timeout=5,
        ))
        with TestClient(app) as client:
            for question, local in zip(questions, browser):
                with self.subTest(question=question):
                    response = client.post("/api/ask", json={"question": question})
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(local, response.json())
                    self.assertNotRegex(local["answer"], PHONE)
