import base64
import binascii
import io
import re
import zipfile
from pathlib import Path
from fastapi import HTTPException
from jinja2 import Environment, FileSystemLoader, select_autoescape
from app.schemas import ExportRequest, RASTER_DATA_URI_RE

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB decoded limit

# Whitelist of allowed raster image types in data URIs
RASTER_IMAGE_TYPES = {"png", "jpeg", "jpg", "webp", "gif"}

RASTER_DATA_URI_RE = re.compile(
    r"\Adata:image/(png|jpeg|jpg|webp|gif);base64,(.+)\Z",
    re.IGNORECASE | re.DOTALL,
)

jinja_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)


def _decode_raster_data_uri(data_uri: str) -> tuple[str, bytes]:
    """Safely validate and decode a raster image data URI."""
    cleaned_uri = data_uri.strip()
    match = RASTER_DATA_URI_RE.fullmatch(cleaned_uri)
    if not match:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image data URI. Only PNG, JPEG, WebP, and GIF base64 images are allowed.",
        )

    ext, b64_data = match.groups()
    ext = ext.lower()
    if ext == "jpeg":
        ext = "jpg"

    compact_b64 = re.sub(r"\s+", "", b64_data, flags=re.DOTALL)
    if not compact_b64:
        raise HTTPException(status_code=400, detail="Empty base64 image payload.")

    # Quick upper-bound check before allocating decoded bytes
    if len(compact_b64) > (MAX_IMAGE_BYTES * 4 // 3) + 8:
        raise HTTPException(
            status_code=400,
            detail="Project image exceeds the 5 MB maximum size limit.",
        )

    try:
        image_bytes = base64.b64decode(compact_b64, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(status_code=400, detail="Invalid base64 image data.") from exc

    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty base64 image payload.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Project image exceeds the 5 MB maximum size limit.",
        )

    return ext, image_bytes


def create_portfolio_zip(payload: ExportRequest) -> io.BytesIO:
    portfolio = payload.portfolio.model_copy(deep=True)
    theme = payload.theme

    zip_buffer = io.BytesIO()

    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        # Extract any base64-uploaded project images into assets/
        for idx, project in enumerate(portfolio.projects):
            if project.image_url and project.image_url.strip().lower().startswith("data:"):
                ext, image_bytes = _decode_raster_data_uri(project.image_url)
                asset_path = f"assets/project-{idx + 1}.{ext}"
                zf.writestr(asset_path, image_bytes)
                project.image_url = f"./{asset_path}"

        # Render index.html
        html_template = jinja_env.get_template("base.html")
        rendered_html = html_template.render(portfolio=portfolio, theme=theme)
        zf.writestr("index.html", rendered_html)

        # Include chosen theme CSS as styles.css
        css_file = TEMPLATES_DIR / f"{theme.template}.css"
        zf.writestr("styles.css", css_file.read_text(encoding="utf-8"))

    zip_buffer.seek(0)
    return zip_buffer