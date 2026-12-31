import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  X,
} from "lucide-react";
import MinimalistTemplate from "./templates/MinimalistTemplate";
import DeveloperTemplate from "./templates/DeveloperTemplate";
import CreativeTemplate from "./templates/CreativeTemplate";
import {
  analyzePortfolioReadiness,
  buildAnalysisMarkdown,
  buildStandaloneHtml,
  toPortfolioSlug,
} from "../utils/readiness";

const STYLE_OPTIONS = [
  {
    id: "minimalist",
    label: "Minimalist Dark",
    desc: "High-contrast typographic layout",
  },
  {
    id: "creative",
    label: "Editorial Grid",
    desc: "Asymmetric case study showcase",
  },
  {
    id: "developer",
    label: "Developer Mono",
    desc: "Compact technical index format",
  },
];

const COLOR_PRESETS = ["#8F2948", "#E47C82", "#2563eb", "#059669", "#d97706", "#0891b2"];
const FONT_OPTIONS = ["Inter", "Fira Code", "Playfair Display", "Space Grotesk"];

export default function PreviewWorkspacePage({
  portfolio,
  setPortfolio,
  theme,
  setTheme,
  isExporting,
  onExport,
  onSaveBuild,
  onNavigate,
}) {
  const [viewport, setViewport] = useState("desktop"); // "desktop" | "mobile"
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  const analysis = analyzePortfolioReadiness(portfolio);
  const slug = toPortfolioSlug(portfolio?.name);

  const renderTemplate = () => {
    if (!portfolio) return null;
    switch (theme.template) {
      case "developer":
        return <DeveloperTemplate portfolio={portfolio} theme={theme} />;
      case "creative":
        return <CreativeTemplate portfolio={portfolio} theme={theme} />;
      case "minimalist":
      default:
        return <MinimalistTemplate portfolio={portfolio} theme={theme} />;
    }
  };

  const handleCopyHtml = async () => {
    if (!portfolio) return;
    const html = buildStandaloneHtml(portfolio, theme);
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API is unavailable
      const textarea = document.createElement("textarea");
      textarea.value = html;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadReport = () => {
    if (!portfolio) return;
    const md = buildAnalysisMarkdown(portfolio, analysis);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-readiness-report.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleSaveSnapshot = () => {
    if (!portfolio) return;
    onSaveBuild(portfolio, theme);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const moveSection = (index, direction) => {
    if (!portfolio) return;
    const newOrder = [...(portfolio.section_order || [])];
    const target = index + direction;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[index], newOrder[target]] = [newOrder[target], newOrder[index]];
    setPortfolio((prev) => ({ ...prev, section_order: newOrder }));
  };

  if (!portfolio) {
    return (
      <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
        <div className="max-w-[960px] mx-auto bg-surface border border-border rounded p-12 flex flex-col items-center text-center gap-4">
          <h1 className="font-headline text-headline-md text-on-surface">
            No active portfolio draft
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted max-w-md">
            Import a resume or complete the profile workspace to preview and export your portfolio website.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("create")}
            className="px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
          >
            Go to Create Portfolio
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[1200px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-on-background">
              {portfolio.name?.trim() || "Untitled"} Portfolio
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Readiness score {analysis.score} / 100 · {analysis.extractedSections} of 6 sections active
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyHtml}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-surface border border-border text-label-lg text-on-surface hover:bg-surface-elevated transition-colors duration-state-change"
            >
              <Copy className="w-4 h-4" />
              <span>{copied ? "Copied" : "Copy HTML"}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-surface border border-border text-label-lg text-on-surface hover:bg-surface-elevated transition-colors duration-state-change"
            >
              <FileText className="w-4 h-4" />
              <span>Download Analysis Report</span>
            </button>
            <button
              type="button"
              onClick={onExport}
              disabled={isExporting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span className="font-label text-label-lg">
                {isExporting ? "Building ZIP..." : "Download ZIP"}
              </span>
            </button>
          </div>
        </header>

        {/* Split-Screen Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Controls & Customization */}
          <section className="lg:col-span-4 bg-surface border border-border rounded p-5 flex flex-col gap-5">
            {/* Generation Status */}
            <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-on-surface-muted">
                  Generation status
                </span>
                <span className="font-body text-body-sm text-on-surface">
                  Ready · {STYLE_OPTIONS.find((s) => s.id === theme.template)?.label || "Minimalist Dark"}
                </span>
              </div>
              <span
                role="status"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-success-container text-on-success-container border border-success"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span className="font-label text-label-sm">Live</span>
              </span>
            </div>

            {/* Portfolio Style */}
            <div className="flex flex-col gap-2.5">
              <h2 className="font-title text-title-md text-on-surface">Portfolio style</h2>
              <div className="flex flex-col gap-2">
                {STYLE_OPTIONS.map((opt) => {
                  const selected = theme.template === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setTheme((prev) => ({
                          ...prev,
                          template: opt.id,
                          dark_mode: opt.id === "developer" ? true : prev.dark_mode,
                        }))
                      }
                      className={`flex items-center justify-between p-3 rounded-sm bg-background border text-left transition-colors duration-state-change ${
                        selected
                          ? "border-secondary"
                          : "border-border hover:border-on-surface-muted"
                      }`}
                    >
                      <div>
                        <p className="font-label text-label-lg text-on-surface">
                          {opt.label}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          {opt.desc}
                        </p>
                      </div>
                      {selected && (
                        <CheckCircle2 className="w-[18px] h-[18px] text-secondary shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color & Typography */}
            <div className="flex flex-col gap-4 pt-3 border-t border-border-subtle">
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-lg text-on-surface">Accent color</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setTheme((prev) => ({ ...prev, primary_color: hex }))}
                      aria-label={`Select accent color ${hex}`}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        theme.primary_color === hex
                          ? "border-on-surface scale-110"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom accent color"
                    value={theme.primary_color}
                    onChange={(e) =>
                      setTheme((prev) => ({ ...prev, primary_color: e.target.value }))
                    }
                    className="w-8 h-8 rounded-xs cursor-pointer bg-background border border-border"
                  />
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-on-surface">Typography</span>
                <select
                  value={theme.font_family}
                  onChange={(e) =>
                    setTheme((prev) => ({ ...prev, font_family: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-sm bg-background border border-border text-body-sm text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-on-surface">
                  Export color mode
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setTheme((prev) => ({ ...prev, dark_mode: !prev.dark_mode }))
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-background border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                >
                  {theme.dark_mode ? (
                    <>
                      <Moon className="w-4 h-4 text-secondary" />
                      <span>Dark</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-4 h-4 text-warning" />
                      <span>Light</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Section Order */}
            <div className="flex flex-col gap-2.5 pt-3 border-t border-border-subtle">
              <h2 className="font-title text-title-md text-on-surface">Section order</h2>
              <div className="flex flex-col gap-1.5">
                {(portfolio.section_order || []).map((section, idx) => (
                  <div
                    key={section}
                    className="flex items-center justify-between px-3 py-1.5 rounded-sm bg-background border border-border-subtle"
                  >
                    <span className="font-label text-label-sm capitalize text-on-surface">
                      {section}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${section} up`}
                        className="p-1 rounded-xs hover:bg-surface disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === portfolio.section_order.length - 1}
                        aria-label={`Move ${section} down`}
                        className="p-1 rounded-xs hover:bg-surface disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-border-subtle flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                <BookmarkCheck className="w-[18px] h-[18px]" />
                <span>{savedToast ? "Saved to History" : "Save Snapshot to History"}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("create")}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-background border border-border text-label-lg text-on-surface-muted hover:text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Edit Profile Content</span>
              </button>
            </div>
          </section>

          {/* Right Panel: Live Website Preview */}
          <section className="lg:col-span-8 flex flex-col gap-3">
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-surface border border-border rounded">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewport("desktop")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border text-label-sm transition-colors duration-state-change ${
                    viewport === "desktop"
                      ? "bg-surface-elevated border-secondary text-on-surface"
                      : "bg-background border-border text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport("mobile")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs border text-label-sm transition-colors duration-state-change ${
                    viewport === "mobile"
                      ? "bg-surface-elevated border-secondary text-on-surface"
                      : "bg-background border-border text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Mobile</span>
                </button>
              </div>

              <div className="px-3 py-1 rounded-xs bg-background border border-border-subtle font-mono text-mono-sm text-on-surface-muted">
                {slug}.arcade.dev
              </div>

              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-background border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                <span>Open Preview</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Personal Website Canvas */}
            <div className="bg-surface-muted border border-border rounded p-4 sm:p-6 flex justify-center">
              <div
                className={`border border-border rounded overflow-hidden transition-all duration-surface-enter ${
                  viewport === "mobile" ? "w-[390px] max-w-full" : "w-full"
                }`}
              >
                {renderTemplate()}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Full-Screen Preview Modal */}
      {fullPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full portfolio preview"
          className="fixed inset-0 z-50 bg-background/90 flex flex-col p-4 sm:p-6"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-surface border border-border rounded-t">
            <span className="font-mono text-mono-sm text-on-surface">
              {slug}.arcade.dev — Full Preview
            </span>
            <button
              type="button"
              onClick={() => setFullPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto border-x border-b border-border rounded-b bg-background">
            {renderTemplate()}
          </div>
        </div>
      )}
    </main>
  );
}
