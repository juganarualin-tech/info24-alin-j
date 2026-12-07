import unittest
from unittest.mock import patch, AsyncMock
from datetime import datetime, timezone
from email.utils import format_datetime
import httpx
from fastapi.testclient import TestClient
import main

RSS=f'''<rss><channel><item><title>Titlu test - Sursa test</title><link>https://example.com/articol</link><source url="https://example.com">Sursa test</source><pubDate>{format_datetime(datetime.now(timezone.utc))}</pubDate></item><item><title>Titlu test - Sursa test</title><link>https://example.com/duplicat</link><source>Sursa test</source></item><item><title>Link rău</title><link>javascript:alert(1)</link></item></channel></rss>'''.encode()
class AppTests(unittest.TestCase):
    def setUp(self): main.CACHE.clear(); self.client=TestClient(main.app)
    def test_shell(self):
        r=self.client.get('/'); self.assertEqual(r.status_code,200); self.assertIn('Creat de Alin J.',r.text)
        self.assertEqual(self.client.get('/api/health').json()['status'],'ok')
        self.assertEqual(self.client.get('/manifest.webmanifest').status_code,200)
        self.assertEqual(self.client.get('/sw.js').status_code,200)
    def test_parse(self):
        items=main.parse_feed(RSS); self.assertEqual(len(items),1); self.assertEqual(items[0]['title'],'Titlu test')
    def test_news_and_cache(self):
        with patch.object(main,'request',new=AsyncMock(return_value=httpx.Response(200,content=RSS))) as m:
            r=self.client.get('/api/news/romania');self.assertEqual(r.status_code,200);self.assertEqual(len(r.json()['data']),1)
            self.client.get('/api/news/romania');self.assertEqual(m.await_count,1)
            self.assertEqual(self.client.get('/api/news/invalid').status_code,404)
            self.assertEqual(self.client.get('/api/search?q=x').status_code,422)
    def test_fx(self):
        xml=b'<DataSet xmlns="urn:test"><Body><Cube date="2026-12-07"><Rate currency="EUR">5.1</Rate><Rate currency="HUF" multiplier="100">1.2</Rate></Cube></Body></DataSet>'
        with patch.object(main,'request',new=AsyncMock(return_value=httpx.Response(200,content=xml))):
            r=self.client.get('/api/fx');self.assertEqual(r.status_code,200);self.assertEqual(r.json()['data']['rates'][1]['multiplier'],100)
    def test_error(self):
        with patch.object(main,'request',new=AsyncMock(side_effect=RuntimeError('offline'))):
            self.assertEqual(self.client.get('/api/weather').status_code,503)
    def test_stale(self):
        import time
        main.CACHE['weather']=(time.monotonic()-1000,{'data':{'test':1},'updated':'2026-12-07T10:00:00Z','stale':False})
        with patch.object(main,'request',new=AsyncMock(side_effect=RuntimeError('offline'))):
            r=self.client.get('/api/weather');self.assertEqual(r.status_code,200);self.assertTrue(r.json()['stale'])
if __name__=='__main__': unittest.main()
