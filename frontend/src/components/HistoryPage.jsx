import { useState } from "react";
import { AlertTriangle, FolderX, Plus, Search, Trash2 } from "lucide-react";
import { TEMPLATE_LABELS, formatArcadeDate } from "../utils/readiness";

export default function HistoryPage({
  builds,
  isCloudSynced = false,
  onPreviewBuild,
  onDownloadBuild,
  onDeleteBuild,
  onCreateNew,
}) {
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredBuilds = builds.filter((b) => {
    if (!normalizedQuery) return true;
    return (
      b.title.toLowerCase().includes(normalizedQuery) ||
      (TEMPLATE_LABELS[b.theme?.template] || "").toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[1120px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-on-background">
              Portfolio History
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Review, preview, or export previously generated portfolio builds.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-state-change"
            >
              <Plus className="w-[18px] h-[18px]" />
              <span className="font-label text-label-lg">Create New Portfolio</span>
            </button>
          </div>
        </header>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-[18px] h-[18px] text-on-surface-muted absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by portfolio name..."
              className="w-full pl-9 pr-3 py-2 rounded-sm bg-surface border border-border text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              {filteredBuilds.length} build{filteredBuilds.length === 1 ? "" : "s"} stored
            </span>
          </div>
        </div>

        {/* History Table or Empty State */}
        {filteredBuilds.length > 0 ? (
          <div className="bg-surface border border-border rounded overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-muted">
                  <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                    Portfolio name
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                    Creation date
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                    Readiness score
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-sm text-on-surface-muted text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredBuilds.map((build) => {
                  const isReady = build.score >= 75;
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
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="font-label text-label-lg text-on-surface">
                            {build.title}
                          </span>
                          <span className="font-body text-label-sm text-on-surface-muted">
                            {TEMPLATE_LABELS[build.theme?.template] || "Minimalist Dark"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-on-surface-muted tabular-nums">
                        {formatArcadeDate(build.updatedAt)}
                      </td>
                      <td className={`px-4 py-3.5 font-mono text-mono-sm tabular-nums ${scoreCls}`}>
                        {build.score} / 100
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          role="status"
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs border ${
                            isReady
                              ? "bg-success-container text-on-success-container border-success"
                              : "bg-warning-container text-on-warning-container border-warning"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isReady ? "bg-success" : "bg-warning"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-label text-label-sm">
                            {isReady ? "Ready" : "Needs Review"}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onPreviewBuild(build)}
                            className="px-2.5 py-1 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadBuild(build)}
                            className="px-2.5 py-1 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                          >
                            Download
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(build)}
                            aria-label={`Delete ${build.title}`}
                            className="p-1 rounded-sm text-on-surface-muted hover:text-error"
                          >
                            <Trash2 className="w-[18px] h-[18px]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-surface border border-border rounded p-12 flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded bg-surface-elevated border border-border flex items-center justify-center text-on-surface-muted">
              <FolderX className="w-6 h-6" />
            </div>
            <div className="flex flex-col gap-1 max-w-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                {builds.length > 0 ? "No matching portfolios" : "No portfolios generated yet"}
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                {builds.length > 0
                  ? "Adjust your search filter to see stored builds."
                  : "Complete your profile in the Create Portfolio workspace to run readiness diagnostics and save your first build."}
              </p>
            </div>
            {builds.length === 0 && (
              <button
                type="button"
                onClick={onCreateNew}
                className="px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
              >
                Create New Portfolio
              </button>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-surface border border-border rounded p-6 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-[22px] h-[22px] text-error shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <h2 id="delete-modal-title" className="font-headline text-headline-md text-on-surface">
                  Delete portfolio build?
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  This will permanently remove{" "}
                  <span className="text-on-surface font-medium">{deleteTarget.title}</span>{" "}
                  from your {isCloudSynced ? "Supabase account history" : "local history"}. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface hover:bg-border"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteBuild(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-3.5 py-2 rounded-sm bg-error-container text-on-error-container border border-error hover:bg-error hover:text-on-error text-label-lg"
              >
                Delete Portfolio
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
