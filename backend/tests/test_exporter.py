import base64
import unittest
import zipfile

from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas import (
    ExperienceItem,
    ExportRequest,
    PortfolioData,
    ProjectItem,
    SocialLinks,
    ThemeConfig,
)
from app.services.exporter import MAX_IMAGE_BYTES, TEMPLATES_DIR, create_portfolio_zip


def _make_valid_portfolio(**overrides) -> PortfolioData:
    defaults = {
        "name": "Ada Lovelace",
        "tagline": "Analytical Engine Architect",
        "bio": "Line one\nLine two",
        "location": "London",
        "email": "ada@example.com",
        "skills": ["Python", "Math"],
        "experience": [
            ExperienceItem(
                id="exp-1",
                role="Engineer",
                company="Analytical Labs",
                duration="2020-2024",
                description="Built computing algorithms.",
            )
        ],
        "projects": [
            ProjectItem(
                id="proj-1",
                title="Engine Simulator",
                description="Simulates mechanical computation.",
                tech_stack=["Python"],
                live_url="https://example.com/live",
                repo_url="https://github.com/example/repo",
                image_url="https://example.com/img.png",
            )
        ],
        "socials": SocialLinks(github="https://github.com/ada"),
    }
    defaults.update(overrides)
    return PortfolioData(**defaults)


class SchemaValidationTests(unittest.TestCase):
    def test_primary_color_rejects_css_injection(self):
        with self.assertRaises(ValidationError):
            ThemeConfig(primary_color="#2563eb; background: url(javascript:alert(1))")
        with self.assertRaises(ValidationError):
            ThemeConfig(primary_color="red")
        with self.assertRaises(ValidationError):
            ThemeConfig(primary_color="#123")
        with self.assertRaises(ValidationError):
            ThemeConfig(primary_color="#2563eb\n")
        cfg = ThemeConfig(primary_color="#AaBbCc")
        self.assertEqual(cfg.primary_color, "#AaBbCc")

    def test_url_validation_rejects_javascript_scheme(self):
        with self.assertRaises(ValidationError):
            ProjectItem(
                id="p1",
                title="Test",
                description="Desc",
                live_url="javascript:alert(1)",
            )
        with self.assertRaises(ValidationError):
            ProjectItem(
                id="p1",
                title="Test",
                description="Desc",
                repo_url="data:text/html,<script>alert(1)</script>",
            )
        with self.assertRaises(ValidationError):
            SocialLinks(github="javascript:alert(1)")
        with self.assertRaises(ValidationError):
            SocialLinks(website="ftp://example.com")

    def test_email_validation_rejects_newlines_and_angle_brackets(self):
        with self.assertRaises(ValidationError):
            _make_valid_portfolio(email="ada@example.com\n<script>")
        with self.assertRaises(ValidationError):
            _make_valid_portfolio(email="ada<script>@example.com")
        with self.assertRaises(ValidationError):
            _make_valid_portfolio(email="javascript:alert(1)")

    def test_image_url_rejects_svg_and_allows_raster_data_uri(self):
        svg_b64 = base64.b64encode(b"<svg onload='alert(1)'></svg>").decode()
        with self.assertRaises(ValidationError):
            ProjectItem(
                id="p1",
                title="Test",
                description="Desc",
                image_url=f"data:image/svg+xml;base64,{svg_b64}",
            )
        png_b64 = base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode()
        item = ProjectItem(
            id="p1",
            title="Test",
            description="Desc",
            image_url=f"data:image/png;base64,{png_b64}",
        )
        self.assertTrue(item.image_url.startswith("data:image/png;base64,"))


class ExporterTests(unittest.TestCase):
    def test_html_xss_is_escaped(self):
        portfolio = _make_valid_portfolio(
            name='<script>alert("xss")</script>',
            tagline='<img src=x onerror=alert(1)>',
            bio='Hello <script>evil()</script>',
        )
        payload = ExportRequest(portfolio=portfolio, theme=ThemeConfig())
        buf = create_portfolio_zip(payload)

        with zipfile.ZipFile(buf, "r") as zf:
            html = zf.read("index.html").decode("utf-8")

        self.assertNotIn("<script>alert", html)
        self.assertNotIn("<script>evil", html)
        self.assertNotIn("<img src=x onerror", html)
        self.assertIn("&lt;script&gt;alert", html)
        self.assertIn("&lt;script&gt;evil()&lt;/script&gt;", html)

    def test_base64_image_extraction_and_whitespace_handling(self):
        raw_bytes = b"\x89PNG\r\n\x1a\n" + b"payload"
        b64 = base64.b64encode(raw_bytes).decode()
        spaced_b64 = f"{b64[:8]}\n  {b64[8:]}"
        portfolio = _make_valid_portfolio(
            projects=[
                ProjectItem(
                    id="p1",
                    title="Image Proj",
                    description="Has raster image",
                    image_url=f"data:image/png;base64,{spaced_b64}",
                )
            ]
        )
        buf = create_portfolio_zip(ExportRequest(portfolio=portfolio, theme=ThemeConfig()))
        with zipfile.ZipFile(buf, "r") as zf:
            self.assertIn("assets/project-1.png", zf.namelist())
            self.assertEqual(zf.read("assets/project-1.png"), raw_bytes)
            html = zf.read("index.html").decode("utf-8")
            self.assertIn('src="./assets/project-1.png"', html)

    def test_invalid_base64_raises_http_400(self):
        portfolio = _make_valid_portfolio(
            projects=[
                ProjectItem(
                    id="p1",
                    title="Broken Image",
                    description="Invalid b64",
                    image_url="data:image/png;base64,!!!not-valid-base64!!!",
                )
            ]
        )
        with self.assertRaises(HTTPException) as ctx:
            create_portfolio_zip(ExportRequest(portfolio=portfolio, theme=ThemeConfig()))
        self.assertEqual(ctx.exception.status_code, 400)

    def test_oversized_base64_image_raises_http_400(self):
        oversized_b64 = base64.b64encode(b"x" * (MAX_IMAGE_BYTES + 1)).decode()
        portfolio = _make_valid_portfolio(
            projects=[
                ProjectItem(
                    id="p1",
                    title="Huge Image",
                    description="Too big",
                    image_url=f"data:image/jpeg;base64,{oversized_b64}",
                )
            ]
        )
        with self.assertRaises(HTTPException) as ctx:
            create_portfolio_zip(ExportRequest(portfolio=portfolio, theme=ThemeConfig()))
        self.assertEqual(ctx.exception.status_code, 400)

    def test_nav_and_empty_contact_section_parity_and_font_fallbacks(self):
        portfolio = _make_valid_portfolio(
            bio="",
            email="",
            education=[],
            socials=SocialLinks(),
        )
        buf_serif = create_portfolio_zip(
            ExportRequest(
                portfolio=portfolio,
                theme=ThemeConfig(template="developer", font_family="Playfair Display", primary_color="#ff5500"),
            )
        )
        with zipfile.ZipFile(buf_serif, "r") as zf:
            html = zf.read("index.html").decode("utf-8")
            css = zf.read("styles.css").decode("utf-8")

        self.assertNotIn('href="#about"', html)
        self.assertNotIn('href="#education"', html)
        self.assertNotIn('href="#contact"', html)
        self.assertNotIn('<section id="contact"', html)
        self.assertIn('href="#experience"', html)
        self.assertIn('href="#projects"', html)
        self.assertIn("'Playfair Display', Georgia, serif", html)
        self.assertIn("color-mix(in srgb, var(--primary) 15%, transparent)", css)
        self.assertNotIn("rgba(56, 139, 253", css)

        buf_mono = create_portfolio_zip(
            ExportRequest(
                portfolio=portfolio,
                theme=ThemeConfig(font_family="Fira Code"),
            )
        )
        with zipfile.ZipFile(buf_mono, "r") as zf:
            html_mono = zf.read("index.html").decode("utf-8")
        self.assertIn("'Fira Code', monospace", html_mono)

    def test_all_css_templates_preserve_bio_newlines(self):
        for css_name in ("minimalist.css", "developer.css", "creative.css"):
            css_text = (TEMPLATES_DIR / css_name).read_text(encoding="utf-8")
            self.assertIn("white-space: pre-line", css_text, msg=f"Missing pre-line in {css_name}")


if __name__ == "__main__":
    unittest.main()
