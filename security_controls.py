"""Public application boundaries; no external dependencies or secret storage."""
import base64
import hashlib
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from threading import Lock
from time import monotonic


class BoundedRateLimiter:
    """Limit active client/action buckets; reject new buckets under saturation."""

    def __init__(self, max_buckets=4096, window=60, cleanup_interval=5, clock=monotonic):
        self.max_buckets = max_buckets
        self.window = window
        self.cleanup_interval = cleanup_interval
        self.clock = clock
        self.buckets = {}
        self.last_cleanup = 0
        self.lock = Lock()

    def allow(self, key, maximum):
        now = self.clock()
        with self.lock:
            if now - self.last_cleanup >= self.cleanup_interval:
                expired = [k for k, q in self.buckets.items() if not q or now-q[-1] >= self.window]
                for k in expired:
                    del self.buckets[k]
                self.last_cleanup = now
            q = self.buckets.get(key)
            if q is None:
                if len(self.buckets) >= self.max_buckets:
                    return False
                q = self.buckets[key] = deque()
            while q and now - q[0] >= self.window:
                q.popleft()
            if len(q) >= maximum:
                return False
            q.append(now)
            return True


class InlineScripts(HTMLParser):
    """Extract inline script text exactly as authored, not HTML-decoded."""

    def __init__(self, markup):
        super().__init__(convert_charrefs=False)
        self.scripts = []
        self.inline = False
        self.parts = []
        self.feed(markup)

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self.inline = not any(name == 'src' for name, _ in attrs)
            self.parts = []

    def handle_data(self, data):
        if self.inline:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.inline:
            self.scripts.append(''.join(self.parts))
            self.inline = False


def script_hashes(path):
    return tuple("'sha256-" + base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode('ascii') + "'"
                 for s in InlineScripts(path.read_text(encoding='utf-8')).scripts)


def load_page_script_hashes(root: Path):
    hashes = {'/' + page.name: script_hashes(page) for page in (root / 'public').glob('*.html')}
    for page in (root / 'docs').glob('*.html'):
        hashes['/' + page.name] = script_hashes(page)
    hashes['/'] = hashes['/index.html']
    hashes['/admin'] = hashes['/admin.html'] = script_hashes(root / 'private' / 'admin.html')
    return hashes


def security_headers(response, *, admin=False, script_hashes=(), same_origin_frame=False):
    response.headers['Strict-Transport-Security'] = 'max-age=31536000'
    response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'
    if admin:
        response.headers['Cache-Control'] = 'no-store'
        response.headers['X-Robots-Tag'] = 'noindex'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'SAMEORIGIN' if same_origin_frame else 'DENY'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
    allowed = ' '.join(("'self'", *script_hashes))
    ancestors = "'self'" if same_origin_frame else "'none'"
    response.headers['Content-Security-Policy'] = (
        f"default-src 'self'; script-src {allowed}; script-src-attr 'none'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; "
        f"object-src 'none'; base-uri 'self'; frame-ancestors {ancestors}; form-action 'self'"
    )
    return response
