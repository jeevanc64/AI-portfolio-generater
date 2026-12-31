import re
from typing import List, Literal, Optional
from urllib.parse import urlparse
from pydantic import BaseModel, Field, field_validator

HEX_COLOR_RE = re.compile(r"\A#[0-9a-fA-F]{6}\Z")
RASTER_DATA_URI_RE = re.compile(
    r"\Adata:image/(png|jpeg|jpg|webp|gif);base64,(.+)\Z",
    re.IGNORECASE | re.DOTALL,
)
_UNSAFE_CHARS_RE = re.compile(r"[\r\n\x00<>\"'\s]")
