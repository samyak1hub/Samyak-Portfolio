"""One-off automated accessibility and public link audit for the portfolio."""
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.urls = set()
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == 'a' and d.get('href', '').startswith('https://'):
            self.urls.add(d['href'].split('#')[0])
parser = Links()
for name in ['docs/index.html', 'docs/credits.html']:
    parser.feed((root / name).read_text())

def check(url):
    try:
        with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0 PortfolioLinkAudit/1.0'}, method='GET'), timeout=20) as response:
            return url, response.status, response.url
    except HTTPError as e:
        return url, e.code, e.url
    except (URLError, TimeoutError, OSError) as e:
        return url, 'unavailable', str(e.reason if hasattr(e, 'reason') else e)
print('PUBLIC_LINK_RESULTS', flush=True)
with ThreadPoolExecutor(max_workers=4) as pool:
    for result in pool.map(check, sorted(parser.urls)):
        print(*result, sep=' | ', flush=True)
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root / 'docs')))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, width, height in [('desktop', 1440, 900), ('mobile', 390, 844)]:
            page = browser.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce')
            page.goto(f'http://127.0.0.1:{server.server_port}/', wait_until='load', timeout=60000)
            page.add_script_tag(path=str(root / 'node_modules/axe-core/axe.min.js'))
            results = page.evaluate("""async () => {
              const r = await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']}});
              return r.violations.map(v => ({id:v.id, impact:v.impact, description:v.help, nodes:v.nodes.map(n => ({html:n.html, target:n.target, summary:n.failureSummary})).slice(0,15)}));
            }""")
            import json
            print('AXE_' + name.upper(), json.dumps(results), flush=True)
            page.close()
        browser.close()
finally:
    server.shutdown()
