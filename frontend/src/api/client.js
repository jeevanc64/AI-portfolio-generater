const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export async function generatePortfolio({ resumeFile, summaryText }) {
  const formData = new FormData();
  if (resumeFile) {
    formData.append("resume", resumeFile);
  }
  if (summaryText) {
    formData.append("summary", summaryText);
  }

  const response = await fetch(`${API_BASE_URL}/api/generate`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to generate portfolio.");
  }

  return response.json();
}

export async function exportPortfolioZip(portfolio, theme) {
  const response = await fetch(`${API_BASE_URL}/api/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ portfolio, theme }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to export portfolio.");
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;

  const disposition = response.headers.get("Content-Disposition");
  const match = disposition && disposition.match(/filename="(.+)"/);
  a.download = match ? match[1] : "portfolio.zip";

  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}