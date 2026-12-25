"""Read-only release smoke checks against an actual HTTP service (stdlib only)."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import sys
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from portfolio_assistant import answer_question

PUBLIC = ROOT / "public"
DOCS = ROOT / "docs"
ASSET_SUFFIXES = {".html", ".css", ".js", ".json", ".webp", ".pdf", ".svg", ".xml", ".txt"}
PUBLIC_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
}


class CheckFailed(RuntimeError):
    pass


def require(condition, message):
    if not condition:
        raise CheckFailed(message)


class ReleaseSmoke:
    def __init__(self, base_url, commit, timeout=15):
        self.base_url = base_url.rstrip("/")
        self.commit = commit
        self.timeout = timeout

    def request(self, path, *, headers=None, body=None):
        url = self.base_url + path
        request = Request(url, data=body, headers={
            "DNT": "1", "Sec-GPC": "1", "Cache-Control": "no-cache",
            **(headers or {}),
        })
        try:
            response = urlopen(request, timeout=self.timeout)
        except HTTPError as exc:
            response = exc
        with response:
            require(response.geturl() == url, f"{path}: unexpected redirect")
            return response.status, response.headers, response.read()

    def wait_ready(self, seconds):
        deadline = time.monotonic() + seconds
        last_status = "not ready"
        while True:
            try:
                status, headers, body = self.request("/api/health")
                health = json.loads(body)
                if status == 200 and isinstance(health, dict) and health.get("status") == "ok":
                    if health.get("commit") == self.commit:
                        require("no-store" in headers.get("Cache-Control", ""), "health must not be cached")
                        print(f"PASS exact revision {self.commit}", flush=True)
                        return
                    last_status = "service is serving a different or unknown revision"
                else:
                    last_status = f"health returned HTTP {status}"
            except (OSError, ValueError, CheckFailed) as exc:
                last_status = str(exc) if isinstance(exc, CheckFailed) else type(exc).__name__
            if time.monotonic() >= deadline:
                raise CheckFailed(f"health did not reach expected revision: {last_status}")
            time.sleep(min(5, max(0, deadline - time.monotonic())))

    def check_headers(self, path, headers):
        for key, value in PUBLIC_HEADERS.items():
            require(headers.get(key) == value, f"{path}: missing {key}")
        csp = headers.get("Content-Security-Policy", "")
        script = next((part.strip() for part in csp.split(";") if part.strip().startswith("script-src ")), "")
        require(bool(script) and "'unsafe-inline'" not in script and "'unsafe-eval'" not in script,
                f"{path}: script policy missing or unsafe")

    def check_asset(self, file):
        path = "/" + file.name
        expected = DOCS / file.name if (DOCS / file.name).is_file() else file
        status, headers, body = self.request(path)
        require(status == 200, f"{path}: HTTP {status}")
        require(body == expected.read_bytes(), f"{path}: bytes differ from release checkout")
        self.check_headers(path, headers)
        cache = headers.get("Cache-Control", "")
        if file.name == "resume.pdf":
            require("no-store" in cache and "application/pdf" in headers.get("Content-Type", ""), f"{path}: PDF privacy or type")
        elif re.fullmatch(r"(portrait|urbantwin|stockpredict|haqbol)-(320|480|640|1200)\.[0-9a-f]{12}\.webp", file.name):
            require("max-age=86400" in cache and "image/webp" in headers.get("Content-Type", ""), f"{path}: preview cache or type (Cache-Control={cache!r}, Content-Type={headers.get('Content-Type')!r})")
        else:
            require("no-cache" in cache, f"{path}: must revalidate")
        print(f"PASS {path}", flush=True)

    def run(self, wait_seconds):
        self.wait_ready(wait_seconds)
        files = sorted(p for p in PUBLIC.iterdir() if p.is_file() and p.suffix in ASSET_SUFFIXES)
        with ThreadPoolExecutor(max_workers=4) as pool:
            list(pool.map(self.check_asset, files))

        status, headers, body = self.request("/")
        require(status == 200 and body == (DOCS / "index.html").read_bytes(), "homepage mismatch")
        self.check_headers("/", headers)
        etag = headers.get("ETag")
        require(bool(etag), "homepage missing ETag")
        code, revalidated, content = self.request("/", headers={"If-None-Match": etag})
        require(code == 304 and not content, "homepage revalidation failed")
        require(revalidated.get("Content-Security-Policy") == headers.get("Content-Security-Policy"),
                "revalidated homepage script policy changed")
        print("PASS homepage and conditional response", flush=True)

        for path in ("/admin", "/admin.html", "/api/admin/messages", "/api/admin/analytics"):
            code, hdr, _ = self.request(path)
            require(code == 401 and "no-store" in hdr.get("Cache-Control", ""), f"{path}: authentication/cache boundary")
            self.check_headers(path, hdr)
        print("PASS administration authentication boundaries", flush=True)

        for q in ("What was the InAmigos internship?", "What is HaqBol?", "Compare UrbanTwin and HaqBol"):
            code, _, body = self.request("/api/ask", headers={"Content-Type": "application/json"},
                                         body=json.dumps({"question": q}).encode())
            require(code == 200 and json.loads(body) == answer_question(q), "assistant response mismatch")
        print("PASS recruiter assistant parity", flush=True)

        # Recheck revision after all requests, in case a new deploy started mid-check.
        self.wait_ready(0)
        print(f"Release smoke passed: {len(files)} public assets + health, homepage, privacy and assistant checks.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--commit", required=True, help="expected full 40-character Git SHA")
    parser.add_argument("--wait-seconds", type=int, default=60)
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.commit) or not 0 <= args.wait_seconds <= 600:
        parser.error("use a 40-character lowercase commit SHA and wait-seconds from 0 to 600")
    try:
        ReleaseSmoke(args.base_url, args.commit).run(args.wait_seconds)
    except (CheckFailed, OSError, ValueError) as exc:
        print(f"FAIL release smoke: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
