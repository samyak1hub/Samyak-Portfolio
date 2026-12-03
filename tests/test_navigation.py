from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import unittest
ROOT = Path(__file__).resolve().parents[1] / "public"
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids=set()
        self.links=[]
        self.feed(path.read_text(encoding="utf-8"))
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get("id"): self.ids.add(a["id"])
        for key in ("href","src"):
            if a.get(key): self.links.append(a[key])
class NavigationTests(unittest.TestCase):
    def test_local_links(self):
        pages={p.name:Page(p) for p in ROOT.glob("*.html")}
        for name,page in pages.items():
            for link in page.links:
                u=urlsplit(link)
                if u.scheme or u.netloc: continue
                target=unquote(u.path).lstrip("/") or ("index.html" if u.path=="/" else name)
                with self.subTest(page=name,link=link):
                    self.assertTrue((ROOT/target).is_file(),link)
                    if u.fragment and target in pages:
                        self.assertIn(u.fragment,pages[target].ids)
