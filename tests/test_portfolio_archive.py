"""Regression checks for the curated public project archive."""

from html.parser import HTMLParser
from pathlib import Path
import json
import re
import shutil
import subprocess
import unittest
from urllib.parse import urlsplit


# Support running this file beside dist or, in the repository, under tests.
HERE = Path(__file__).resolve().parent
ROOT = HERE / "dist" if (HERE / "dist").is_dir() else HERE.parent / "public"


class HomePage(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = set()
        self.scripts = []
        self.links = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if "id" in attributes:
            self.ids.add(attributes["id"])
        if tag == "script" and "src" in attributes:
            self.scripts.append(attributes["src"])
        if tag == "a" and "href" in attributes:
            self.links.append(attributes["href"])


class PortfolioArchiveTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inventory = (ROOT / "projects-data.js").read_text(encoding="utf-8")
        cls.index = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.home = HomePage(cls.index)
        # The inventory is a simple JS literal with flat objects: quoted
        # strings, booleans, and arrays (no nested object literals).
        cls.entries = re.findall(r"\{([^{}]+)\}", cls.inventory)

    @staticmethod
    def string_field(entry, name):
        match = re.search(r"\b" + re.escape(name) + r'\s*:\s*"([^"]+)"', entry)
        return match.group(1) if match else None

    def test_inventory_has_eight_unique_entries_and_featured_projects(self):
        self.assertEqual(len(self.entries), 8)
        names = [self.string_field(entry, "name") for entry in self.entries]
        self.assertNotIn(None, names)
        self.assertEqual(len(set(names)), len(names))
        featured = {
            self.string_field(entry, "name")
            for entry in self.entries
            if re.search(r"\bfeatured\s*:\s*true\b", entry)
        }
        self.assertEqual(featured, {"UrbanTwinAI", "StockPredictAI", "HaqBol"})

    def test_public_inventory_matches_reviewed_projects(self):
        # This allowlist prevents accidental exposure from unrelated repositories.
        names = {self.string_field(entry, "name") for entry in self.entries}
        self.assertEqual(names, {
            "UrbanTwinAI", "StockPredictAI", "HaqBol", "CodeGuardAI",
            "Samyak Portfolio", "Random Weather", "Counter App", "BMI Calculator",
        })

    def test_archive_entry_metadata_and_local_references(self):
        for entry in self.entries:
            name = self.string_field(entry, "name")
            with self.subTest(project=name):
                for key in ("name", "description", "repository", "category",
                            "relationship", "status"):
                    self.assertTrue(self.string_field(entry, key), key)
                self.assertRegex(entry, r"\btags\s*:\s*\[[^\]]+\]")
                repository = urlsplit(self.string_field(entry, "repository"))
                self.assertEqual(repository.scheme, "https")
                self.assertEqual(repository.hostname, "github.com")
                for key in ("caseStudy", "screenshot"):
                    link = self.string_field(entry, key)
                    if link:
                        self.assertTrue(link.startswith("/"), link)
                        self.assertTrue((ROOT / link.lstrip("/")).is_file(), link)

    def test_archive_is_indexable_without_javascript(self):
        entries = re.findall(r'<article class="archive-item">(.*?)</article>', self.index, re.S)
        expected = {self.string_field(entry, "name") for entry in self.entries
                    if not re.search(r"\bfeatured\s*:\s*true\b", entry)}
        actual = {re.search(r"<h3>(.*?)</h3>", entry).group(1) for entry in entries}
        self.assertEqual(actual, expected)
        self.assertEqual(len(entries), len(expected))

    def test_metadata_and_private_source_link(self):
        for file in ROOT.glob("*.html"):
            if file.name == "admin.html":
                continue
            markup = file.read_text(encoding="utf-8")
            self.assertIn('rel="canonical"', markup, file.name)
            self.assertIn('property="og:image"', markup, file.name)
        self.assertIn('"@type":"ProfilePage"', self.index)
        stock = (ROOT / "stockpredict.html").read_text(encoding="utf-8")
        self.assertIn("Source repository private", stock)
        self.assertNotIn('>View source code</a>', stock)

    def test_homepage_archive_wiring(self):
        self.assertIn("project-archive", self.home.ids)
        self.assertIn("archive-grid", self.home.ids)
        self.assertIn("#project-archive", self.home.links)
        self.assertIn("/projects-data.js", self.home.scripts)
        self.assertIn("/data.js", self.home.scripts)
        self.assertIn("window.projectInventory", self.index)
        self.assertIn("window.answerPortfolio", self.index)
        self.assertIn("entries.push", self.index)

    def test_urbantwin_schematic_is_labeled_and_wired(self):
        case = (ROOT / "urbantwin.html").read_text(encoding="utf-8")
        page = HomePage(case)
        self.assertIn("urban-scene", page.ids)
        self.assertIn("urban-canvas", page.ids)
        self.assertIn("/urban-visual.js", page.scripts)
        self.assertIn("not a measured Nagpur map", case)
        self.assertIn("not actual geographic data", case)
        for layer in ("spatial", "mobility", "forecasting"):
            self.assertIn(f'data-urban-layer="{layer}"', case)
        self.assertTrue((ROOT / "urban-visual.js").is_file())

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_urban_visual_javascript_syntax(self):
        subprocess.check_call(["node", "--check", str(ROOT / "urban-visual.js")], timeout=5)

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_local_assistant_archive_retrieval(self):
        script = r"""
        global.window = {};
        require(process.argv[1]);
        const results = [
            window.answerPortfolio("What is Counter App?"),
            window.answerPortfolio("Compare UrbanTwin and HaqBol"),
            window.answerPortfolio("What is the annual GDP of Antarctica?"),
            window.answerPortfolio("What is the weather in Nagpur today?")
        ];
        process.stdout.write(JSON.stringify(results));
        """
        output = subprocess.check_output(
            ["node", "-e", script, str(ROOT / "data.js")],
            text=True,
            timeout=5,
        )
        counter, comparison, unknown, weather = json.loads(output)
        self.assertEqual(counter["sources"][0]["url"], "/#project-archive")
        self.assertIn("Counter App", counter["answer"])
        self.assertEqual(
            {source["url"] for source in comparison["sources"]},
            {"/urbantwin.html", "/haqbol.html"},
        )
        self.assertEqual(unknown["sources"], [])
        self.assertEqual(weather["sources"], [])


if __name__ == "__main__":
    unittest.main()
