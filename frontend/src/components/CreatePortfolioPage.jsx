import { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import CommaSeparatedInput from "./CommaSeparatedInput";
import { sanitizeImageUrl } from "../utils/url";
import { analyzePortfolioReadiness } from "../utils/readiness";

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTENSIONS = [".pdf", ".docx", ".txt"];

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const ALLOWED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"];

const STEPS = [
  { id: 1, label: "1. Personal Info" },
  { id: 2, label: "2. Education" },
  { id: 3, label: "3. Skills" },
  { id: 4, label: "4. Projects" },
  { id: 5, label: "5. Experience" },
  { id: 6, label: "6. Links" },
];

const INPUT_CLASS =
  "w-full px-3 py-2 rounded-sm bg-background border border-border text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors duration-state-change";

const CARD_INPUT_CLASS =
  "w-full px-3 py-2 rounded-sm bg-surface border border-border text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-colors duration-state-change";

export default function CreatePortfolioPage({
  portfolio,
  setPortfolio,
  onGenerate,
  isGenerating,
  error,
  onClearError,
  resumeMeta,
  onAnalyze,
  onNavigate,
}) {
  const [step, setStep] = useState(1);
  const [importMode, setImportMode] = useState("upload"); // "upload" | "summary"
  const [resumeFile, setResumeFile] = useState(null);
  const [summaryText, setSummaryText] = useState("");
  const [localError, setLocalError] = useState("");
  const [stepValidationError, setStepValidationError] = useState("");
  const [imageErrors, setImageErrors] = useState({});

  const analysis = analyzePortfolioReadiness(portfolio);

  const updateField = (field, value) => {
    setPortfolio((prev) => ({ ...prev, [field]: value }));
  };

  const updateSocial = (key, value) => {
    setPortfolio((prev) => ({
      ...prev,
      socials: { ...(prev.socials || {}), [key]: value },
    }));
  };

  const updateListItem = (listKey, idx, field, value) => {
    setPortfolio((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeListItem = (listKey, idx) => {
    setPortfolio((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((_, i) => i !== idx),
    }));
  };

  const moveSection = (index, direction) => {
    const newOrder = [...(portfolio.section_order || [])];
    const target = index + direction;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[index], newOrder[target]] = [newOrder[target], newOrder[index]];
    updateField("section_order", newOrder);
  };

  const addEducation = () => {
    updateField("education", [
      ...(portfolio.education || []),
      {
        id: `edu-${Date.now()}`,
        degree: "",
        institution: "",
        year: "",
      },
    ]);
  };

  const addProject = () => {
    updateField("projects", [
      ...(portfolio.projects || []),
      {
        id: `proj-${Date.now()}`,
        title: "",
        description: "",
        tech_stack: [],
        live_url: "",
        repo_url: "",
        image_url: "",
      },
    ]);
  };

  const addExperience = () => {
    updateField("experience", [
      ...(portfolio.experience || []),
      {
        id: `exp-${Date.now()}`,
        role: "",
        company: "",
        duration: "",
        description: "",
      },
    ]);
  };

  const handleResumeChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setResumeFile(null);
      setLocalError("Unsupported file type. Upload a PDF, DOCX, or TXT resume.");
      return;
    }
    if (file.size === 0) {
      setResumeFile(null);
      setLocalError("The selected resume file is empty.");
      return;
    }
    if (file.size > MAX_RESUME_SIZE_BYTES) {
      setResumeFile(null);
      setLocalError("Resume file is too large. Maximum allowed size is 5 MB.");
      return;
    }

    setLocalError("");
    if (onClearError) onClearError();
    setResumeFile(file);
  };

  const handleRunImport = async () => {
    setLocalError("");
    if (onClearError) onClearError();

    if (importMode === "upload") {
      if (!resumeFile) {
        setLocalError("Choose a PDF, DOCX, or TXT file before analyzing.");
        return;
      }
      await onGenerate({ resumeFile, summaryText: "" });
    } else {
      const trimmed = summaryText.trim();
      if (trimmed.length < 20) {
        setLocalError("Rough summary must be at least 20 characters.");
        return;
      }
      if (trimmed.length > 20000) {
        setLocalError("Rough summary must be 20,000 characters or fewer.");
        return;
      }
      await onGenerate({ resumeFile: null, summaryText: trimmed });
    }
  };

  const setProjectImageError = (projId, msg) => {
    setImageErrors((prev) => {
      if (!msg) {
        if (!(projId in prev)) return prev;
        const next = { ...prev };
        delete next[projId];
        return next;
      }
      return { ...prev, [projId]: msg };
    });
  };

  const handleProjectImageUpload = (idx, projId, e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
    const validMime = file.type ? ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase()) : validExt;
    if (!validMime || !validExt) {
      setProjectImageError(projId, "Only PNG, JPEG, WebP, or GIF images are allowed.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setProjectImageError(projId, "Image must be 5 MB or smaller.");
      return;
    }

    setProjectImageError(projId, "");
    const reader = new FileReader();
    reader.onload = () => {
      const safe = sanitizeImageUrl(reader.result);
      if (!safe) {
        setProjectImageError(projId, "Invalid image data. Choose another file.");
        return;
      }
      updateListItem("projects", idx, "image_url", safe);
    };
    reader.onerror = () => {
      setProjectImageError(projId, "Failed to read the selected image.");
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeClick = () => {
    if (!portfolio.name?.trim() || !portfolio.tagline?.trim()) {
      setStep(1);
      setStepValidationError("Please enter your full name and professional headline before analyzing.");
      return;
    }
    setStepValidationError("");
    onAnalyze();
  };

  const stepPopulated = {
    1: Boolean(portfolio.name?.trim() && portfolio.tagline?.trim()),
    2: (portfolio.education || []).length > 0,
    3: (portfolio.skills || []).length > 0,
    4: (portfolio.projects || []).length > 0,
    5: (portfolio.experience || []).length > 0,
    6: Boolean(
      portfolio.email?.trim() ||
        Object.values(portfolio.socials || {}).some((v) => String(v || "").trim())
    ),
  };

  const activeFileName = resumeFile?.name || resumeMeta?.filename || "";
  const activeFileSizeKb = resumeFile
    ? Math.max(1, Math.round(resumeFile.size / 1024))
    : resumeMeta?.sizeKb || null;
  const displayedImportError = localError || error;

  return (
    <main className="flex-1 min-w-0 p-6 lg:p-page-margin">
      <div className="max-w-[960px] mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-border">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-on-background">
              Create Portfolio
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Complete your structured profile to run career-readiness diagnostics and generate your site.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
              Step {step} of 6
            </span>
          </div>
        </header>

        {/* Resume / Summary Import & AI Extraction Card */}
        <section
          aria-label="Resume import and analysis"
          className="bg-surface border border-border rounded p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-sm bg-background border border-border flex items-center justify-center shrink-0 text-secondary">
                <Upload className="w-5 h-5" />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-title text-title-md text-on-surface">
                    Import Resume or Summary to Auto-Fill
                  </h2>
                  {resumeMeta?.filename && (
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xs bg-success-container text-on-success-container border border-success shrink-0"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                      <span className="font-label text-label-sm">Parsed</span>
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Upload a PDF, DOCX, or TXT resume—or paste a rough summary—to populate all portfolio fields via Gemini.
                </p>
              </div>
            </div>

            {/* Mode Switch */}
            <div className="inline-flex p-1 rounded-sm bg-background border border-border shrink-0">
              <button
                type="button"
                onClick={() => {
                  setImportMode("upload");
                  setLocalError("");
                }}
                className={`px-3 py-1 rounded-xs font-label text-label-sm transition-colors duration-state-change ${
                  importMode === "upload"
                    ? "bg-surface-elevated text-on-surface border border-border"
                    : "text-on-surface-muted hover:text-on-surface"
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportMode("summary");
                  setLocalError("");
                }}
                className={`px-3 py-1 rounded-xs font-label text-label-sm transition-colors duration-state-change ${
                  importMode === "summary"
                    ? "bg-surface-elevated text-on-surface border border-border"
                    : "text-on-surface-muted hover:text-on-surface"
                }`}
              >
                Rough Summary
              </button>
            </div>
          </div>

          {importMode === "upload" ? (
            <div className="p-3.5 rounded-sm bg-background border border-border-subtle flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-[18px] h-[18px] text-on-surface-muted shrink-0" />
                  <span className="font-mono text-mono-sm text-on-surface truncate">
                    {activeFileName || "No resume file selected (PDF, DOCX, or TXT up to 5 MB)"}
                  </span>
                  {activeFileSizeKb && (
                    <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums shrink-0">
                      {activeFileSizeKb} KB
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change">
                    <Paperclip className="w-4 h-4" />
                    <span>{activeFileName ? "Replace File" : "Choose File"}</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleResumeChange}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleRunImport}
                    disabled={isGenerating || !resumeFile}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:pointer-events-none text-label-sm font-label transition-colors duration-state-change"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileCheck2 className="w-4 h-4" />
                    )}
                    <span>{isGenerating ? "Extracting..." : "Extract & Auto-Fill"}</span>
                  </button>
                </div>
              </div>

              {analysis.extractedSections > 0 && (
                <div className="pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-success tabular-nums">
                    {analysis.extractedSections} of 6 sections populated
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate("analysis")}
                    className="font-label text-label-sm text-secondary hover:underline"
                  >
                    Open full report
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <textarea
                rows={4}
                value={summaryText}
                onChange={(e) => {
                  setSummaryText(e.target.value);
                  if (localError) setLocalError("");
                }}
                placeholder="Paste a rough career summary (skills, roles, projects, education). Minimum 20 characters..."
                className={INPUT_CLASS}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
                  {summaryText.trim().length} / 20,000 chars
                </span>
                <button
                  type="button"
                  onClick={handleRunImport}
                  disabled={isGenerating || summaryText.trim().length < 20}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:pointer-events-none text-label-sm font-label transition-colors duration-state-change"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileCheck2 className="w-4 h-4" />
                  )}
                  <span>{isGenerating ? "Extracting..." : "Extract & Auto-Fill"}</span>
                </button>
              </div>
            </div>
          )}

          {displayedImportError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-sm bg-error-container border border-error text-on-error-container text-body-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{displayedImportError}</span>
            </div>
          )}
        </section>

        {/* Step Progress Indicator */}
        <nav aria-label="Form sections" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const isCurrent = step === s.id;
            const isDone = stepPopulated[s.id];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex items-center justify-between px-3 py-2 rounded-sm bg-surface border text-left transition-colors duration-state-change ${
                  isCurrent
                    ? "border-secondary text-on-surface"
                    : "border-border text-on-surface-muted hover:text-on-surface"
                }`}
              >
                <span className="font-label text-label-sm truncate">{s.label}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isCurrent ? "bg-secondary" : isDone ? "bg-success" : "bg-border"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Form Container */}
        <form
          className="bg-surface border border-border rounded p-6 flex flex-col gap-6"
          onSubmit={(e) => e.preventDefault()}
        >
          {/* Step 1: Personal Info */}
          {step === 1 && (
            <section className="flex flex-col gap-5">
              <div className="pb-3 border-b border-border-subtle">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Personal Information
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Core identity details displayed in your portfolio hero and metadata.
                </p>
              </div>

              {stepValidationError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-sm bg-error-container border border-error text-on-error-container text-body-sm"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{stepValidationError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Full name <span className="text-secondary">*</span>
                  </span>
                  <input
                    type="text"
                    value={portfolio.name}
                    onChange={(e) => {
                      updateField("name", e.target.value);
                      if (stepValidationError) setStepValidationError("");
                    }}
                    placeholder="e.g. Maya Chen"
                    className={INPUT_CLASS}
                  />
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Displayed as the primary heading on your portfolio.
                  </span>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">Email</span>
                  <div className="relative flex items-center">
                    <Mail className="w-[18px] h-[18px] text-on-surface-muted absolute left-3 pointer-events-none" />
                    <input
                      type="email"
                      value={portfolio.email || ""}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="you@example.com"
                      className={`${INPUT_CLASS} pl-9`}
                    />
                  </div>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Used for recruiter contact links.
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Professional headline <span className="text-secondary">*</span>
                  </span>
                  <input
                    type="text"
                    value={portfolio.tagline}
                    onChange={(e) => {
                      updateField("tagline", e.target.value);
                      if (stepValidationError) setStepValidationError("");
                    }}
                    placeholder="e.g. Full-Stack Engineer specializing in Rust and TypeScript"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Location <span className="text-on-surface-muted">(Optional)</span>
                  </span>
                  <input
                    type="text"
                    value={portfolio.location || ""}
                    onChange={(e) => updateField("location", e.target.value)}
                    placeholder="e.g. San Francisco, CA or Remote"
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-on-surface">About me</span>
                <textarea
                  rows={4}
                  value={portfolio.bio}
                  onChange={(e) => updateField("bio", e.target.value)}
                  placeholder="Summarize your technical focus, engineering philosophy, and the types of problems you enjoy solving..."
                  className={INPUT_CLASS}
                />
                <span className="font-body text-body-sm text-on-surface-muted">
                  Recommended: 2–4 concise sentences highlighting core domain expertise.
                </span>
              </label>
            </section>
          )}

          {/* Step 2: Education */}
          {step === 2 && (
            <section className="flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">Education</h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Academic background, degrees, and graduation timeline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addEducation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                >
                  <Plus className="w-4 h-4" /> Add Education
                </button>
              </div>

              {(portfolio.education || []).length === 0 ? (
                <div className="p-6 rounded-sm bg-background border border-border-subtle text-center">
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No education entries added yet. Click &ldquo;Add Education&rdquo; to add a degree or certification.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {portfolio.education.map((edu, idx) => (
                    <div
                      key={edu.id}
                      className="p-4 rounded bg-background border border-border-subtle flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-mono-sm text-on-surface-muted">
                          Education #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeListItem("education", idx)}
                          aria-label={`Remove education ${idx + 1}`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label className="flex flex-col gap-1.5 md:col-span-2">
                          <span className="font-label text-label-lg text-on-surface">
                            Institution
                          </span>
                          <input
                            type="text"
                            value={edu.institution}
                            onChange={(e) =>
                              updateListItem("education", idx, "institution", e.target.value)
                            }
                            placeholder="e.g. UC Berkeley"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Graduation year
                          </span>
                          <input
                            type="text"
                            value={edu.year}
                            onChange={(e) =>
                              updateListItem("education", idx, "year", e.target.value)
                            }
                            placeholder="e.g. 2025"
                            className={`${CARD_INPUT_CLASS} tabular-nums`}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5 md:col-span-3">
                          <span className="font-label text-label-lg text-on-surface">
                            Degree &amp; Major
                          </span>
                          <input
                            type="text"
                            value={edu.degree}
                            onChange={(e) =>
                              updateListItem("education", idx, "degree", e.target.value)
                            }
                            placeholder="e.g. B.S. in Computer Science"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 3: Technical Skills */}
          {step === 3 && (
            <section className="flex flex-col gap-5">
              <div className="pb-3 border-b border-border-subtle">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Technical Skills
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Comma-separated languages, frameworks, and infrastructure tools.
                </p>
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-on-surface">
                  Skills list
                </span>
                <CommaSeparatedInput
                  multiline
                  rows={4}
                  value={portfolio.skills || []}
                  onChange={(skills) => updateField("skills", skills)}
                  placeholder="Rust, Go, TypeScript, React, FastAPI, PostgreSQL, Docker"
                  className={INPUT_CLASS}
                />
                <span className="font-body text-body-sm text-on-surface-muted">
                  Separate items with commas. {(portfolio.skills || []).length} skill(s) configured.
                </span>
              </label>

              {(portfolio.skills || []).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {portfolio.skills.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="px-2.5 py-1 rounded-xs bg-background border border-border font-mono text-mono-sm text-secondary"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 4: Projects */}
          {step === 4 && (
            <section className="flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">Projects</h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Highlight 2–4 technical projects with measurable architecture or user impact.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addProject}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                >
                  <Plus className="w-4 h-4" /> Add Project
                </button>
              </div>

              {(portfolio.projects || []).length === 0 ? (
                <div className="p-6 rounded-sm bg-background border border-border-subtle text-center">
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No projects listed yet. Click &ldquo;Add Project&rdquo; to showcase your work.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {portfolio.projects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      className="p-4 rounded bg-background border border-border-subtle flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-mono-sm text-on-surface-muted">
                          Project #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setProjectImageError(proj.id, "");
                            removeListItem("projects", idx);
                          }}
                          aria-label={`Remove project ${idx + 1}`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Project title
                          </span>
                          <input
                            type="text"
                            value={proj.title}
                            onChange={(e) =>
                              updateListItem("projects", idx, "title", e.target.value)
                            }
                            placeholder="e.g. RaftKV — Distributed Key-Value Store"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Technologies used
                          </span>
                          <CommaSeparatedInput
                            value={proj.tech_stack || []}
                            onChange={(stack) =>
                              updateListItem("projects", idx, "tech_stack", stack)
                            }
                            placeholder="Rust, Tokio, RocksDB, gRPC"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            GitHub repository URL
                          </span>
                          <input
                            type="url"
                            value={proj.repo_url || ""}
                            onChange={(e) =>
                              updateListItem("projects", idx, "repo_url", e.target.value)
                            }
                            placeholder="https://github.com/..."
                            className={`${CARD_INPUT_CLASS} font-mono text-mono-sm`}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Live demo URL
                          </span>
                          <input
                            type="url"
                            value={proj.live_url || ""}
                            onChange={(e) =>
                              updateListItem("projects", idx, "live_url", e.target.value)
                            }
                            placeholder="https://..."
                            className={`${CARD_INPUT_CLASS} font-mono text-mono-sm`}
                          />
                        </label>
                      </div>

                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-lg text-on-surface">
                          Description
                        </span>
                        <textarea
                          rows={3}
                          value={proj.description}
                          onChange={(e) =>
                            updateListItem("projects", idx, "description", e.target.value)
                          }
                          placeholder="Describe architecture, scale, and measurable impact..."
                          className={CARD_INPUT_CLASS}
                        />
                      </label>

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change">
                          <ImageIcon className="w-4 h-4" />
                          <span>{proj.image_url ? "Change Cover Image" : "Upload Cover Image"}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => handleProjectImageUpload(idx, proj.id, e)}
                            className="sr-only"
                          />
                        </label>
                        {proj.image_url && (
                          <button
                            type="button"
                            onClick={() => {
                              setProjectImageError(proj.id, "");
                              updateListItem("projects", idx, "image_url", "");
                            }}
                            className="font-label text-label-sm text-error hover:underline"
                          >
                            Remove Image
                          </button>
                        )}
                      </div>

                      {imageErrors[proj.id] && (
                        <div className="flex items-start gap-1.5 text-body-sm text-error">
                          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                          <span>{imageErrors[proj.id]}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 5: Experience */}
          {step === 5 && (
            <section className="flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Experience
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Roles, internships, and freelance engagements.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-surface-elevated border border-border text-label-sm text-on-surface hover:border-secondary transition-colors duration-state-change"
                >
                  <Plus className="w-4 h-4" /> Add Role
                </button>
              </div>

              {(portfolio.experience || []).length === 0 ? (
                <div className="p-6 rounded-sm bg-background border border-border-subtle text-center">
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No experience entries added yet. Click &ldquo;Add Role&rdquo; to document your work history.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {portfolio.experience.map((exp, idx) => (
                    <div
                      key={exp.id}
                      className="p-4 rounded bg-background border border-border-subtle flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-mono-sm text-on-surface-muted">
                          Role #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeListItem("experience", idx)}
                          aria-label={`Remove experience ${idx + 1}`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Company
                          </span>
                          <input
                            type="text"
                            value={exp.company}
                            onChange={(e) =>
                              updateListItem("experience", idx, "company", e.target.value)
                            }
                            placeholder="e.g. CloudScale Systems"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Position
                          </span>
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) =>
                              updateListItem("experience", idx, "role", e.target.value)
                            }
                            placeholder="e.g. Backend Engineering Intern"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                        <label className="flex flex-col gap-1.5">
                          <span className="font-label text-label-lg text-on-surface">
                            Duration
                          </span>
                          <input
                            type="text"
                            value={exp.duration}
                            onChange={(e) =>
                              updateListItem("experience", idx, "duration", e.target.value)
                            }
                            placeholder="May 2024 – Aug 2024"
                            className={CARD_INPUT_CLASS}
                          />
                        </label>
                      </div>
                      <label className="flex flex-col gap-1.5">
                        <span className="font-label text-label-lg text-on-surface">
                          Responsibilities &amp; outcomes
                        </span>
                        <textarea
                          rows={3}
                          value={exp.description}
                          onChange={(e) =>
                            updateListItem("experience", idx, "description", e.target.value)
                          }
                          placeholder="Quantify throughput, latency, or reliability improvements..."
                          className={CARD_INPUT_CLASS}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Step 6: Links & Section Order */}
          {step === 6 && (
            <section className="flex flex-col gap-5">
              <div className="pb-3 border-b border-border-subtle">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Professional Links &amp; Section Order
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Verified developer profiles and layout ordering for the exported site.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">GitHub</span>
                  <input
                    type="url"
                    value={portfolio.socials?.github || ""}
                    onChange={(e) => updateSocial("github", e.target.value)}
                    placeholder="https://github.com/username"
                    className={`${INPUT_CLASS} font-mono text-mono-sm`}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">LinkedIn</span>
                  <input
                    type="url"
                    value={portfolio.socials?.linkedin || ""}
                    onChange={(e) => updateSocial("linkedin", e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className={`${INPUT_CLASS} font-mono text-mono-sm`}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Twitter / X <span className="text-on-surface-muted">(Optional)</span>
                  </span>
                  <input
                    type="url"
                    value={portfolio.socials?.twitter || ""}
                    onChange={(e) => updateSocial("twitter", e.target.value)}
                    placeholder="https://x.com/username"
                    className={`${INPUT_CLASS} font-mono text-mono-sm`}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-lg text-on-surface">
                    Personal website <span className="text-on-surface-muted">(Optional)</span>
                  </span>
                  <input
                    type="url"
                    value={portfolio.socials?.website || ""}
                    onChange={(e) => updateSocial("website", e.target.value)}
                    placeholder="https://yourdomain.dev"
                    className={`${INPUT_CLASS} font-mono text-mono-sm`}
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-border-subtle flex flex-col gap-2.5">
                <span className="font-label text-label-lg text-on-surface">
                  Section Order
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(portfolio.section_order || []).map((sec, idx) => (
                    <div
                      key={sec}
                      className="flex items-center justify-between px-3 py-2 rounded-sm bg-background border border-border-subtle"
                    >
                      <span className="font-label text-label-sm capitalize text-on-surface">
                        {sec}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${sec} up`}
                          className="p-1 rounded-xs hover:bg-surface disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === portfolio.section_order.length - 1}
                          aria-label={`Move ${sec} down`}
                          className="p-1 rounded-xs hover:bg-surface disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Form Footer Actions */}
          <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border-subtle">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1}
                className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface disabled:opacity-40 disabled:pointer-events-none hover:bg-border transition-colors duration-state-change"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(6, s + 1))}
                disabled={step === 6}
                className="px-3.5 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface disabled:opacity-40 disabled:pointer-events-none hover:border-secondary transition-colors duration-state-change"
              >
                Next Step
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("preview")}
                className="px-4 py-2 rounded-sm bg-surface-elevated border border-border text-label-lg text-on-surface hover:border-secondary transition-colors duration-state-change"
              >
                Open Live Preview
              </button>
              <button
                type="button"
                onClick={handleAnalyzeClick}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change"
              >
                <span className="font-label text-label-lg">Analyze My Profile</span>
              </button>
            </div>
          </footer>
        </form>
      </div>
    </main>
  );
}
