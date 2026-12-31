import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Folders,
  Plus,
} from "lucide-react";
import {
  TEMPLATE_LABELS,
  analyzePortfolioReadiness,
  formatArcadeDate,
  getInitials,
} from "../utils/readiness";

export default function OverviewPage({
  portfolio,
  theme,
  builds,
  profile,
  user,
  supabaseEnabled,
  onOpenAuth,
  onSignOut,
  onNavigate,
  onCreateNew,
  onSelectBuild,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const activePortfolio = portfolio || builds[0]?.portfolio || null;
  const analysis = analyzePortfolioReadiness(activePortfolio);
  const latestBuild = builds[0] || null;
  const displayScore = latestBuild ? latestBuild.score : analysis.score;
  const completeness = activePortfolio ? analysis.completeness : 0;
  const missingCount = activePortfolio ? Math.max(0, 6 - analysis.extractedSections) : 0;

  const displayName = profile?.name?.trim() || "Workspace User";
  const initials = getInitials(displayName);
  const recentBuilds = builds.slice(0, 5);

  const scoreTierBadge =
    displayScore >= 80
      ? { label: "Strong", cls: "bg-success-container text-on-success-container border-success", dot: "bg-success" }
      : displayScore >= 60
      ? { label: "Developing", cls: "bg-warning-container text-on-warning-container border-warning", dot: "bg-warning" }
      : { label: activePortfolio ? "Draft" : "No Data", cls: "bg-surface-elevated text-on-surface-muted border-border", dot: "bg-on-surface-muted" };

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[1120px] mx-auto flex flex-col gap-section">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-on-background">
              Build something worth showing.
            </h1>
            <p className="font-body text-body-md text-on-surface-muted max-w-prose">
              Structure your engineering background, diagnose career readiness gaps, and generate a clean portfolio website.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change"
            >
              <Plus className="w-[18px] h-[18px]" />
              <span className="font-label text-label-lg">Create New Portfolio</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Account menu"
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-sm bg-surface border border-border text-on-surface hover:bg-surface-elevated transition-colors duration-state-change"
              >
                <span className="w-6 h-6 rounded-full bg-primary text-on-primary inline-flex items-center justify-center font-label text-label-sm">
                  {initials}
                </span>
                <ChevronDown className="w-4 h-4 text-on-surface-muted" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-surface-elevated border border-border rounded py-1 z-20">
                  <div className="px-3 py-2 border-b border-border-subtle">
                    <p className="font-label text-label-lg text-on-surface truncate">{displayName}</p>
                    <p className="font-body text-label-sm text-on-surface-muted truncate">
                      {user ? user.email : "Guest Mode (Local)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate("settings");
                    }}
                    className="w-full text-left block px-3 py-2 font-body text-body-sm text-on-surface hover:bg-surface"
                  >
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate("history");
                    }}
                    className="w-full text-left block px-3 py-2 font-body text-body-sm text-on-surface hover:bg-surface"
                  >
                    Export History
                  </button>
                  {supabaseEnabled && (
                    <div className="border-t border-border-subtle mt-1 pt-1">
                      {user ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onSignOut();
                          }}
                          className="w-full text-left block px-3 py-2 font-body text-body-sm text-secondary hover:bg-surface"
                        >
                          Sign Out
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenAuth();
                          }}
                          className="w-full text-left block px-3 py-2 font-body text-body-sm text-secondary hover:bg-surface"
                        >
                          Sign In / Sync Account
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Compact Metric Strip */}
        <section aria-label="Workspace summary" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <article className="bg-surface border border-border rounded p-4 flex flex-col justify-between gap-2 h-full">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-label text-label-lg text-on-surface-muted">
                Total portfolios generated
              </h2>
              <Folders className="w-[18px] h-[18px] text-on-surface-muted" />
            </header>
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {builds.length}
              </p>
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {portfolio ? "1 active draft" : "No active draft"}
              </span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded p-4 flex flex-col justify-between gap-2 h-full">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-label text-label-lg text-on-surface-muted">
                Latest readiness score
              </h2>
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs border ${scoreTierBadge.cls}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${scoreTierBadge.dot}`} aria-hidden="true" />
                <span className="font-label text-label-sm">{scoreTierBadge.label}</span>
              </span>
            </header>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <p className="font-headline text-headline-lg text-secondary tabular-nums">
                  {activePortfolio ? displayScore : "--"}
                </p>
                <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                  / 100
                </span>
              </div>
              <span className="font-label text-label-sm text-success tabular-nums">
                {activePortfolio ? `${analysis.extractedSections} / 6 sections` : "Run analysis"}
              </span>
            </div>
          </article>

          <article className="bg-surface border border-border rounded p-4 flex flex-col justify-between gap-2 h-full">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-label text-label-lg text-on-surface-muted">
                Profile completeness
              </h2>
              <FileCheck2 className="w-[18px] h-[18px] text-on-surface-muted" />
            </header>
            <div className="flex items-center justify-between gap-2">
              <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                {completeness}%
              </p>
              <span
                className={`font-label text-label-sm tabular-nums ${
                  missingCount === 0 && activePortfolio ? "text-success" : "text-warning"
                }`}
              >
                {activePortfolio
                  ? missingCount === 0
                    ? "All sections populated"
                    : `${missingCount} section${missingCount > 1 ? "s" : ""} incomplete`
                  : "Upload resume or fill form"}
              </span>
            </div>
          </article>
        </section>

        {/* Primary Workspace Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Recently Generated Portfolios */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-background">
                Recently generated portfolios
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="font-label text-label-sm text-secondary hover:underline"
              >
                View all
              </button>
            </div>

            {recentBuilds.length > 0 ? (
              <div className="bg-surface border border-border rounded overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted">
                      <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                        Portfolio
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                        Updated
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                        Score
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {recentBuilds.map((build) => {
                      const scoreCls =
                        build.score >= 85
                          ? "text-success"
                          : build.score >= 70
                          ? "text-secondary"
                          : "text-warning";
                      return (
                        <tr
                          key={build.id}
                          className="hover:bg-surface-elevated transition-colors duration-state-change"
                        >
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-body text-body-md text-on-surface">
                                {build.title}
                              </span>
                              <span className="font-body text-label-sm text-on-surface-muted">
                                {TEMPLATE_LABELS[build.theme?.template] || "Minimalist Dark"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {formatArcadeDate(build.updatedAt)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`font-mono text-mono-sm tabular-nums ${scoreCls}`}>
                              {build.score} / 100
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onSelectBuild(build)}
                              className="px-2.5 py-1 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                            >
                              Preview
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-surface border border-border rounded p-8 flex flex-col items-start gap-3">
                <h3 className="font-title text-title-md text-on-surface">
                  {portfolio ? "Active draft ready to preview" : "No saved portfolio builds yet"}
                </h3>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {portfolio
                    ? `Continue editing "${portfolio.name || "Untitled Portfolio"}" or open the live preview to save and export a build.`
                    : "Upload a PDF, DOCX, or TXT resume—or enter a rough summary—in the Create Portfolio workspace to generate your first site."}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(portfolio ? "preview" : "create")}
                    className="px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm transition-colors duration-state-change"
                  >
                    {portfolio ? "Open Live Preview" : "Start in Workspace"}
                  </button>
                  {portfolio && (
                    <button
                      type="button"
                      onClick={() => onNavigate("create")}
                      className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-on-surface hover:border-secondary font-label text-label-sm transition-colors duration-state-change"
                    >
                      Edit Inputs
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Recent Analysis Panel */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-background">
                Recent analysis
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("analysis")}
                className="font-label text-label-sm text-secondary hover:underline"
              >
                Full report
              </button>
            </div>

            <article className="bg-surface border border-border rounded p-5 flex flex-col gap-4">
              <header className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-title text-title-md text-on-surface">
                    {activePortfolio?.name?.trim() || "Workspace Draft"}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {activePortfolio
                      ? `${TEMPLATE_LABELS[theme?.template] || "Minimalist Dark"} · ${formatArcadeDate(latestBuild?.updatedAt || new Date())}`
                      : "Waiting for profile input"}
                  </p>
                </div>
                <span className="font-mono text-mono-sm text-secondary tabular-nums">
                  {activePortfolio ? `${analysis.score} / 100` : "-- / 100"}
                </span>
              </header>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-background border border-border-subtle overflow-hidden">
                <div
                  className="h-full bg-secondary rounded-full transition-all duration-surface-enter"
                  style={{ width: `${activePortfolio ? analysis.score : 0}%` }}
                />
              </div>

              <div className="flex flex-col gap-3 pt-1">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-[18px] h-[18px] text-success shrink-0 mt-0.5" />
                  <div>
                    <p className="font-label text-label-sm text-on-surface">
                      {activePortfolio ? "Primary strength" : "Resume & summary import"}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {activePortfolio
                        ? analysis.strengths[0]
                        : "Upload a resume or paste a rough summary to auto-populate all 6 sections."}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-[18px] h-[18px] text-warning shrink-0 mt-0.5" />
                  <div>
                    <p className="font-label text-label-sm text-on-surface">
                      {activePortfolio ? "Top improvement target" : "Readiness diagnostics"}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {activePortfolio
                        ? analysis.improvements[0] || analysis.missing[0] || "All core diagnostics look strong."
                        : "Instant scoring across Technical Depth, Project Impact, Experience Clarity, and Link Coverage."}
                    </p>
                  </div>
                </div>
              </div>

              <footer className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => onNavigate("create")}
                  className="px-3 py-1.5 rounded-sm bg-surface-elevated text-on-surface border border-border hover:bg-border transition-colors duration-state-change"
                >
                  <span className="font-label text-label-sm">Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("analysis")}
                  className="px-3 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change"
                >
                  <span className="font-label text-label-sm">Inspect Report</span>
                </button>
              </footer>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}
