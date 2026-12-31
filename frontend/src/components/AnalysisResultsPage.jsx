import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { analyzePortfolioReadiness, formatArcadeDate } from "../utils/readiness";

const CIRCUMFERENCE = 263.89; // 2 * pi * 42

export default function AnalysisResultsPage({
  portfolio,
  resumeMeta,
  onNavigate,
  onGeneratePreview,
}) {
  const analysis = analyzePortfolioReadiness(portfolio);
  const strokeOffset =
    CIRCUMFERENCE - (CIRCUMFERENCE * Math.max(0, Math.min(100, analysis.score))) / 100;

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[1120px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-headline text-headline-lg text-on-background">
                Career Readiness Assessment
              </h1>
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs border shrink-0 ${
                  portfolio
                    ? "bg-success-container text-on-success-container border-success"
                    : "bg-surface-elevated text-on-surface-muted border-border"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    portfolio ? "bg-success" : "bg-on-surface-muted"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm">
                  {portfolio ? "Report Complete" : "Awaiting Profile"}
                </span>
              </span>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
              Profile: {portfolio?.name?.trim() || "Draft Profile"}
              {resumeMeta?.filename ? ` · Resume: ${resumeMeta.filename}` : ""} ·{" "}
              {formatArcadeDate(new Date())}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="px-3.5 py-2 rounded-sm bg-surface border border-border text-label-lg text-on-surface hover:bg-surface-elevated transition-colors duration-state-change"
            >
              Edit Inputs
            </button>
            <button
              type="button"
              onClick={onGeneratePreview}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change"
            >
              <span className="font-label text-label-lg">Generate My Portfolio</span>
            </button>
          </div>
        </header>

        {/* Readiness Score & Profile Summary */}
        <section className="bg-surface border border-border rounded p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex items-center gap-5 lg:border-r lg:border-border-subtle lg:pr-6">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#302B31"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#E47C82"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-headline text-headline-lg text-on-surface tabular-nums">
                  {analysis.score}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
                  / 100
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-muted">
                Overall Readiness
              </span>
              <p className="font-title text-title-md text-on-surface">
                {analysis.tierLabel}
              </p>
              <p className="font-body text-body-sm text-success tabular-nums">
                {analysis.percentileLabel}
              </p>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-on-surface mb-1">
                Profile summary
              </h2>
              <p className="font-body text-body-md text-on-surface-muted">
                {analysis.summary}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border-subtle">
              {analysis.dimensions.map((dim) => (
                <div key={dim.label} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      {dim.label}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {dim.score}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-background overflow-hidden">
                    <div
                      className={`h-full ${dim.color}`}
                      style={{ width: `${dim.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2x2 Diagnostic Report Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <article className="bg-surface border border-border rounded p-5 flex flex-col gap-3 h-full">
            <header className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h2 className="font-title text-title-md text-on-surface">
                Strengths identified
              </h2>
              <span className="font-mono text-mono-sm text-success tabular-nums">
                {analysis.strengths.length} item{analysis.strengths.length === 1 ? "" : "s"}
              </span>
            </header>
            <ul className="flex flex-col gap-3">
              {analysis.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-[18px] h-[18px] text-success shrink-0 mt-0.5" />
                  <p className="font-body text-body-sm text-on-surface">{item}</p>
                </li>
              ))}
            </ul>
          </article>

          <article className="bg-surface border border-border rounded p-5 flex flex-col gap-3 h-full">
            <header className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h2 className="font-title text-title-md text-on-surface">
                Areas requiring improvement
              </h2>
              <span className="font-mono text-mono-sm text-warning tabular-nums">
                {analysis.improvements.length} item{analysis.improvements.length === 1 ? "" : "s"}
              </span>
            </header>
            <ul className="flex flex-col gap-3">
              {analysis.improvements.length > 0 ? (
                analysis.improvements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <AlertTriangle className="w-[18px] h-[18px] text-warning shrink-0 mt-0.5" />
                    <p className="font-body text-body-sm text-on-surface">{item}</p>
                  </li>
                ))
              ) : (
                <li className="font-body text-body-sm text-on-surface-muted">
                  No major phrasing or structure weaknesses flagged.
                </li>
              )}
            </ul>
          </article>

          <article className="bg-surface border border-border rounded p-5 flex flex-col gap-3 h-full">
            <header className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h2 className="font-title text-title-md text-on-surface">
                Missing information
              </h2>
              <span className="font-mono text-mono-sm text-error tabular-nums">
                {analysis.missing.length} gap{analysis.missing.length === 1 ? "" : "s"}
              </span>
            </header>
            <ul className="flex flex-col gap-3">
              {analysis.missing.length > 0 ? (
                analysis.missing.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <AlertCircle className="w-[18px] h-[18px] text-error shrink-0 mt-0.5" />
                    <p className="font-body text-body-sm text-on-surface">{item}</p>
                  </li>
                ))
              ) : (
                <li className="font-body text-body-sm text-success">
                  All core portfolio sections and contact links are populated.
                </li>
              )}
            </ul>
          </article>

          <article className="bg-surface border border-border rounded p-5 flex flex-col gap-3 h-full">
            <header className="flex items-center justify-between pb-2 border-b border-border-subtle">
              <h2 className="font-title text-title-md text-on-surface">
                Actionable recommendations
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("create")}
                className="font-label text-label-sm text-secondary hover:underline"
              >
                Apply in Editor
              </button>
            </header>
            <ol className="flex flex-col gap-3">
              {analysis.recommendations.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-mono-sm text-secondary shrink-0 mt-0.5">
                    {idx + 1}.
                  </span>
                  <p className="font-body text-body-sm text-on-surface">{item}</p>
                </li>
              ))}
            </ol>
          </article>
        </section>

        {/* Resume Critique & Line-by-Line Improvements */}
        <section className="bg-surface border border-border rounded p-5 flex flex-col gap-4">
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
            <div>
              <h2 className="font-title text-title-md text-on-surface">
                Resume Critique &amp; Improvements
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                {resumeMeta?.filename ? (
                  <>
                    Parsed from{" "}
                    <span className="font-mono text-mono-sm text-on-surface">
                      {resumeMeta.filename}
                    </span>{" "}
                    ·{" "}
                  </>
                ) : null}
                Section completeness {analysis.completeness}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change shrink-0"
            >
              Update Inputs
            </button>
          </header>

          {analysis.critiques.length > 0 ? (
            <div className="divide-y divide-border-subtle">
              {analysis.critiques.map((c, idx) => (
                <div
                  key={idx}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1">
                    <span
                      className={`font-label text-label-sm ${
                        c.severity === "error" ? "text-error" : "text-warning"
                      }`}
                    >
                      {c.label}
                    </span>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {c.current}
                    </p>
                    <p className="font-body text-body-sm text-on-surface">
                      {c.suggested}
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm text-secondary shrink-0">
                    {c.impact}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-muted">
              Your experience entries and project links meet baseline completeness criteria. Proceed to preview and export your portfolio.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
