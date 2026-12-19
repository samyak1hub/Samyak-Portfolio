"""Regression checks for recruiter discoverability and keyboard semantics."""
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import unittest
from xml.etree import ElementTree

from portfolio_assistant import answer_question

PUBLIC = Path(__file__).resolve().parents[1] / "public"
ORIGIN = "https://samyak-portfolio.onrender.com"
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def find(self, tag, **attrs):
        return [a for t, a in self.tags if t == tag and all(a.get(k) == v for k, v in attrs.items())]

class AccessibilityNavigationTests(unittest.TestCase):
    def test_every_public_page_has_focusable_skip_target(self):
        for path in PUBLIC.glob("*.html"):
            if path.name == "admin.html":
                continue
            with self.subTest(page=path.name):
                page = Page(path)
                self.assertEqual(len(page.find("h1")), 1)
                self.assertEqual(len(page.find("main")), 1)
                self.assertEqual(len(page.find("main", id="main", tabindex="-1")), 1)
                self.assertEqual(len(page.find("a", href="#main", **{"class": "skip"})), 1)
                self.assertLess(page.tags.index(("a", page.find("a", href="#main", **{"class": "skip"})[0])),
                                next(i for i, (tag, _) in enumerate(page.tags) if tag == "nav"))

    def test_homepage_dialogs_and_theme_are_named(self):
        page = Page(PUBLIC / "index.html")
        for dialog in page.find("dialog"):
            self.assertTrue(dialog.get("aria-label") or dialog.get("aria-labelledby"))
        theme = page.find("button", id="theme")[0]
        self.assertEqual(theme["aria-pressed"], "true")
        self.assertEqual(theme["aria-label"], "Dark theme")
        search = page.find("button", id="search-open")[0]
        self.assertEqual(search["aria-haspopup"], "dialog")
        self.assertTrue(page.find("dialog", id=search["aria-controls"]))
        homepage = (PUBLIC / "index.html").read_text()
        self.assertIn("setAttribute('aria-pressed',String(dark))", homepage)

    def test_visible_recruiter_entry_and_deep_links(self):
        homepage = (PUBLIC / "index.html").read_text()
        hero = re.search(r'<header class="intro">(.*?)</header>', homepage, re.S).group(1)
        self.assertIn('href="/recruiter.html">Recruiter view</a>', hero)
        recruiter = Page(PUBLIC / "recruiter.html")
        for question, section in [("What are the technical skills?", "skills"),
                                  ("What was the InAmigos internship?", "experience"),
                                  ("What is the education history?", "education")]:
            with self.subTest(section=section):
                self.assertTrue(recruiter.find("h2", id=section))
                result = answer_question(question)
                self.assertEqual(result["sources"][0]["url"], "/recruiter.html#" + section)

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_client_recruiter_source_links(self):
        script = """
          global.window={}; require(process.argv[1]);
          console.log(JSON.stringify(['technical skills','InAmigos internship','education'].map(
            q => window.answerPortfolio(q).sources[0].url)));
        """
        result = json.loads(subprocess.check_output(["node", "-e", script, str(PUBLIC / "data.js")],
                                                    text=True, timeout=5))
        self.assertEqual(result, ["/recruiter.html#skills", "/recruiter.html#experience", "/recruiter.html#education"])

    def test_sitemap_and_canonical_match_public_pages(self):
        namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        urls = {el.text for el in ElementTree.parse(PUBLIC / "sitemap.xml").findall("s:url/s:loc", namespace)}
        canonical = set()
        for path in PUBLIC.glob("*.html"):
            if path.name == "admin.html":
                continue
            page = Page(path)
            expected = ORIGIN + ("/" if path.name == "index.html" else "/" + path.name)
            self.assertEqual(page.find("link", rel="canonical")[0]["href"], expected)
            canonical.add(expected)
        self.assertEqual(urls, canonical)
        self.assertIn("Sitemap: " + ORIGIN + "/sitemap.xml", (PUBLIC / "robots.txt").read_text())

    def test_recruiter_metadata_matches_social_preview(self):
        for name in ("index.html", "recruiter.html", "assistant.html"):
            page = Page(PUBLIC / name)
            description = page.find("meta", name="description")[0]["content"]
            self.assertEqual(description, page.find("meta", property="og:description")[0]["content"])
            self.assertIn("internship", description.lower())
            self.assertLessEqual(len(description), 160)

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_theme_button_tracks_theme_with_or_without_storage(self):
        homepage = (PUBLIC / "index.html").read_text()
        bind = homepage.split("document.querySelector('#theme').onclick=", 1)[1].split("async function submit", 1)[0]
        init_start = homepage.index("try{if(localStorage.getItem('theme')==='light')")
        init = homepage[init_start:homepage.index("document.querySelectorAll('[data-filter]')", init_start)]
        script = r"""
          const vm = require('vm'), assert = require('assert');
          const [bind, init] = JSON.parse(process.argv[1]);
          for (const blocked of [false, true]) {
            let dark = true, saved = 'light', pressed;
            const button = {setAttribute: (name, value) => { if (name === 'aria-pressed') pressed = value; }};
            const sandbox = {
              document: {querySelector: () => button, body: {classList: {
                toggle: () => { dark = !dark; }, remove: () => { dark = false; }, contains: () => dark
              }}},
              localStorage: {getItem: () => { if (blocked) throw Error(); return saved; },
                setItem: (_, value) => { if (blocked) throw Error(); saved = value; }}
            };
            vm.createContext(sandbox);
            vm.runInContext("document.querySelector('#theme').onclick=" + bind + init, sandbox);
            assert.equal(pressed, blocked ? 'true' : 'false');
            button.onclick();
            assert.equal(pressed, blocked ? 'false' : 'true');
            if (!blocked) assert.equal(saved, 'dark');
          }
        """
        subprocess.check_call(["node", "-e", script, json.dumps([bind, init])], timeout=5)

    @unittest.skipUnless(shutil.which("node"), "Node.js unavailable")
    def test_inline_javascript_syntax(self):
        for path in PUBLIC.glob("*.html"):
            if path.name == "admin.html":
                continue
            for attrs, script in re.findall(r"<script([^>]*)>(.*?)</script>", path.read_text(), re.S):
                if 'src=' in attrs or 'application/ld+json' in attrs:
                    continue
                with self.subTest(page=path.name):
                    result = subprocess.run(["node", "--check", "-"], input=script, text=True,
                                            capture_output=True, timeout=5)
                    self.assertEqual(result.returncode, 0, result.stderr)
