import { useEffect, useState } from "react";
import { getInitials } from "../utils/readiness";

export default function SettingsPage({
  settings,
  onSaveSettings,
  buildsCount,
  onClearAll,
  user,
  supabaseEnabled,
  onOpenAuth,
}) {
  const [name, setName] = useState(settings.name || "");
  const [email, setEmail] = useState(settings.email || "");
  const [autoDiagnostics, setAutoDiagnostics] = useState(
    settings.autoDiagnostics ?? true
  );
  const [semanticLandmarks, setSemanticLandmarks] = useState(
    settings.semanticLandmarks ?? true
  );
  const [defaultTemplate, setDefaultTemplate] = useState(
    settings.defaultTemplate || "minimalist"
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setName(settings.name || "");
    setEmail(settings.email || "");
    setAutoDiagnostics(settings.autoDiagnostics ?? true);
    setSemanticLandmarks(settings.semanticLandmarks ?? true);
    setDefaultTemplate(settings.defaultTemplate || "minimalist");
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const ok = await onSaveSettings({
        name: name.trim(),
        email: email.trim(),
        autoDiagnostics,
        semanticLandmarks,
        defaultTemplate,
      });
      if (ok !== false) {
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const initials = getInitials(name || (user ? user.email?.split("@")[0] : "Guest User"));

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[820px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="pb-5 border-b border-border flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-on-background">Settings</h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Manage your account identity, default portfolio generation rules, and workspace data.
            </p>
          </div>
          {savedToast && (
            <span
              role="status"
              className="px-3 py-1.5 rounded-xs bg-success-container text-on-success-container border border-success font-label text-label-sm shrink-0"
            >
              Changes saved
            </span>
          )}
        </header>

        {/* Sync Status Banner */}
        {supabaseEnabled && (
          <section className="bg-surface border border-border rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-lg text-on-surface">
                {user ? "Cloud Sync Active" : "Guest Mode (Local Storage)"}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                {user
                  ? `Signed in as ${user.email}. Portfolio builds and preferences sync to Supabase.`
                  : "Sign in to persist your portfolio builds and settings across devices."}
              </span>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm shrink-0 transition-colors duration-state-change"
              >
                Sign In / Create Account
              </button>
            )}
          </section>
        )}

        {/* Account Identity Section */}
        <section className="bg-surface border border-border rounded p-6 flex flex-col gap-5">
          <div className="flex items-center gap-4 pb-4 border-b border-border-subtle">
            <div className="w-12 h-12 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0">
              {initials}
            </div>
            <div>
              <h2 className="font-title text-title-md text-on-surface">
                Account &amp; Profile Identity
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Default contact details pre-filled into new portfolio builds.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-on-surface">Full name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maya Chen"
                className="w-full px-3 py-2 rounded-sm bg-background border border-border text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-on-surface">Primary email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-sm bg-background border border-border text-body-md text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg transition-colors duration-state-change"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </section>

        {/* Generation Preferences */}
        <section className="bg-surface border border-border rounded p-6 flex flex-col gap-4">
          <div className="pb-3 border-b border-border-subtle">
            <h2 className="font-title text-title-md text-on-surface">
              Portfolio Generation Preferences
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Configure default output format and readiness analysis behavior.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="font-label text-label-lg text-on-surface">
                  Auto-run readiness diagnostics
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Open the Career Readiness Assessment after AI resume extraction.
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoDiagnostics}
                onChange={(e) => setAutoDiagnostics(e.target.checked)}
                className="w-4 h-4 accent-primary rounded-xs bg-background border-border"
              />
            </label>

            <label className="flex items-center justify-between gap-4 pt-3 border-t border-border-subtle cursor-pointer">
              <div>
                <p className="font-label text-label-lg text-on-surface">
                  Include semantic HTML5 landmarks
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Emit accessible landmarks and clean stylesheets in exported ZIP archives.
                </p>
              </div>
              <input
                type="checkbox"
                checked={semanticLandmarks}
                onChange={(e) => setSemanticLandmarks(e.target.checked)}
                className="w-4 h-4 accent-primary rounded-xs bg-background border-border"
              />
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border-subtle">
              <div>
                <p className="font-label text-label-lg text-on-surface">
                  Default portfolio template
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Applied when creating a new build.
                </p>
              </div>
              <select
                value={defaultTemplate}
                onChange={(e) => setDefaultTemplate(e.target.value)}
                className="px-3 py-2 rounded-sm bg-background border border-border text-body-sm text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
              >
                <option value="minimalist">Minimalist Dark</option>
                <option value="creative">Editorial Grid</option>
                <option value="developer">Developer Mono</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 rounded-sm bg-surface-elevated border border-border hover:border-secondary disabled:opacity-60 font-label text-label-lg text-on-surface transition-colors duration-state-change"
            >
              {isSaving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="bg-surface border border-error rounded p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-md text-error">Danger Zone</h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Permanently delete all generated portfolios and active draft data from this workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2 rounded-sm bg-error-container text-on-error-container border border-error hover:bg-error hover:text-on-error font-label text-label-lg shrink-0 transition-colors duration-state-change"
          >
            Clear All Portfolios
          </button>
        </section>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-surface border border-border rounded p-6 flex flex-col gap-4">
            <h2 id="confirm-title" className="font-headline text-headline-md text-on-surface">
              Clear all portfolio history?
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              All {buildsCount} stored portfolio build{buildsCount === 1 ? "" : "s"} and your current draft will be permanently removed.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onClearAll();
                  setConfirmOpen(false);
                }}
                className="px-3.5 py-2 rounded-sm bg-error-container text-on-error-container border border-error hover:bg-error hover:text-on-error text-label-lg"
              >
                Confirm Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
