import { supabase } from "../lib/supabase";
import { EMPTY_PORTFOLIO, analyzePortfolioReadiness } from "../utils/readiness";

export const DRAFT_STORAGE_KEY = "ai_portfolio_draft_v1";
export const BUILDS_STORAGE_KEY = "the_arcade_builds_v1";
export const SETTINGS_STORAGE_KEY = "the_arcade_settings_v1";

export const DEFAULT_THEME = {
  template: "minimalist",
  primary_color: "#8F2948",
  font_family: "Inter",
  dark_mode: true,
};

export const DEFAULT_SETTINGS = {
  name: "",
  email: "",
  autoDiagnostics: true,
  semanticLandmarks: true,
  defaultTemplate: "minimalist",
};

export function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function safeRemoveKey(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function hasPortfolioContent(portfolio) {
  return Boolean(
    portfolio &&
      (portfolio.name?.trim() ||
        portfolio.tagline?.trim() ||
        portfolio.bio?.trim() ||
        (portfolio.skills || []).length > 0 ||
        (portfolio.projects || []).length > 0 ||
        (portfolio.experience || []).length > 0 ||
        (portfolio.education || []).length > 0)
  );
}

export function loadGuestState() {
  const storedSettings = safeReadJson(SETTINGS_STORAGE_KEY, null);
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(storedSettings && typeof storedSettings === "object" ? storedSettings : {}),
  };

  const draft = safeReadJson(DRAFT_STORAGE_KEY, null);
  const portfolio =
    draft?.portfolio && typeof draft.portfolio === "object"
      ? draft.portfolio
      : {
          ...EMPTY_PORTFOLIO,
          name: settings.name || "",
          email: settings.email || "",
        };

  const theme = {
    ...DEFAULT_THEME,
    template: settings.defaultTemplate || DEFAULT_THEME.template,
    dark_mode:
      settings.defaultTemplate === "developer" ? true : DEFAULT_THEME.dark_mode,
    ...(draft?.theme && typeof draft.theme === "object" ? draft.theme : {}),
  };

  const rawBuilds = safeReadJson(BUILDS_STORAGE_KEY, []);
  const builds = Array.isArray(rawBuilds) ? rawBuilds : [];

  return { settings, portfolio, theme, builds };
}

export function clearGuestDraftAndBuilds() {
  safeRemoveKey(DRAFT_STORAGE_KEY);
  safeRemoveKey(BUILDS_STORAGE_KEY);
}

function mapSettingsRowToClient(row, user) {
  if (!row) {
    return {
      ...DEFAULT_SETTINGS,
      name: user?.user_metadata?.full_name || "",
      email: user?.email || "",
    };
  }
  return {
    name: row.full_name || "",
    email: row.primary_email || user?.email || "",
    autoDiagnostics: row.auto_diagnostics ?? true,
    semanticLandmarks: row.semantic_landmarks ?? true,
    defaultTemplate: row.default_template || "minimalist",
  };
}

function mapPortfolioRowToBuild(row) {
  return {
    id: row.id,
    clientBuildId: row.client_build_id || null,
    title: row.title,
    updatedAt: row.updated_at || row.created_at,
    score: row.score,
    portfolio: row.portfolio,
    theme: { ...DEFAULT_THEME, ...(row.theme || {}) },
    resumeFilename: row.resume_filename || null,
  };
}

export async function fetchWorkspaceSettings(user) {
  if (!supabase || !user) return null;
  const { data, error } = await supabase
    .from("workspace_settings")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  return data ? mapSettingsRowToClient(data, user) : null;
}

export async function upsertWorkspaceSettings(userId, settings) {
  if (!supabase || !userId) return settings;
  const payload = {
    user_id: userId,
    full_name: (settings.name || "").trim(),
    primary_email: (settings.email || "").trim(),
    auto_diagnostics: Boolean(settings.autoDiagnostics ?? true),
    semantic_landmarks: Boolean(settings.semanticLandmarks ?? true),
    default_template: settings.defaultTemplate || "minimalist",
  };

  const { data, error } = await supabase
    .from("workspace_settings")
    .upsert(payload, { onConflict: "user_id" })
    .select("*")
    .single();

  if (error) throw error;
  return mapSettingsRowToClient(data, null);
}

export async function fetchPortfolios(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from("portfolios")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return (data || []).map(mapPortfolioRowToBuild);
}

export async function insertPortfolioBuild(userId, build) {
  if (!supabase || !userId) return build;
  const analysis = analyzePortfolioReadiness(build.portfolio);
  const score = typeof build.score === "number" ? build.score : analysis.score;
  const title =
    build.title ||
    (build.portfolio?.name?.trim()
      ? `${build.portfolio.name.trim()} Portfolio`
      : "Untitled Portfolio");

  const { data, error } = await supabase
    .from("portfolios")
    .insert({
      user_id: userId,
      client_build_id: build.clientBuildId || build.id || null,
      title,
      score,
      portfolio: build.portfolio,
      theme: build.theme,
      resume_filename: build.resumeFilename || null,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapPortfolioRowToBuild(data);
}

export async function deletePortfolioBuild(userId, buildId) {
  if (!supabase || !userId) return;
  const { error } = await supabase
    .from("portfolios")
    .delete()
    .eq("id", buildId)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function clearAllUserPortfolios(userId) {
  if (!supabase || !userId) return;
  const [portfoliosRes, draftsRes] = await Promise.all([
    supabase.from("portfolios").delete().eq("user_id", userId),
    supabase.from("portfolio_drafts").delete().eq("user_id", userId),
  ]);
  if (portfoliosRes.error) throw portfoliosRes.error;
  if (draftsRes.error) throw draftsRes.error;
}

export async function fetchDraft(userId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from("portfolio_drafts")
    .select("portfolio, theme, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function upsertDraft(userId, portfolio, theme) {
  if (!supabase || !userId || !portfolio) return;
  const { error } = await supabase.from("portfolio_drafts").upsert(
    {
      user_id: userId,
      portfolio,
      theme,
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}

/**
 * Hydrate an authenticated user's workspace from Supabase and migrate any unsynced
 * guest data from localStorage into their account once.
 */
export async function syncAndMigrateOnSignIn(user) {
  const guestRawSettings = safeReadJson(SETTINGS_STORAGE_KEY, null);
  const guestRawBuilds = safeReadJson(BUILDS_STORAGE_KEY, []);
  const guestDraft = safeReadJson(DRAFT_STORAGE_KEY, null);

  const [remoteSettings, remoteBuilds, remoteDraft] = await Promise.all([
    fetchWorkspaceSettings(user),
    fetchPortfolios(user.id),
    fetchDraft(user.id),
  ]);

  let finalSettings = remoteSettings;
  if (!finalSettings) {
    const initialSettings = {
      ...DEFAULT_SETTINGS,
      ...(guestRawSettings && typeof guestRawSettings === "object"
        ? guestRawSettings
        : {}),
    };
    if (!initialSettings.name && user.user_metadata?.full_name) {
      initialSettings.name = user.user_metadata.full_name;
    }
    if (!initialSettings.email && user.email) {
      initialSettings.email = user.email;
    }
    finalSettings = await upsertWorkspaceSettings(user.id, initialSettings);
  }

  let migratedBuildsCount = 0;
  const guestBuilds = Array.isArray(guestRawBuilds) ? guestRawBuilds : [];
  if (guestBuilds.length > 0) {
    const existingClientIds = new Set(
      remoteBuilds.map((b) => b.clientBuildId).filter(Boolean)
    );
    const toInsert = guestBuilds
      .filter((b) => b && b.portfolio && !existingClientIds.has(b.id))
      .map((b) => ({
        user_id: user.id,
        client_build_id: b.id || `migrated-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: b.title || "Untitled Portfolio",
        score:
          typeof b.score === "number"
            ? b.score
            : analyzePortfolioReadiness(b.portfolio).score,
        portfolio: b.portfolio,
        theme: { ...DEFAULT_THEME, ...(b.theme || {}) },
        resume_filename: b.resumeFilename || null,
      }));

    if (toInsert.length > 0) {
      const { error } = await supabase.from("portfolios").insert(toInsert);
      if (error) throw error;
      migratedBuildsCount = toInsert.length;
    }
  }

  const guestHasDraft = hasPortfolioContent(guestDraft?.portfolio);
  let finalPortfolio;
  let finalTheme;
  let migratedDraft = false;

  if (guestHasDraft) {
    finalPortfolio = guestDraft.portfolio;
    finalTheme = {
      ...DEFAULT_THEME,
      template: finalSettings.defaultTemplate || DEFAULT_THEME.template,
      ...(guestDraft.theme || {}),
    };
    await upsertDraft(user.id, finalPortfolio, finalTheme);
    migratedDraft = true;
  } else if (remoteDraft?.portfolio && hasPortfolioContent(remoteDraft.portfolio)) {
    finalPortfolio = remoteDraft.portfolio;
    finalTheme = {
      ...DEFAULT_THEME,
      template: finalSettings.defaultTemplate || DEFAULT_THEME.template,
      ...(remoteDraft.theme || {}),
    };
  } else {
    finalPortfolio = {
      ...EMPTY_PORTFOLIO,
      name: finalSettings.name || "",
      email: finalSettings.email || "",
    };
    finalTheme = {
      ...DEFAULT_THEME,
      template: finalSettings.defaultTemplate || DEFAULT_THEME.template,
      dark_mode:
        finalSettings.defaultTemplate === "developer"
          ? true
          : DEFAULT_THEME.dark_mode,
    };
  }

  const finalBuilds =
    migratedBuildsCount > 0 ? await fetchPortfolios(user.id) : remoteBuilds;

  // Clear guest localStorage keys once safely persisted in Supabase so signing out stays isolated
  safeRemoveKey(BUILDS_STORAGE_KEY);
  safeRemoveKey(DRAFT_STORAGE_KEY);
  safeRemoveKey(SETTINGS_STORAGE_KEY);

  return {
    settings: finalSettings,
    builds: finalBuilds,
    portfolio: finalPortfolio,
    theme: finalTheme,
    migrated: migratedBuildsCount > 0 || migratedDraft,
    migratedBuildsCount,
  };
}
