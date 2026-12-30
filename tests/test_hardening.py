import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import app
from admin_auth import make_hash, verify_password
from security_controls import BoundedRateLimiter


class Hardening(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app.app)
        limiter = patch.object(app, 'limiter', BoundedRateLimiter())
        limiter.start()
        self.addCleanup(limiter.stop)

    def test_hash(self):
        record = make_hash('sample')
        self.assertNotEqual(record, make_hash('sample'))
        self.assertFalse(verify_password('wrong', record))
        self.assertFalse(verify_password('sample', 'sample'))
        self.assertTrue(verify_password('sample', record))

    def test_fail_closed(self):
        with patch.dict(os.environ, {'ADMIN_PASSWORD_HASH':'', 'ADMIN_PASSWORD':'legacy'}):
            for route in app.ADMIN_ROUTES:
                result = self.client.get(route, auth=('admin','legacy'))
                self.assertEqual(result.status_code, 401)
                self.assertEqual(result.headers['cache-control'], 'no-store')

    def test_public_boundary(self):
        for path in ('/.env','/.git/config','/messages.db','/private/admin.html','/openapi.json','/docs/'):
            self.assertEqual(self.client.get(path).status_code, 404)
        self.assertFalse(app.app.debug)

    def test_form(self):
        for data in ({'question':'   '}, {'question':'private','admin':True}, {'question':'private\x00x'}):
            res = self.client.post('/api/ask', json=data)
            self.assertEqual(res.status_code, 422)
            self.assertNotIn('private', res.text)
        self.assertEqual(self.client.post('/api/ask',content='{}').status_code,415)
        res = self.client.post('/api/ask', json={'question':'hello'},headers={'Sec-Fetch-Site':'cross-site'})
        self.assertEqual(res.status_code,403)
        self.assertNotIn('access-control-allow-origin',res.headers)
        self.assertIn('strict-transport-security',res.headers)
