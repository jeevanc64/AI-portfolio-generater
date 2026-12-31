import re
from pydantic import BaseModel, field_validator
from pydantic import Field
from typing import List, Literal, Optional
from urllib.parse import urlparse

HEX_COLOR_RE = re.compile(r"\A#[0-9a-fA-F]{6}\Z")
RASTER_DATA_URI_RE = re.compile(
    r"\Adata:image/(png|jpeg|jpg|webp|gif);base64,(.+)\Z",
    re.IGNORECASE | re.DOTALL,
)
_UNSAFE_CHARS_RE = re.compile(r"[\r\n\x00<>\"'\s]")


def _validate_http_url(value: Optional[str], field_name: str) -> str:
    """Allow empty strings or safe http/https URLs only."""
    if value is None:
        return ""
    cleaned = value.strip()
    if not cleaned:
        return ""
    if _UNSAFE_CHARS_RE.search(cleaned):
        raise ValueError(f"{field_name} contains invalid characters.")
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
        raise ValueError(f"{field_name} must start with http:// or https://.")
    return cleaned


class SocialLinks(BaseModel):
    github: Optional[str] = ""
    linkedin: Optional[str] = ""
    twitter: Optional[str] = ""
    website: Optional[str] = ""

    @field_validator("github", "linkedin", "twitter", "website")
    @classmethod
    def validate_social_url(cls, value: Optional[str], info) -> str:
        return _validate_http_url(value, info.field_name)


class ExperienceItem(BaseModel):
    id: str
    role: str
    company: str
    duration: str
    description: str


class ProjectItem(BaseModel):
    id: str
    title: str
    description: str
    tech_stack: List[str] = Field(default_factory=list)
    live_url: Optional[str] = ""
    repo_url: Optional[str] = ""
    image_url: Optional[str] = ""  # Supports external URLs or base64 data URIs

    @field_validator("live_url", "repo_url")
    @classmethod
    def validate_project_url(cls, value: Optional[str], info) -> str:
        return _validate_http_url(value, info.field_name)

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, value: Optional[str]) -> str:
        if value is None:
            return ""
        cleaned = value.strip()
        if not cleaned:
            return ""
        if cleaned.lower().startswith("data:"):
            if not RASTER_DATA_URI_RE.fullmatch(cleaned):
                raise ValueError(
                    "image_url data URI must be a base64-encoded PNG, JPEG, WebP, or GIF image."
                )
            return cleaned
        return _validate_http_url(cleaned, "image_url")


class EducationItem(BaseModel):
    id: str
    degree: str
    institution: str
    year: str


class PortfolioData(BaseModel):
    name: str
    tagline: str
    bio: str
    location: Optional[str] = ""
    email: Optional[str] = ""
    skills: List[str] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    education: List[EducationItem] = Field(default_factory=list)
    socials: SocialLinks = Field(default_factory=SocialLinks)
    section_order: List[str] = Field(
        default_factory=lambda: ["about", "experience", "projects", "skills", "education", "contact"]
    )

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: Optional[str]) -> str:
        if value is None:
            return ""
        cleaned = value.strip()
        if not cleaned:
            return ""
        if _UNSAFE_CHARS_RE.search(cleaned) or ":" in cleaned:
            raise ValueError("email contains invalid characters.")
        if not re.fullmatch(r"[^@\s<>:\"']+@[^@\s<>:\"']+", cleaned):
            raise ValueError("email must be a valid email address.")
        return cleaned


class ThemeConfig(BaseModel):
    template: Literal["minimalist", "developer", "creative"] = "minimalist"
    primary_color: str = "#2563eb"
    font_family: Literal["Inter", "Fira Code", "Playfair Display", "Space Grotesk"] = "Inter"
    dark_mode: bool = False

    @field_validator("primary_color")
    @classmethod
    def validate_primary_color(cls, value: str) -> str:
        if not HEX_COLOR_RE.fullmatch(value):
            raise ValueError("primary_color must be a valid 6-digit hex color (e.g. #2563eb).")
        return value


class ExportRequest(BaseModel):
    portfolio: PortfolioData
    theme: ThemeConfig