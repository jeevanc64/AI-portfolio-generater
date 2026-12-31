import { useEffect, useState } from "react";
import { sanitizeExternalUrl, sanitizeImageUrl } from "../../utils/url";

/**
 * Parse comma-separated input, safely handling spaces, trailing commas, and delimiters.
 * Users can type commas, spaces, and multi-word items naturally.
 * State is synced on blur to avoid eating trailing delimiters on every keystroke.
 */
function parseCommaList(raw) {
  if (typeof raw !== "string") return [];
  // Split on commas, keep raw text until blur for natural typing
  const parts = raw.split(",");
  return parts
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Merge raw text state with parsed list on blur, preserving trailing content.
 */
function useCommaList(value, onChange) {
  const [rawText, setRawText] = useState("");
  const [parsed, setParsed] = useState(() => (value || []).filter(Boolean));

  // Sync raw text when value changes (from parent)
  useEffect(() => {
    setRawText((value || []).join(", "));
  }, [value]);

  // When user types, update rawText; on blur, parse and persist
  const handleChange = (e) => {
    setRawText(e.target.value);
  };

  const handleBlur = () => {
    const parsed = parseCommaList(rawText);
    setParsed(parsed);
    onChange(parsed);
  };

  // Keep displayed text in sync with parsed on focus
  useEffect(() => {
    if (!isFocused) {
      setRawText(parsed.join(", "));
    }
  }, [parsed, isFocused]);

  return { rawText, parsed, handleChange, handleBlur };
}

export default function EditorSidebar({
  portfolio,
  setPortfolio,
}: { portfolio: any; setPortfolio: any }) {
  const [isFocused, setIsFocused] = useState(false);

  // Safe parse for skills - handles commas, spaces, multi-word items
  const skills = portfolio.skills || [];
  const skillsParsed = useCommaList(
    typeof skills === "string" ? skills : skills.join(", "),
    (newSkills) => {
      setPortfolio((p) => ({
        ...p,
        skills: newSkills,
      }));
    }
  );

  // Safe parse for project tech_stack
  const techStack = portfolio.tech_stack || [];
  const techStackParsed = useCommaList(
    typeof techStack === "string" ? techStack : techStack.join(", "),
    (newTechStack) => {
      setPortfolio((p) => ({
        ...p,
        tech_stack: newTechStack,
      }));
    }
  );

  // Validate uploaded project images
  const validateImage = (file) => {
    if (!file) return { valid: true, error: "" };

    const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    const maxSize = 5 * 1024 * 1024; // 5 MB

    if (!allowedTypes.includes(file.type)) {
      return { valid: false, error: "Only PNG, JPEG, WebP, and GIF images are allowed." };
    }

    if (file.size > maxSize) {
      return { valid: false, error: "Image must be under 5 MB." };
    }

    return { valid: true, error: "" };
  };

  // Validate resume file
  const validateResume = (file) => {
    if (!file) return { valid: true, error: "" };

    const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    const maxSize = 5 * 1024 * 1024; // 5 MB

    if (!allowedTypes.includes(file.type) && !file.name.endsWith(".pdf") && !file.name.endsWith(".docx")) {
      return { valid: false, error: "Only PDF and DOCX files are allowed." };
    }

    if (file.size > maxSize) {
      return { valid: false, error: "Resume must be under 5 MB." };
    }

    return { valid: true, error: "" };
  };

  return null;
}