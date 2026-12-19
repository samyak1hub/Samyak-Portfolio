"""Ensure the public corpus stays synchronized and API/browser retrieval agree."""
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unittest
from urllib.parse import unquote, urlsplit

from portfolio_assistant import answer_question, DOCUMENTS, FALLBACK

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
PHONE = re.compile(r"(?:\+91[\s.-]*[6-9](?:[\s.-]*\d){9}|\b[6-9]\d{9}\b)")

class IDs(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = set()
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if "id" in attributes:
            self.ids.add(attributes["id"])

class AssistantConsistencyTests(unittest.TestCase):
    def test_generated_browser_facts_are_current(self):
        subprocess.check_call([sys.executable, str(ROOT / "scripts/sync_assistant_facts.py"), "--check"],
                              cwd=ROOT, timeout=5)
        browser = (PUBLIC / "data.js").read_text()
        block = browser.split("  // BEGIN GENERATED PORTFOLIO FACTS\n  const documents = ", 1)[1]
        block = block.split(";\n  // END GENERATED PORTFOLIO FACTS", 1)[0]
        self.assertEqual(json.loads(block), DOCUMENTS)

    def test_corpus_ids_schema_and_public_source_links(self):
        ids = set()
        for doc in DOCUMENTS:
            with self.subTest(doc=doc["id"]):
                self.assertEqual(set(doc), {"id", "title", "url", "names", "terms", "answer", "kind"})
                self.assertNotIn(doc["id"], ids)
                ids.add(doc["id"])
                self.assertIn(doc["kind"], {"featured", "archive", "profile", "resource"})
                self.assertTrue(doc["names"] and all(isinstance(x, str) and x for x in doc["names"]))
                self.assertTrue(doc["terms"] and doc["answer"])
                link = urlsplit(doc["url"])
                self.assertFalse(link.scheme or link.netloc)
                self.assertTrue(doc["url"].startswith("/") and not doc["url"].startswith("//"))
                target = PUBLIC / (unquote(link.path).lstrip("/") or "index.html")
                self.assertTrue(target.is_file(), target)
                if link.fragment:
                    self.assertIn(link.fragment, IDs(target).ids)

    def test_public_corpus_privacy(self):
        text = json.dumps(DOCUMENTS, ensure_ascii=False)
        self.assertNotRegex(text, PHONE)
        self.assertNotIn("tel:", text)
        self.assertNotIn("drive.google.com", text)
        self.assertNotIn("InAmigos_Signed_Offer_Letter", text)
        self.assertNotIn("github.com/samyak1hub/StockPredictAI", text)

    def test_all_archive_projects_resolve_in_backend(self):
        expected = ["Counter App", "BMI Calculator", "CodeGuardAI", "Random Weather Forecast", "Samyak Portfolio"]
        for title in expected:
            with self.subTest(title=title):
                answer = answer_question("What is " + title + "?")
                self.assertEqual(answer["sources"][0]["title"], title)
                self.assertEqual(answer["sources"][0]["url"], "/#project-archive")

    def test_recruiter_credentials_and_leadership_are_supported(self):
        certs = answer_question("What certifications does Samyak have?")
        self.assertEqual(certs["sources"][0]["url"], "/#credentials")
        self.assertIn("Google Prompting Essentials", certs["answer"])
        self.assertIn("ROCm Certified Associate", certs["answer"])
        leadership = answer_question("What leadership achievements does Samyak list?")
        self.assertEqual(leadership["sources"][0]["url"], "/#about")
        self.assertIn("Vice School Leader", leadership["answer"])

    def test_unsupported_questions_do_not_invent_comparisons(self):
        for question in ("Compare the GDP of France and Antarctica", "What is the weather in Nagpur today?",
                         "What is Samyak's mobile phone number?", "What was Samyak's salary?", "   ", "a"*501):
            with self.subTest(question=question):
                answer = answer_question(question)
                self.assertEqual(answer["sources"], [])
                self.assertEqual(answer["answer"], FALLBACK)

    def test_project_claims_keep_limitations(self):
        self.assertIn("real-world traffic validation is pending", answer_question("UrbanTwin AI")["answer"])
        self.assertIn("do not guarantee returns", answer_question("StockPredictAI")["answer"])
        self.assertIn("Authentication is needed", answer_question("HaqBol")["answer"])
        self.assertIn("not deployed systems", answer_question("InAmigos internship")["answer"])

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_browser_and_server_parity_across_full_corpus(self):
        questions = [
            "UrbanTwin AI", "StockPredictAI", "HaqBol", "Random Weather Forecast", "BMI Calculator",
            "Counter App", "CodeGuardAI", "Samyak Portfolio", "What are the technical skills?",
            "Tell me about GBMM", "When is graduation?", "What was your InAmigos internship?", "Bootcoding",
            "What are your certifications?", "Google AI Essentials", "Leadership achievements", "résumé",
            "CV download", "Contact", "portfolio projects", "Compare the projects",
            "Compare UrbanTwin and CodeGuardAI", "Compare UrbanTwin and HaqBol", "Compare internships",
            "Compare the GDP of France and Antarctica", "What is the weather in Nagpur today?",
            "What is Samyak's mobile phone number?", "What salary did Samyak receive?",
            "skills and education", "HaqBol and BMI Calculator", "In-Amigos", "counter-app",
            "SUMO traffic congestion", "NLP Python SQL", "education and internships and certifications",
            "unknown query xyz", "  ", "🚀"*251, "résumé and leadership", "Compare CodeGuardAI versus Counter App",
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
        for question, local in zip(questions, browser):
            with self.subTest(question=question):
                self.assertEqual(local, answer_question(question))
