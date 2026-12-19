"""Static transfer, cache policy and deferred repository loading regressions."""
import hashlib
import json
import re
import shutil
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from app import app

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
HOME = (PUBLIC / 'index.html').read_text()


class Images(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []
        self.feed(HOME)

    def handle_starttag(self, tag, attrs):
        if tag == 'img':
            self.images.append(dict(attrs))


class PerformanceTests(unittest.TestCase):
    def test_responsive_image_variants_are_valid_and_smaller(self):
        for image in Images().images:
            if not image.get('src'):
                continue
            original = PUBLIC / image['src']
            variants = image['srcset'].split(', ')
            self.assertEqual(len(variants), 3)
            self.assertIn(image['src'], variants[-1])
            self.assertTrue(image['sizes'])
            for variant in variants[:-1]:
                filename, width = variant.split()
                data = (PUBLIC / filename).read_bytes()
                self.assertIn('-'+width.rstrip('w')+'.', filename)
                self.assertIn('.'+hashlib.sha256(data).hexdigest()[:12]+'.', filename)
                self.assertEqual(data[:4], b'RIFF')
                self.assertEqual(data[8:12], b'WEBP')
                self.assertLess(len(data), original.stat().st_size)
            self.assertTrue(image.get('width') and image.get('height'))
            if image['src'] == 'portrait.webp':
                self.assertEqual(image.get('fetchpriority'), 'high')
            else:
                self.assertEqual(image.get('loading'), 'lazy')
                self.assertIn('href="'+image['src']+'"', HOME)
        self.assertIn("viewer.querySelector('img').src=img.parentElement.href", HOME)

    def test_preview_transfer_budgets(self):
        desktop = 0
        mobile = 0
        original = 0
        for image in Images().images:
            if not image.get('src'):
                continue
            small, medium, full = [item.split()[0] for item in image['srcset'].split(', ')]
            original += (PUBLIC / full).stat().st_size
            desktop += (PUBLIC / medium).stat().st_size
            mobile += (PUBLIC / small).stat().st_size
        self.assertLess(desktop, original * .45)
        self.assertLess(mobile, original * .20)

    def test_cache_headers_and_revalidation(self):
        with TestClient(app) as client:
            for path in ('/', '/assistant.html', '/data.js', '/assistant-facts.json', '/style.css', '/portrait.webp'):
                with self.subTest(path=path):
                    res = client.get(path, headers={'DNT':'1'})
                    self.assertEqual(res.headers['cache-control'], 'no-cache')
                    cached = client.get(path, headers={'If-None-Match':res.headers['etag'], 'DNT':'1'})
                    self.assertEqual(cached.status_code, 304)
                    self.assertEqual(cached.headers['cache-control'], 'no-cache')
            preview = next(PUBLIC.glob('urbantwin-640.*.webp'))
            for method in ('GET','HEAD'):
                res = client.request(method, '/'+preview.name)
                self.assertEqual(res.headers['cache-control'], 'public, max-age=86400')
                self.assertEqual(res.headers['content-type'], 'image/webp')
            cached = client.get('/'+preview.name, headers={'If-None-Match':res.headers['etag']})
            self.assertEqual(cached.status_code, 304)
            self.assertEqual(cached.headers['cache-control'], 'public, max-age=86400')
            self.assertEqual(client.get('/resume.pdf').headers['cache-control'], 'no-store')
            self.assertEqual(client.get('/resume.pdf',headers={'Range':'bytes=0-19'}).headers['cache-control'], 'no-store')
            self.assertEqual(client.get('/api/admin/messages').headers['cache-control'], 'no-store')
            self.assertNotIn('max-age', client.get('/not-a-real-image.webp').headers.get('cache-control',''))

    def test_webp_type_without_system_mime_database(self):
        # Fresh interpreter: emulate the production slim image without OS MIME mappings.
        import sys
        driver = """
import mimetypes
mimetypes.knownfiles = []
mimetypes.init([])
mimetypes.types_map.pop('.webp', None)
mimetypes.common_types.pop('.webp', None)
from fastapi.testclient import TestClient
from app import app, ROOT
with TestClient(app) as client:
    for file in (ROOT / 'public').glob('*.webp'):
        response = client.get('/' + file.name)
        assert response.status_code == 200, file.name
        assert response.headers['content-type'] == 'image/webp', (file.name, response.headers['content-type'])
"""
        subprocess.check_call([sys.executable, '-c', driver], cwd=PUBLIC.parent, timeout=10)

    @unittest.skipUnless(shutil.which('node'), 'Node.js unavailable')
    def test_repository_network_request_is_lazy_and_runs_once(self):
        start = HOME.index('let reposRequested=false;function loadRepos(){')
        script = HOME[start:HOME.index('</script>',start)]
        driver = r"""
const vm = require('vm'), assert = require('assert');
const script=JSON.parse(process.argv[1]);
(async()=>{
 for (const observerSupported of [true,false]) {
  let callback, observed=0, disconnects=0, requests=[], appended=[];
  const node={append:(...items)=>appended.push(...items)};
  const sandbox={window:{},document:{
    querySelector:()=>node,createElement:()=>({append(){}})
  },fetch:async url=>{
    requests.push(url);
    if(url==='/api/github')return {ok:false};
    return {ok:true,json:async()=>[{name:'Repo',html_url:'https://github.com/example/repo',snapshot:true}]};
  }};
  if (observerSupported) {
    sandbox.IntersectionObserver=class{
      constructor(cb,options){callback=cb;assert.equal(options.rootMargin,'300px')}
      observe(el){assert.equal(el,node);observed++}
      disconnect(){disconnects++;callback=null}
    };
    sandbox.window.IntersectionObserver=sandbox.IntersectionObserver;
  }
  vm.runInNewContext(script,sandbox);
  if(observerSupported){
    assert.equal(observed,1);assert.equal(requests.length,0);
    callback([{isIntersecting:false}]);assert.equal(requests.length,0);
    const pendingCallback=callback;callback([{isIntersecting:true}]);assert.equal(disconnects,1);assert.equal(callback,null);pendingCallback([{isIntersecting:true}]);
  }
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(requests,['/api/github','/repos.json']);
  assert.equal(appended.length,2);assert.match(appended[0].textContent,/verified repository links/);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
"""
        subprocess.check_call(['node','-e',driver,json.dumps(script)], timeout=5)
        self.assertIn('<script defer src="/data.js"></script>', HOME)

if __name__ == '__main__':
    unittest.main()
