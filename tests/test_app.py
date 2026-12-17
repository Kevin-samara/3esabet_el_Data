"""Backend tests. Run:  python -m unittest discover -s tests -v"""
import json
import os
import sys
import tempfile
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tests"))

TMP = tempfile.mkdtemp()
os.environ["MODELS_FILE"] = str(Path(TMP) / "models.json")
os.environ["ALLOW_PRIVATE_HOSTS"] = "1"   # the mock server runs on localhost

import app as hub                      # noqa: E402
from mock_api import mock              # noqa: E402
from werkzeug.serving import make_server  # noqa: E402

MOCK_URL = "http://127.0.0.1:5055"


class HubTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = make_server("127.0.0.1", 5055, mock)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.client = hub.app.test_client()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def add(self, url=MOCK_URL):
        return self.client.post("/api/models", json={"url": url})

    def test_normalize_accepts_docs_links(self):
        self.assertEqual(hub.normalize_base("https://x.vercel.app/docs"), "https://x.vercel.app")
        self.assertEqual(hub.normalize_base("x.vercel.app/openapi.json/"), "https://x.vercel.app")
        self.assertEqual(hub.normalize_base("http://a.b/c?x=1"), "http://a.b/c")

    def test_add_list_schema_call_delete(self):
        r = self.add(MOCK_URL + "/docs")
        self.assertEqual(r.status_code, 201, r.get_json())
        model = r.get_json()
        self.assertEqual(model["name"], "Mock Churn API")

        self.assertEqual(self.add().status_code, 409)          # duplicate
        self.assertIn(model["id"], [m["id"] for m in self.client.get("/api/models").get_json()])
        self.assertTrue(self.client.get(f"/api/models/{model['id']}/status").get_json()["online"])

        ops = self.client.get(f"/api/models/{model['id']}/schema").get_json()["operations"]
        predict = next(o for o in ops if o["path"] == "/predict")
        props = predict["body"]["properties"]
        self.assertEqual(props["plan"]["enum"], ["basic", "pro"])      # $ref resolved
        self.assertEqual(props["income"]["type"], "number")            # anyOf null removed
        self.assertTrue(props["income"]["nullable"])
        self.assertEqual(predict["body"]["required"], ["age", "plan"])
        upload = next(o for o in ops if o["path"] == "/upload")
        self.assertIn("multipart", upload["unsupported"])

        ok = self.client.post(f"/api/models/{model['id']}/call", json={
            "method": "POST", "path": "/predict", "body": {"age": 30, "plan": "basic"}}).get_json()
        self.assertTrue(ok["ok"])
        self.assertEqual(ok["data"]["prediction"], "Yes")

        bad = self.client.post(f"/api/models/{model['id']}/call", json={
            "method": "POST", "path": "/predict", "body": {"age": 30}}).get_json()
        self.assertEqual(bad["status"], 422)
        self.assertFalse(bad["ok"])

        get = self.client.post(f"/api/models/{model['id']}/call", json={
            "method": "GET", "path": "/info", "query": {"verbose": True}}).get_json()
        self.assertTrue(get["ok"])

        self.assertEqual(self.client.delete(f"/api/models/{model['id']}").status_code, 200)
        self.assertEqual(self.client.delete(f"/api/models/{model['id']}").status_code, 404)

    def test_unknown_operation_is_rejected(self):
        model = self.add("http://127.0.0.1:5055/").get_json()
        if "id" not in model:                       # already added by another test
            model = next(m for m in self.client.get("/api/models").get_json())
        r = self.client.post(f"/api/models/{model['id']}/call",
                             json={"method": "GET", "path": "/etc/passwd"})
        self.assertEqual(r.status_code, 400)

    def test_bad_input(self):
        self.assertEqual(self.client.post("/api/models", json={"url": ""}).status_code, 400)
        self.assertEqual(self.client.post("/api/models", json={"url": "http://127.0.0.1:1"}).status_code, 502)
        self.assertEqual(self.client.get("/api/models/nope/schema").status_code, 404)

    def test_private_hosts_blocked_by_default(self):
        hub.ALLOW_PRIVATE_HOSTS = False
        try:
            r = self.client.post("/api/models", json={"url": "http://127.0.0.1:5055"})
            self.assertEqual(r.status_code, 400)
            self.assertIn("داخلي", r.get_json()["error"])
        finally:
            hub.ALLOW_PRIVATE_HOSTS = True


if __name__ == "__main__":
    unittest.main()
