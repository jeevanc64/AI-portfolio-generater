import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail, User, X } from "lucide-react";
import { supabase } from "../lib/supabase";

const INPUT_CLASS =
  "w-full pl-9 pr-3 py-2 rounded-sm bg-background border border-border text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors duration-state-change";

export default function AuthModal({ isOpen, initialMode = "signin", onClose, hasGuestData }) {
  const [mode, setMode] = useState(initialMode); // "signin" | "signup"
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setError("Supabase is not configured in this environment.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter both your email and password.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setError("");
    setNotice("");
    setLoading(true);

    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) throw signInError;
        onClose();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          onClose();
        } else {
          setNotice(
            "Account created. Check your inbox to confirm your email address, then sign in to sync your workspace."
          );
        }
      }
    } catch (err) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-surface border border-border rounded p-6 flex flex-col gap-5">
        <header className="flex items-start justify-between gap-3 pb-4 border-b border-border-subtle">
          <div className="flex flex-col gap-1">
            <h2 id="auth-modal-title" className="font-headline text-headline-md text-on-surface">
              {mode === "signin" ? "Sign In to THE ARCADE" : "Create Account"}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              {hasGuestData
                ? "Your current guest builds, draft, and settings will migrate automatically."
                : "Sync portfolio builds and workspace preferences across sessions."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 rounded-sm bg-surface-elevated border border-border text-on-surface-muted hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-sm bg-background border border-border">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError("");
              setNotice("");
            }}
            className={`py-1.5 rounded-xs font-label text-label-sm transition-colors duration-state-change ${
              mode === "signin"
                ? "bg-surface-elevated text-on-surface border border-border"
                : "text-on-surface-muted hover:text-on-surface"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
              setNotice("");
            }}
            className={`py-1.5 rounded-xs font-label text-label-sm transition-colors duration-state-change ${
              mode === "signup"
                ? "bg-surface-elevated text-on-surface border border-border"
                : "text-on-surface-muted hover:text-on-surface"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === "signup" && (
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-on-surface">
                Full name <span className="text-on-surface-muted">(Optional)</span>
              </span>
              <div className="relative flex items-center">
                <User className="w-[18px] h-[18px] text-on-surface-muted absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Maya Chen"
                  className={INPUT_CLASS}
                />
              </div>
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-on-surface">Email</span>
            <div className="relative flex items-center">
              <Mail className="w-[18px] h-[18px] text-on-surface-muted absolute left-3 pointer-events-none" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={INPUT_CLASS}
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-on-surface">Password</span>
            <div className="relative flex items-center">
              <Lock className="w-[18px] h-[18px] text-on-surface-muted absolute left-3 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className={INPUT_CLASS}
              />
            </div>
          </label>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-sm bg-error-container border border-error text-on-error-container text-body-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2 p-3 rounded-sm bg-success-container border border-success text-on-success-container text-body-sm"
            >
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface hover:bg-border"
            >
              Continue as Guest
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 font-label text-label-lg transition-colors duration-state-change"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
