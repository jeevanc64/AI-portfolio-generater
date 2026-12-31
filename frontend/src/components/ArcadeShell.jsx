import { useState } from "react";
import {
  BarChart3,
  FilePlus2,
  Globe,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { getInitials } from "../utils/readiness";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "create", label: "Create Portfolio", icon: FilePlus2 },
  { id: "preview", label: "My Portfolios", icon: Globe },
  { id: "analysis", label: "Analysis History", icon: BarChart3 },
  { id: "history", label: "Portfolio History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

function ArcadeMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="#E47C82" strokeWidth="1.75" />
      <path d="M7 16L12 7L17 16H14.5L12 11.2L9.5 16H7Z" fill="#F5F1F2" />
    </svg>
  );
}

export default function ArcadeShell({
  activePage,
  onNavigate,
  profile,
  user,
  supabaseEnabled,
  onOpenAuth,
  onSignOut,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = profile?.name?.trim() || (user ? user.email?.split("@")[0] : "Guest User");
  const displayEmail = user?.email || profile?.email?.trim() || "Guest Mode · Local Storage";
  const initials = getInitials(displayName);

  const handleNav = (id) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background">
      {/* Mobile Top Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-sidebar border-b border-border">
        <button
          type="button"
          onClick={() => handleNav("overview")}
          className="flex items-center gap-2.5 text-left"
        >
          <ArcadeMark size={20} />
          <span className="font-headline text-title-md text-on-sidebar tracking-tight">
            THE ARCADE
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
          className="p-1.5 rounded-sm bg-surface border border-border text-on-surface"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Fixed Left Sidebar */}
      <aside
        className={`${
          mobileOpen ? "flex" : "hidden"
        } lg:flex lg:w-[240px] lg:shrink-0 lg:min-h-screen bg-sidebar border-b lg:border-b-0 lg:border-r border-border flex-col justify-between p-4`}
      >
        <div className="flex flex-col gap-6">
          <button
            type="button"
            onClick={() => handleNav("overview")}
            className="hidden lg:flex items-center gap-2.5 px-2 pt-1 text-left"
          >
            <ArcadeMark size={22} />
            <span className="font-headline text-title-md text-on-sidebar tracking-tight">
              THE ARCADE
            </span>
          </button>

          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-left transition-colors duration-state-change ease-state-change ${
                    isActive
                      ? "bg-surface border border-border text-on-surface"
                      : "border border-transparent text-on-surface-muted hover:text-on-surface hover:bg-surface"
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? "text-secondary" : ""
                    }`}
                  />
                  <span className="font-label text-label-lg">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Auth Footer */}
        <div className="pt-4 mt-6 lg:mt-0 border-t border-border-subtle flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleNav("settings")}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-sm hover:bg-surface transition-colors duration-state-change text-left"
          >
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
              <span className="font-label text-label-sm">{initials}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-lg text-on-sidebar truncate">
                {displayName}
              </p>
              <p className="font-body text-label-sm text-on-surface-muted truncate">
                {displayEmail}
              </p>
            </div>
          </button>

          {supabaseEnabled &&
            (user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-sm bg-surface border border-border text-label-sm text-on-surface-muted hover:text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-sm bg-surface border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                <LogIn className="w-3.5 h-3.5 text-secondary" />
                <span>Sign In to Sync</span>
              </button>
            ))}
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">{children}</div>
    </div>
  );
}
