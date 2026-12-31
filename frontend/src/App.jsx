import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { exportPortfolioZip, generatePortfolio } from "./api/client";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import {
  BUILDS_STORAGE_KEY,
  DEFAULT_THEME,
  DRAFT_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  clearAllUserPortfolios,
  clearGuestDraftAndBuilds,
  deletePortfolioBuild,
  hasPortfolioContent,
  insertPortfolioBuild,
  loadGuestState,
  safeWriteJson,
  syncAndMigrateOnSignIn,
  upsertDraft,
  upsertWorkspaceSettings,
} from "./services/workspaceStorage";
import ArcadeShell from "./components/ArcadeShell";
import AuthModal from "./components/AuthModal";
import OverviewPage from "./components/OverviewPage";
import CreatePortfolioPage from "./components/CreatePortfolioPage";
import AnalysisResultsPage from "./components/AnalysisResultsPage";
import PreviewWorkspacePage from "./components/PreviewWorkspacePage";
import HistoryPage from "./components/HistoryPage";
import SettingsPage from "./components/SettingsPage";
import { EMPTY_PORTFOLIO, analyzePortfolioReadiness } from "./utils/readiness";

export default function App() {
  const [initialGuest] = useState(() => loadGuestState());

  const [user, setUser] = useState(null);
  const [isAuthSyncing, setIsAuthSyncing] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState("");

  const [settings, setSettings] = useState(() => initialGuest.settings);
  const [portfolio, setPortfolio] = useState(() => initialGuest.portfolio);
  const [theme, setTheme] = useState(() => initialGuest.theme);
  const [builds, setBuilds] = useState(() => initialGuest.builds);

  const [activePage, setActivePage] = useState("overview");
  const [resumeMeta, setResumeMeta] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");

  const syncedUserIdRef = useRef(null);
  const syncInFlightRef = useRef(null);
  const draftTimerRef = useRef(null);

  const hydrateAuthenticatedUser = useCallback(async (authUser) => {
    if (!authUser) return;
    if (syncedUserIdRef.current === authUser.id) return;
    if (syncInFlightRef.current === authUser.id) return;

    syncInFlightRef.current = authUser.id;
    setIsAuthSyncing(true);
    setError("");

    try {
      const synced = await syncAndMigrateOnSignIn(authUser);
      syncedUserIdRef.current = authUser.id;
      setUser(authUser);
      setSettings(synced.settings);
      setBuilds(synced.builds);
      setPortfolio(synced.portfolio);
      setTheme(synced.theme);

      if (synced.migrated) {
        const countLabel =
          synced.migratedBuildsCount > 0
            ? `${synced.migratedBuildsCount} guest build${synced.migratedBuildsCount === 1 ? "" : "s"}`
            : "your guest draft";
        setSyncNotice(`Signed in and migrated ${countLabel} to your Supabase account.`);
      }
    } catch (err) {
      setError(err?.message || "Failed to sync workspace with Supabase.");
    } finally {
      syncInFlightRef.current = null;
      setIsAuthSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return;
        if (session?.user) {
          hydrateAuthenticatedUser(session.user);
        }
      })
      .catch(() => {
        // Stay in guest mode if session check fails
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session?.user) {
        hydrateAuthenticatedUser(session.user);
      } else if (event === "SIGNED_OUT") {
        if (draftTimerRef.current) {
          clearTimeout(draftTimerRef.current);
          draftTimerRef.current = null;
        }
        syncedUserIdRef.current = null;
        syncInFlightRef.current = null;
        setUser(null);
        setSyncNotice("");
        setResumeMeta(null);
        const guest = loadGuestState();
        setSettings(guest.settings);
        setBuilds(guest.builds);
        setPortfolio(guest.portfolio);
        setTheme(guest.theme);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [hydrateAuthenticatedUser]);

  // Persist active draft: Supabase (debounced) when signed in, localStorage when guest
  useEffect(() => {
    if (isAuthSyncing) return undefined;

    if (!user) {
      if (portfolio) {
        safeWriteJson(DRAFT_STORAGE_KEY, { portfolio, theme });
      }
      return undefined;
    }

    if (!portfolio || syncedUserIdRef.current !== user.id) return undefined;

    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      upsertDraft(user.id, portfolio, theme).catch(() => {
        // Keep in-memory state intact if background draft save fails
      });
    }, 800);

    return () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
    };
  }, [portfolio, theme, user, isAuthSyncing]);

  // Persist guest builds & settings in localStorage only when in guest mode
  useEffect(() => {
    if (!user && !isAuthSyncing) {
      safeWriteJson(BUILDS_STORAGE_KEY, builds);
    }
  }, [builds, user, isAuthSyncing]);

  useEffect(() => {
    if (!user && !isAuthSyncing) {
      safeWriteJson(SETTINGS_STORAGE_KEY, settings);
    }
  }, [settings, user, isAuthSyncing]);

  const saveBuildSnapshot = async (
    targetPortfolio,
    targetTheme,
    explicitResumeFilename = null
  ) => {
    if (!targetPortfolio) return;
    const analysis = analyzePortfolioReadiness(targetPortfolio);
    const title = targetPortfolio.name?.trim()
      ? `${targetPortfolio.name.trim()} Portfolio`
      : "Untitled Portfolio";

    const localEntry = {
      id: `build-${Date.now()}`,
      clientBuildId: `build-${Date.now()}`,
      title,
      updatedAt: new Date().toISOString(),
      score: analysis.score,
      portfolio: JSON.parse(JSON.stringify(targetPortfolio)),
      theme: { ...targetTheme },
      resumeFilename: explicitResumeFilename || resumeMeta?.filename || null,
    };

    if (!user) {
      setBuilds((prev) => [localEntry, ...prev].slice(0, 20));
      return;
    }

    try {
      const saved = await insertPortfolioBuild(user.id, localEntry);
      setBuilds((prev) => [saved, ...prev].slice(0, 50));
    } catch (err) {
      setError(err?.message || "Failed to save portfolio build to Supabase.");
    }
  };

  const handleGenerate = async ({ resumeFile, summaryText }) => {
    setError("");
    setIsGenerating(true);
    try {
      const data = await generatePortfolio({ resumeFile, summaryText });
      setPortfolio(data);
      const nextResumeName = resumeFile ? resumeFile.name : null;
      if (resumeFile) {
        setResumeMeta({
          filename: resumeFile.name,
          sizeKb: Math.max(1, Math.round(resumeFile.size / 1024)),
        });
      } else {
        setResumeMeta(null);
      }
      await saveBuildSnapshot(data, theme, nextResumeName);
      if (settings.autoDiagnostics) {
        setActivePage("analysis");
      }
    } catch (err) {
      setError(err.message || "Failed to generate portfolio.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = async (targetPortfolio = portfolio, targetTheme = theme) => {
    if (!targetPortfolio) return;
    setError("");
    setIsExporting(true);
    try {
      await exportPortfolioZip(targetPortfolio, targetTheme);
    } catch (err) {
      setError(err.message || "Failed to export portfolio.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleCreateNew = () => {
    setError("");
    setResumeMeta(null);
    setPortfolio({
      ...EMPTY_PORTFOLIO,
      name: settings.name || "",
      email: settings.email || "",
    });
    setTheme({
      ...DEFAULT_THEME,
      template: settings.defaultTemplate || DEFAULT_THEME.template,
      dark_mode:
        settings.defaultTemplate === "developer" ? true : DEFAULT_THEME.dark_mode,
    });
    setActivePage("create");
  };

  const handleSelectBuild = (build) => {
    setPortfolio(JSON.parse(JSON.stringify(build.portfolio)));
    setTheme({ ...DEFAULT_THEME, ...(build.theme || {}) });
    setActivePage("preview");
  };

  const handleDeleteBuild = async (id) => {
    if (!user) {
      setBuilds((prev) => prev.filter((b) => b.id !== id));
      return;
    }

    try {
      await deletePortfolioBuild(user.id, id);
      setBuilds((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete portfolio build.");
    }
  };

  const handleSaveSettings = async (next) => {
    if (!user) {
      setSettings(next);
      setTheme((prev) => ({
        ...prev,
        template: next.defaultTemplate || prev.template,
      }));
      return true;
    }

    try {
      const saved = await upsertWorkspaceSettings(user.id, next);
      setSettings(saved);
      setTheme((prev) => ({
        ...prev,
        template: saved.defaultTemplate || prev.template,
      }));
      return true;
    } catch (err) {
      setError(err?.message || "Failed to save workspace settings.");
      return false;
    }
  };

  const handleClearAll = async () => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }

    if (user) {
      try {
        await clearAllUserPortfolios(user.id);
      } catch (err) {
        setError(err?.message || "Failed to clear portfolio history.");
        return;
      }
    } else {
      clearGuestDraftAndBuilds();
    }

    setBuilds([]);
    setResumeMeta(null);
    setPortfolio({
      ...EMPTY_PORTFOLIO,
      name: settings.name || "",
      email: settings.email || "",
    });
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setError("");
    try {
      await supabase.auth.signOut();
    } catch (err) {
      setError(err?.message || "Failed to sign out.");
    }
  };

  const hasContent = hasPortfolioContent(portfolio);

  const shellProfile = {
    name: settings.name || portfolio?.name || "",
    email: settings.email || portfolio?.email || user?.email || "",
  };

  return (
    <ArcadeShell
      activePage={activePage}
      onNavigate={(page) => {
        setError("");
        setActivePage(page);
      }}
      profile={shellProfile}
      user={user}
      supabaseEnabled={isSupabaseConfigured}
      onOpenAuth={() => setAuthModalOpen(true)}
      onSignOut={handleSignOut}
    >
      {syncNotice && (
        <div
          role="status"
          className="bg-success-container border-b border-success px-6 py-2.5 flex items-center justify-between gap-3 text-body-sm text-on-success-container shrink-0"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{syncNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncNotice("")}
            aria-label="Dismiss notice"
            className="p-1 rounded-xs hover:bg-success/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-error-container border-b border-error px-6 py-2.5 flex items-center justify-between gap-3 text-body-sm text-on-error-container shrink-0"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="p-1 rounded-xs hover:bg-error/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activePage === "overview" && (
        <OverviewPage
          portfolio={hasContent ? portfolio : null}
          theme={theme}
          builds={builds}
          profile={shellProfile}
          user={user}
          supabaseEnabled={isSupabaseConfigured}
          onOpenAuth={() => setAuthModalOpen(true)}
          onSignOut={handleSignOut}
          onNavigate={setActivePage}
          onCreateNew={handleCreateNew}
          onSelectBuild={handleSelectBuild}
        />
      )}

      {activePage === "create" && (
        <CreatePortfolioPage
          portfolio={portfolio}
          setPortfolio={setPortfolio}
          onGenerate={handleGenerate}
          isGenerating={isGenerating}
          error={error}
          onClearError={() => setError("")}
          resumeMeta={resumeMeta}
          onAnalyze={() => setActivePage("analysis")}
          onNavigate={setActivePage}
        />
      )}

      {activePage === "analysis" && (
        <AnalysisResultsPage
          portfolio={hasContent ? portfolio : null}
          resumeMeta={resumeMeta}
          onNavigate={setActivePage}
          onGeneratePreview={async () => {
            if (hasContent) await saveBuildSnapshot(portfolio, theme);
            setActivePage("preview");
          }}
        />
      )}

      {activePage === "preview" && (
        <PreviewWorkspacePage
          portfolio={hasContent ? portfolio : null}
          setPortfolio={setPortfolio}
          theme={theme}
          setTheme={setTheme}
          isExporting={isExporting}
          onExport={() => handleExport(portfolio, theme)}
          onSaveBuild={saveBuildSnapshot}
          onNavigate={setActivePage}
        />
      )}

      {activePage === "history" && (
        <HistoryPage
          builds={builds}
          isCloudSynced={Boolean(user)}
          onPreviewBuild={handleSelectBuild}
          onDownloadBuild={(build) => handleExport(build.portfolio, build.theme)}
          onDeleteBuild={handleDeleteBuild}
          onCreateNew={handleCreateNew}
        />
      )}

      {activePage === "settings" && (
        <SettingsPage
          settings={settings}
          onSaveSettings={handleSaveSettings}
          buildsCount={builds.length}
          onClearAll={handleClearAll}
          user={user}
          supabaseEnabled={isSupabaseConfigured}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        hasGuestData={builds.length > 0 || hasContent}
      />
    </ArcadeShell>
  );
}
