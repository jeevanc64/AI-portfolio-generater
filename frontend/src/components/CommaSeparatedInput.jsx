import { useEffect, useState } from "react";

/**
 * Parse a comma-separated string into a clean list of non-empty, trimmed items.
 * Safely handles trailing commas, multiple spaces, and empty entries.
 * When called on every keystroke, preserves raw text state until blur to avoid
 * losing delimiters that the user is still typing.
 */
function parseCommaList(raw) {
  if (raw == null || raw === "") return [];
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Safe: split on commas but keep empty strings for trailing commas,
 * so the UI can distinguish "item," from "item" during typing.
 * Returns the raw array with trimming applied.
 */
function parseCommaListSafe(raw) {
  if (raw == null || raw === "") return [];
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 || /* keep one empty entry if entire input was just commas */ true);
}

export default function CommaSeparatedInput({
  value,
  onChange,
  multiline = false,
  rows = 2,
  placeholder = "",
  className = "",
}) {
  const [text, setText] = useState(() => (value || []).join(", "));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    // Only sync from value when not focused, to avoid wiping trailing delimiters
    if (!isFocused) {
      setText((value || []).join(", "));
    }
  }, [value, isFocused]);

  const handleChange = (e) => {
    const next = e.target.value;
    setText(next);
    // Parse on blur, not on every keystroke, to preserve trailing delimiters
    // onChange(parseCommaList(next)); 
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseCommaList(text);
    setText(parsed.join(", "));
    onChange(parsed);
  };

  if (multiline) {
    return (
      <textarea
        rows={rows}
        value={text}
        onFocus={() => setIsFocused(true)}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={className}
      />
    );
  }

  return (
    <input
      type="text"
      value={text}
      onFocus={() => setIsFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={className}
    />
  );
}