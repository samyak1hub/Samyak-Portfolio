"""Regression tests for private file boundaries, request controls and script policy."""
import base64
import hashlib
import json
import os
import re
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import app as portfolio
from admin_auth import make_hash
from security_controls import BoundedRateLimiter

ROOT = Path(__file__).resolve().parents[1]


class SecurityTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(portfolio.app, headers={'DNT': '1'})
        self.addCleanup(self.client.close)
        self.rate_patch = patch.object(portfolio, 'limiter', BoundedRateLimiter())
        self.rate_patch.start()
        self.addCleanup(self.rate_patch.stop)

    def test_private_template_is_never_in_public_tree(self):
        self.assertFalse((ROOT/'public'/'admin.html').exists())
        self.assertTrue((ROOT/'private'/'admin.html').is_file())
        self.assertIn('COPY private private', (ROOT/'Dockerfile').read_text())
        with patch.dict(os.environ, {'ADMIN_PASSWORD_HASH': make_hash('example-test-only')}):
            for path in ('/admin', '/admin.html', '/api/admin/messages', '/api/admin/analytics'):
                result = self.client.get(path)
                self.assertEqual(result.status_code, 401, path)
                self.assertEqual(result.headers['cache-control'], 'no-store')
            for path in ('/%2e/admin.html', '/sample/%2e%2e/admin.html', 'http://testserver//admin.html', '/private/admin.html'):
                result = self.client.get(path, follow_redirects=False)
                self.assertNotEqual(result.status_code, 200, path)
                self.assertNotIn(b'Private administration', result.content)
            for path in ('/admin', '/admin.html'):
                result = self.client.get(path, auth=('admin', 'example-test-only'))
                self.assertEqual(result.status_code, 200)
                self.assertIn(b'Private administration', result.content)
                self.assertEqual(result.headers['cache-control'], 'no-store')

    def test_unregistered_paths_do_not_consume_buckets(self):
        for suffix in ('unused', 'other', 'unknown-123'):
            self.client.post('/api/'+suffix, json={'question': 'test'})
        self.assertEqual(portfolio.limiter.buckets, {})
        result = self.client.post('/api/ask', json={'question':'What is HaqBol?'})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(list(portfolio.limiter.buckets), [('testclient','/api/ask')])

    def test_rejections_retain_security_headers(self):
        for headers, status in (
            ({'Origin':'https://example.com'}, 403),
            ({'Origin':'not-http://testserver'}, 403),
            ({'Origin':'http://testserver/other'}, 403),
            ({'Content-Length':'999999'}, 413),
            ({'Content-Length':'x'}, 413),
        ):
            res = self.client.post('/api/ask', json={'question':'test'}, headers=headers)
            self.assertEqual(res.status_code, status)
            self.assertEqual(res.headers['cache-control'], 'no-store')
            self.assertEqual(res.headers['x-content-type-options'], 'nosniff')
            self.assertEqual(res.headers['x-frame-options'], 'DENY')
            self.assertIn('script-src-attr', res.headers['content-security-policy'])
        # Same host over HTTP in local development or HTTPS through the hosting proxy.
        for origin in ('http://testserver','https://testserver'):
            res = self.client.post('/api/ask', json={'question':'What is HaqBol?'}, headers={'Origin':origin})
            self.assertEqual(res.status_code, 200)

    def test_policies_apply_to_normalized_public_assets(self):
        response = self.client.get('/%2e/resume.pdf')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers['cache-control'], 'no-store')
        page = self.client.get('/%2e/index.html')
        self.assertEqual(page.status_code, 200)
        self.assertEqual(page.headers['content-security-policy'], self.client.get('/index.html').headers['content-security-policy'])

    def test_rate_limit_preserves_action_separation(self):
        for _ in range(20):
            self.assertEqual(self.client.post('/api/ask', json={'question':'test'}).status_code, 200)
        res = self.client.post('/api/ask', json={'question':'test'})
        self.assertEqual(res.status_code, 429)
        self.assertEqual(res.headers['cache-control'], 'no-store')
        with patch.dict(os.environ, {'ENABLE_CONTACT_STORAGE':'0'}):
            self.assertEqual(self.client.post('/api/contact',json={'name':'Test','email':'test@example.com','message':'Valid test message'}).status_code,503)

    def test_page_script_hashes_allow_all_reviewed_scripts_only(self):
        pages = [(('/' if p.name=='index.html' else '/'+p.name), (ROOT/'docs'/'index.html' if p.name=='index.html' else p)) for p in sorted((ROOT/'public').glob('*.html'))]
        pages.append(('/admin',ROOT/'private'/'admin.html'))
        with patch.dict(os.environ, {'ADMIN_PASSWORD_HASH':make_hash('example-test-only')}):
            for path, file in pages:
                with self.subTest(path=path):
                    markup = file.read_text(encoding='utf-8')
                    expected=set()
                    for attrs, script in re.findall(r'<script([^>]*)>(.*?)</script>',markup,re.S|re.I):
                        if re.search(r'\bsrc\s*=', attrs):
                            continue
                        expected.add("'sha256-"+base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()+"'")
                    res = self.client.get(path, auth=('admin','example-test-only') if path=='/admin' else None)
                    self.assertEqual(res.status_code, 200)
                    csp=res.headers['content-security-policy']
                    scripts = next(item.strip().split()[1:] for item in csp.split(';') if item.strip().startswith('script-src '))
                    self.assertEqual(set(scripts),{"'self'",*expected})
                    self.assertIn("script-src-attr 'none'",csp)
                    self.assertNotIn("'unsafe-eval'",csp)
                    self.assertNotRegex(markup, r'<[^>]+\son[a-z]+\s*=')
                    if path!='/admin':
                        unchanged=self.client.get(path, headers={'If-None-Match':res.headers['etag']})
                        self.assertEqual(unchanged.status_code, 304)
                        self.assertEqual(unchanged.headers['content-security-policy'],csp)


class RateLimiterTests(unittest.TestCase):
    def test_bucket_capacity_and_expiration(self):
        now=[0]
        limiter=BoundedRateLimiter(max_buckets=2, window=60, cleanup_interval=5, clock=lambda:now[0])
        self.assertTrue(limiter.allow(('client-a','ask'),1))
        self.assertTrue(limiter.allow(('client-b','ask'),1))
        self.assertFalse(limiter.allow(('client-c','ask'),1))
        self.assertFalse(limiter.allow(('client-a','ask'),1))
        self.assertEqual(len(limiter.buckets),2)
        now[0]=61
        self.assertTrue(limiter.allow(('client-c','ask'),1))
        self.assertEqual(list(limiter.buckets),[('client-c','ask')])


class GithubRefreshTests(unittest.TestCase):
    def setUp(self):
        portfolio.cache.clear()
        self.addCleanup(portfolio.cache.clear)

    def test_upstream_failures_back_off_and_keep_snapshot(self):
        with patch('app.urllib.request.urlopen',side_effect=OSError('offline')) as upstream:
            first=portfolio.github()
            second=portfolio.github()
            self.assertEqual(first,second)
            self.assertTrue(all(r['snapshot'] for r in second))
            self.assertEqual(upstream.call_count,1)

    def test_concurrent_requests_do_not_duplicate_upstream_fetch(self):
        started=threading.Event()
        finish=threading.Event()
        class Response:
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def read(self):
                return json.dumps([{'name':'repo','html_url':'https://github.com/example/repo','stargazers_count':0,'forks_count':0,'language':'Python','updated_at':'2026-01-01','fork':False}])
        def upstream(*args,**kwargs):
            started.set()
            if not finish.wait(3):
                raise RuntimeError('test timed out')
            return Response()
        with patch('app.urllib.request.urlopen',side_effect=upstream) as request:
            with ThreadPoolExecutor(max_workers=2) as executor:
                first=executor.submit(portfolio.github)
                try:
                    self.assertTrue(started.wait(2))
                    second=executor.submit(portfolio.github).result(timeout=2)
                    self.assertTrue(all(r['snapshot'] for r in second))
                finally:
                    finish.set()
                self.assertEqual(first.result(timeout=2)[0]['name'],'repo')
            self.assertEqual(portfolio.github()[0]['name'],'repo')
            self.assertEqual(request.call_count,1)


if __name__ == '__main__':
    unittest.main()
