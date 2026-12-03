import unittest
from unittest.mock import patch
from app import github, cache

class GithubFallbackTests(unittest.TestCase):
    def test_upstream_failure(self):
        cache.clear()
        with patch('app.urllib.request.urlopen', side_effect=OSError('offline')):
            rows = github()
        self.assertTrue(rows)
        self.assertTrue(all(r['snapshot'] and r['stargazers_count'] is None for r in rows))
