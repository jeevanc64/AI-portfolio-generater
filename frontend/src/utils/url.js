const RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Sanitize external http/https URLs. Returns "" for javascript:, data:, or invalid URLs.
 */
export function sanitizeExternalUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Sanitize project image URLs, allowing http/https or raster base64 data URLs (no SVG).
 */
export function sanitizeImageUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  const compactDataUrl = trimmed.replace(/\s+/g, "");
  if (RASTER_DATA_URL_RE.test(compactDataUrl)) {
    return compactDataUrl;
  }

  return sanitizeExternalUrl(trimmed);
}

/**
 * Sanitize email address before placing into mailto: links.
 */
export function sanitizeEmail(email) {
  if (typeof email !== "string") return "";
  const trimmed = email.trim();
  if (!trimmed || /[\r\n<>]/.test(trimmed)) return "";
  return trimmed;
}

/**
 * Return a CSS font-family stack with proper serif/mono/sans-serif fallbacks.
 */
export function getFontFamilyCss(fontFamily) {
  switch (fontFamily) {
    case "Fira Code":
      return "'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    case "Playfair Display":
      return "'Playfair Display', Georgia, Cambria, 'Times New Roman', serif";
    case "Space Grotesk":
      return "'Space Grotesk', sans-serif";
    case "Inter":
    default:
      return "'Inter', sans-serif";
  }
}

/**
 * Validate hex color string, falling back to default blue if invalid.
 */
export function sanitizeHexColor(color, fallback = "#2563eb") {
  if (typeof color === "string" && HEX_COLOR_RE.test(color.trim())) {
    return color.trim();
  }
  return fallback;
}

/**
 * Determine which sections in section_order actually have content to render.
 */
export function getVisibleSections(portfolio) {
  if (!portfolio) return [];
  const safeEmail = sanitizeEmail(portfolio.email);
  const hasValidSocial = Object.values(portfolio.socials || {}).some((url) =>
    Boolean(sanitizeExternalUrl(url))
  );

  const isVisible = {
    about: Boolean(portfolio.bio && portfolio.bio.trim()),
    experience: Array.isArray(portfolio.experience) && portfolio.experience.length > 0,
    projects: Array.isArray(portfolio.projects) && portfolio.projects.length > 0,
    skills: Array.isArray(portfolio.skills) && portfolio.skills.length > 0,
    education: Array.isArray(portfolio.education) && portfolio.education.length > 0,
    contact: Boolean(safeEmail || hasValidSocial),
  };

  return (portfolio.section_order || []).filter((sec) => Boolean(isVisible[sec]));
}
