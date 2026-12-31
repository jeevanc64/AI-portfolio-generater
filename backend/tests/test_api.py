import os
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app, rate_limiter
from app.schemas import PortfolioData
from app.services import gemini_service


def _sample_portfolio_json() -> str:
    data = PortfolioData(
        name="Grace Hopper",
        tagline="Compiler Pioneer",
        bio="Built the first compiler and COBOL.",
        location="New York",
        email="grace@example.com",
        skills=["COBOL", "Compilers"],
    )
    return data.model_dump_json()


class ApiTests(unittest.TestCase):
    def setUp(self):
        rate_limiter.reset()
        self.client = TestClient(app)

    def test_health_endpoint_reports_readiness_without_leaking_key(self):
        secret = "AIzaSy-DO-NOT-LEAK-THIS-SECRET-KEY"
        with patch.dict(os.environ, {"GEMINI_API_KEY": secret}, clear=False):
            resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["ready"])
        self.assertTrue(body["gemini_configured"])
        self.assertNotIn(secret, resp.text)

        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            resp_unready = self.client.get("/api/health")
        self.assertEqual(resp_unready.status_code, 200)
        self.assertFalse(resp_unready.json()["ready"])

    def test_generate_summary_length_bounds(self):
        resp_empty = self.client.post("/api/generate", data={})
        self.assertEqual(resp_empty.status_code, 400)

        resp_short = self.client.post("/api/generate", data={"summary": "too short"})
        self.assertEqual(resp_short.status_code, 400)

        resp_long = self.client.post("/api/generate", data={"summary": "x" * 20001})
        self.assertEqual(resp_long.status_code, 413)

    def test_generate_success_with_mocked_async_gemini(self):
        mock_generate = AsyncMock(return_value=SimpleNamespace(text=_sample_portfolio_json()))
        fake_client = SimpleNamespace(
            aio=SimpleNamespace(models=SimpleNamespace(generate_content=mock_generate))
        )
        with patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}, clear=False):
            with patch.object(gemini_service, "get_gemini_client", return_value=fake_client):
                resp = self.client.post(
                    "/api/generate",
                    data={"summary": "Software engineer with 5 years building compilers and distributed systems."},
                )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["name"], "Grace Hopper")
        mock_generate.assert_awaited_once()

    def test_generate_hides_raw_gemini_exception_and_handles_empty_text(self):
        secret_err = RuntimeError("upstream failed with key=SECRET_12345")
        mock_fail = AsyncMock(side_effect=ValueError(str(secret_err)))
        fake_client = SimpleNamespace(
            aio=SimpleNamespace(models=SimpleNamespace(generate_content=mock_fail))
        )
        with patch.object(gemini_service, "get_gemini_client", return_value=fake_client):
            resp = self.client.post(
                "/api/generate",
                data={"summary": "Experienced backend developer with Python and FastAPI skills."},
            )
        self.assertEqual(resp.status_code, 502)
        self.assertNotIn("SECRET_12345", resp.text)

        mock_empty = AsyncMock(return_value=SimpleNamespace(text=None))
        fake_empty_client = SimpleNamespace(
            aio=SimpleNamespace(models=SimpleNamespace(generate_content=mock_empty))
        )
        with patch.object(gemini_service, "get_gemini_client", return_value=fake_empty_client):
            resp_empty = self.client.post(
                "/api/generate",
                data={"summary": "Experienced backend developer with Python and FastAPI skills."},
            )
        self.assertEqual(resp_empty.status_code, 502)

    def test_generate_rate_limiting(self):
        mock_generate = AsyncMock(return_value=SimpleNamespace(text=_sample_portfolio_json()))
        fake_client = SimpleNamespace(
            aio=SimpleNamespace(models=SimpleNamespace(generate_content=mock_generate))
        )
        payload = {"summary": "Experienced backend developer with Python and FastAPI skills."}
        with patch.dict(os.environ, {"RATE_LIMIT_PER_MINUTE": "2"}, clear=False):
            with patch.object(gemini_service, "get_gemini_client", return_value=fake_client):
                r1 = self.client.post("/api/generate", data=payload)
                r2 = self.client.post("/api/generate", data=payload)
                r3 = self.client.post("/api/generate", data=payload)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r3.status_code, 429)

    def test_export_endpoint_and_cors_expose_headers(self):
        payload = {
            "portfolio": {
                "name": "Grace Hopper",
                "tagline": "Compiler Pioneer",
                "bio": "Built COBOL.",
            },
            "theme": {
                "template": "minimalist",
                "primary_color": "#2563eb",
                "font_family": "Inter",
                "dark_mode": False,
            },
        }
        resp = self.client.post(
            "/api/export",
            json=payload,
            headers={"Origin": "http://localhost:5173"},
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn("grace-hopper-portfolio.zip", resp.headers.get("content-disposition", ""))
        self.assertIn(
            "Content-Disposition",
            resp.headers.get("access-control-expose-headers", ""),
        )

    def test_export_rejects_unsafe_payloads(self):
        bad_color_payload = {
            "portfolio": {
                "name": "Grace Hopper",
                "tagline": "Compiler Pioneer",
                "bio": "Built COBOL.",
            },
            "theme": {
                "template": "minimalist",
                "primary_color": "#2563eb; background: red",
                "font_family": "Inter",
                "dark_mode": False,
            },
        }
        resp = self.client.post("/api/export", json=bad_color_payload)
        self.assertEqual(resp.status_code, 422)

        bad_b64_payload = {
            "portfolio": {
                "name": "Grace Hopper",
                "tagline": "Compiler Pioneer",
                "bio": "Built COBOL.",
                "projects": [
                    {
                        "id": "p1",
                        "title": "Test",
                        "description": "Desc",
                        "image_url": "data:image/png;base64,NOT_VALID!!!",
                    }
                ],
            },
            "theme": {
                "template": "minimalist",
                "primary_color": "#2563eb",
                "font_family": "Inter",
                "dark_mode": False,
            },
        }
        resp_b64 = self.client.post("/api/export", json=bad_b64_payload)
        self.assertEqual(resp_b64.status_code, 400)


if __name__ == "__main__":
    unittest.main()
