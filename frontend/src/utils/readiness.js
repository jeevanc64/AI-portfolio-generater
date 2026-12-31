import {
  getFontFamilyCss,
  getVisibleSections,
  sanitizeEmail,
  sanitizeExternalUrl,
  sanitizeHexColor,
  sanitizeImageUrl,
} from "./url.js";

export const EMPTY_PORTFOLIO = {
  name: "",
  tagline: "",
  bio: "",
  location: "",
  email: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
  socials: {
    github: "",
    linkedin: "",
    twitter: "",
    website: "",
  },
  section_order: ["about", "experience", "projects", "skills", "education", "contact"],
};

export const TEMPLATE_LABELS = {
  minimalist: "Minimalist Dark",
  developer: "Developer Mono",
  creative: "Editorial Grid",
};

export function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatArcadeDate(isoOrDate = new Date()) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return "Dec 20, 2026";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function toPortfolioSlug(name) {
  const clean = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || "portfolio";
}

const QUANTIFIED_METRIC_RE = /(\d+%|\d+x|\$\d+|\d+\s*(?:ms|s|sec|ops|req|users|clients|nodes|rps|k\b|m\b))/i;

/**
 * Deterministically analyze a PortfolioData object to produce career-readiness metrics,
 * strengths, gaps, actionable recommendations, and line-by-line critiques.
 */
export function analyzePortfolioReadiness(portfolio) {
  if (!portfolio) {
    return {
      score: 0,
      completeness: 0,
      extractedSections: 0,
      tierLabel: "Not Started",
      percentileLabel: "Complete your profile to score",
      summary: "Import a resume or complete the 6-step workspace to generate readiness diagnostics.",
      dimensions: [
        { label: "Technical Depth", score: 0, color: "bg-border" },
        { label: "Project Impact", score: 0, color: "bg-border" },
        { label: "Experience Clarity", score: 0, color: "bg-border" },
        { label: "Link Coverage", score: 0, color: "bg-border" },
      ],
      strengths: [],
      improvements: [],
      missing: [],
      recommendations: [],
      critiques: [],
    };
  }

  const skills = Array.isArray(portfolio.skills) ? portfolio.skills.filter(Boolean) : [];
  const projects = Array.isArray(portfolio.projects) ? portfolio.projects : [];
  const experience = Array.isArray(portfolio.experience) ? portfolio.experience : [];
  const education = Array.isArray(portfolio.education) ? portfolio.education : [];
  const socials = portfolio.socials || {};
  const hasBio = Boolean(portfolio.bio && portfolio.bio.trim().length >= 30);
  const hasEmail = Boolean(sanitizeEmail(portfolio.email));
  const validSocials = Object.entries(socials).filter(([, v]) => Boolean(sanitizeExternalUrl(v)));

  const sectionFlags = [
    Boolean(portfolio.name?.trim() && portfolio.tagline?.trim() && hasBio),
    education.length > 0,
    skills.length > 0,
    projects.length > 0,
    experience.length > 0,
    Boolean(hasEmail || validSocials.length > 0),
  ];
  const extractedSections = sectionFlags.filter(Boolean).length;
  const completeness = Math.round((extractedSections / 6) * 100);

  // Dimension 1: Technical Depth (skills + project tech stacks)
  const uniqueTech = new Set([
    ...skills.map((s) => s.toLowerCase()),
    ...projects.flatMap((p) => (p.tech_stack || []).map((t) => t.toLowerCase())),
  ]);
  const technicalDepth = Math.min(
    100,
    Math.round(
      (skills.length >= 6 ? 55 : skills.length * 9) +
        Math.min(45, uniqueTech.size * 4)
    )
  );

  // Dimension 2: Project Impact (count, descriptions, metrics, links)
  const quantifiedProjects = projects.filter((p) =>
    QUANTIFIED_METRIC_RE.test(p.description || "")
  ).length;
  const linkedProjects = projects.filter(
    (p) => sanitizeExternalUrl(p.live_url) || sanitizeExternalUrl(p.repo_url)
  ).length;
  const projectImpact = Math.min(
    100,
    Math.round(
      (projects.length >= 2 ? 45 : projects.length * 22) +
        (projects.length > 0 ? (quantifiedProjects / projects.length) * 30 : 0) +
        (projects.length > 0 ? (linkedProjects / projects.length) * 25 : 0)
    )
  );

  // Dimension 3: Experience Clarity (entries, bio, quantified outcomes)
  const quantifiedExp = experience.filter((e) =>
    QUANTIFIED_METRIC_RE.test(e.description || "")
  ).length;
  const experienceClarity = Math.min(
    100,
    Math.round(
      (hasBio ? 30 : portfolio.bio?.trim() ? 15 : 0) +
        (experience.length >= 2 ? 40 : experience.length * 25) +
        (experience.length > 0 ? (quantifiedExp / experience.length) * 30 : 0)
    )
  );

  // Dimension 4: Link Coverage (email, github, linkedin, project URLs)
  const hasGithub = Boolean(sanitizeExternalUrl(socials.github));
  const hasLinkedin = Boolean(sanitizeExternalUrl(socials.linkedin));
  const hasPersonal = Boolean(sanitizeExternalUrl(socials.website));
  const linkCoverage = Math.min(
    100,
    Math.round(
      (hasEmail ? 25 : 0) +
        (hasGithub ? 25 : 0) +
        (hasLinkedin ? 20 : 0) +
        (hasPersonal ? 10 : 0) +
        (projects.length > 0 ? (linkedProjects / projects.length) * 20 : 0)
    )
  );

  const score = Math.round(
    technicalDepth * 0.25 +
      projectImpact * 0.3 +
      experienceClarity * 0.25 +
      linkCoverage * 0.2
  );

  const strengths = [];
  const improvements = [];
  const missing = [];
  const recommendations = [];
  const critiques = [];

  if (skills.length >= 5) {
    strengths.push(
      `Balanced technical skill coverage across ${skills.slice(0, 4).join(", ")}${skills.length > 4 ? `, and ${skills.length - 4} more` : ""}.`
    );
  }
  if (quantifiedProjects > 0) {
    strengths.push(
      `${quantifiedProjects} project${quantifiedProjects > 1 ? "s include" : " includes"} concrete numeric benchmarks or scale metrics.`
    );
  }
  if (hasGithub && hasLinkedin) {
    strengths.push("Verified GitHub and LinkedIn profile links are attached for recruiter review.");
  }
  if (hasBio && portfolio.tagline?.trim()) {
    strengths.push("Clear hero positioning with a focused tagline and concise first-person bio.");
  }

  if (projects.length === 0) {
    missing.push("No projects listed yet—add 2–4 projects to demonstrate applied execution.");
    recommendations.push("Add at least two technical projects with architecture notes and repository links.");
  } else {
    if (quantifiedProjects < projects.length) {
      improvements.push(
        `${projects.length - quantifiedProjects} project description(s) lack measurable latency, scale, or user outcomes.`
      );
      recommendations.push(
        `Add a quantified outcome (throughput, latency reduction, or active users) to "${projects.find((p) => !QUANTIFIED_METRIC_RE.test(p.description || ""))?.title || "your projects"}".`
      );
    }
    const unlinked = projects.filter(
      (p) => !sanitizeExternalUrl(p.live_url) && !sanitizeExternalUrl(p.repo_url)
    );
    if (unlinked.length > 0) {
      missing.push(
        `${unlinked.length} project(s) omit both a live demo URL and a GitHub repository link.`
      );
      recommendations.push(
        `Attach a public repository or live demo link to "${unlinked[0].title}".`
      );
      critiques.push({
        label: `Projects · ${unlinked[0].title}`,
        severity: "error",
        current: "Current: Project lists technical stack without a verifiable repository or live demo URL.",
        suggested: "Suggested: Attach a public GitHub URL or deployed demo link so reviewers can inspect implementation quality.",
        impact: "+4 pts impact",
      });
    }
  }

  if (experience.length === 0) {
    missing.push("No work or internship experience entries added.");
    recommendations.push("Add relevant internships, research roles, or open-source leadership under Experience.");
  } else if (quantifiedExp < experience.length) {
    const targetExp = experience.find((e) => !QUANTIFIED_METRIC_RE.test(e.description || "")) || experience[0];
    improvements.push(
      `${targetExp.company || "Experience"} entry uses descriptive phrasing without measurable impact.`
    );
    recommendations.push(
      `Quantify delivery impact at ${targetExp.company || "your role"} (e.g., latency cut, deployment frequency, or test coverage).`
    );
    critiques.push({
      label: `Experience · ${targetExp.company || targetExp.role}`,
      severity: "warning",
      current: `Current: "${(targetExp.description || "").slice(0, 120)}${(targetExp.description || "").length > 120 ? "..." : ""}"`,
      suggested: "Suggested: Lead with a strong action verb and include a specific metric (e.g., reduced p95 latency by 35% or served 10k requests/day).",
      impact: "+5 pts impact",
    });
  }

  if (!hasBio) {
    missing.push("About bio is missing or too brief to communicate domain specialization.");
  }
  if (!hasGithub) {
    missing.push("GitHub profile URL is not configured under Contact & Links.");
  }
  if (!hasEmail) {
    missing.push("Direct contact email is missing.");
  }
  if (education.length === 0) {
    missing.push("Education section is empty.");
  }

  if (strengths.length === 0) {
    strengths.push("Structured profile draft initialized—ready for detail expansion.");
  }
  if (improvements.length === 0 && score < 95) {
    improvements.push("Add project preview screenshots to increase visual credibility in card layouts.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Review section order and export the production HTML ZIP bundle.");
  }

  const tierLabel =
    score >= 85
      ? "Strong & Recruiter-Ready"
      : score >= 70
      ? "Competitive Baseline"
      : score >= 45
      ? "Developing Draft"
      : "Needs Core Content";

  const percentileLabel =
    score >= 85
      ? "Top 15% of portfolio profiles"
      : score >= 70
      ? "Above average completeness"
      : "Add metrics & links to reach 80+";

  const summary =
    score >= 80
      ? `${portfolio.name || "This profile"} demonstrates solid engineering breadth and clear positioning. Tightening quantified metrics and ensuring all featured projects link to code or live demos will push the score above 90.`
      : `Your profile structure is in place (${extractedSections} of 6 sections populated). Focus on adding quantified outcomes to experience/projects and completing your GitHub and demo links to raise readiness past 80.`;

  const dimColor = (val) =>
    val >= 85 ? "bg-success" : val >= 65 ? "bg-secondary" : "bg-warning";

  return {
    score,
    completeness,
    extractedSections,
    tierLabel,
    percentileLabel,
    summary,
    dimensions: [
      { label: "Technical Depth", score: technicalDepth, color: dimColor(technicalDepth) },
      { label: "Project Impact", score: projectImpact, color: dimColor(projectImpact) },
      { label: "Experience Clarity", score: experienceClarity, color: dimColor(experienceClarity) },
      { label: "Link Coverage", score: linkCoverage, color: dimColor(linkCoverage) },
    ],
    strengths,
    improvements,
    missing,
    recommendations,
    critiques,
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generate a safe, self-contained HTML snippet/document for the Copy HTML action.
 */
export function buildStandaloneHtml(portfolio, theme) {
  const safeName = escapeHtml(portfolio.name || "Portfolio");
  const safeTagline = escapeHtml(portfolio.tagline || "");
  const safeLocation = escapeHtml(portfolio.location || "Portfolio");
  const safeBio = escapeHtml(portfolio.bio || "");
  const primary = sanitizeHexColor(theme?.primary_color, "#8F2948");
  const fontStack = getFontFamilyCss(theme?.font_family);
  const dark = Boolean(theme?.dark_mode);
  const visibleSections = getVisibleSections(portfolio);
  const safeEmail = sanitizeEmail(portfolio.email);

  const bg = dark ? "#111013" : "#fafafa";
  const fg = dark ? "#F5F1F2" : "#18181b";
  const surface = dark ? "#1E1B20" : "#ffffff";
  const border = dark ? "#302B31" : "#e4e4e7";
  const muted = dark ? "#A39BA2" : "#52525b";

  const sectionsHtml = visibleSections
    .map((sec) => {
      if (sec === "about") {
        return `<section id="about" class="sec"><h2>About Me</h2><p style="white-space:pre-line">${safeBio}</p></section>`;
      }
      if (sec === "experience") {
        const items = (portfolio.experience || [])
          .map(
            (e) =>
              `<article class="card"><div class="row"><h3>${escapeHtml(e.role)}</h3><span class="muted">${escapeHtml(e.duration)}</span></div><p class="accent">${escapeHtml(e.company)}</p><p>${escapeHtml(e.description)}</p></article>`
          )
          .join("");
        return `<section id="experience" class="sec"><h2>Experience</h2>${items}</section>`;
      }
      if (sec === "projects") {
        const items = (portfolio.projects || [])
          .map((p) => {
            const img = sanitizeImageUrl(p.image_url);
            const live = sanitizeExternalUrl(p.live_url);
            const repo = sanitizeExternalUrl(p.repo_url);
            const tags = (p.tech_stack || [])
              .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
              .join("");
            return `<article class="card">${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(p.title)}" style="width:100%;height:180px;object-fit:cover;border-radius:6px;margin-bottom:12px" />` : ""}<h3>${escapeHtml(p.title)}</h3><p class="muted">${escapeHtml(p.description)}</p><div class="tags">${tags}</div><div class="links">${live ? `<a href="${escapeHtml(live)}" target="_blank" rel="noreferrer">Live Demo &rarr;</a>` : ""}${repo ? `<a href="${escapeHtml(repo)}" target="_blank" rel="noreferrer">Source Code &rarr;</a>` : ""}</div></article>`;
          })
          .join("");
        return `<section id="projects" class="sec"><h2>Projects</h2><div class="grid">${items}</div></section>`;
      }
      if (sec === "skills") {
        const pills = (portfolio.skills || [])
          .map((s) => `<span class="tag">${escapeHtml(s)}</span>`)
          .join("");
        return `<section id="skills" class="sec"><h2>Skills</h2><div class="tags">${pills}</div></section>`;
      }
      if (sec === "education") {
        const items = (portfolio.education || [])
          .map(
            (ed) =>
              `<article class="card"><div class="row"><h3>${escapeHtml(ed.degree)}</h3><span class="muted">${escapeHtml(ed.year)}</span></div><p class="accent">${escapeHtml(ed.institution)}</p></article>`
          )
          .join("");
        return `<section id="education" class="sec"><h2>Education</h2>${items}</section>`;
      }
      if (sec === "contact") {
        const socials = Object.entries(portfolio.socials || {})
          .map(([k, v]) => {
            const safeUrl = sanitizeExternalUrl(v);
            return safeUrl
              ? `<a class="btn-outline" href="${escapeHtml(safeUrl)}" target="_blank" rel="noreferrer">${escapeHtml(k)}</a>`
              : "";
          })
          .join("");
        return `<section id="contact" class="sec"><h2>Get In Touch</h2><div class="links">${safeEmail ? `<a class="btn-primary" href="mailto:${escapeHtml(safeEmail)}">Email Me</a>` : ""}${socials}</div></section>`;
      }
      return "";
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeName} — Portfolio</title>
<style>
  :root { --primary: ${primary}; --font-main: ${fontStack}; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: var(--font-main); background: ${bg}; color: ${fg}; line-height: 1.65; }
  .wrap { max-width: 880px; margin: 0 auto; padding: 48px 24px; }
  header { padding-bottom: 32px; border-bottom: 1px solid ${border}; margin-bottom: 24px; }
  .badge { color: var(--primary); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; }
  h1 { font-size: 36px; margin: 8px 0; }
  h2 { font-size: 20px; margin-bottom: 16px; }
  .muted { color: ${muted}; }
  .accent { color: var(--primary); font-weight: 500; margin: 4px 0 8px; }
  .sec { padding: 24px 0; border-bottom: 1px solid ${border}; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
  .card { background: ${surface}; border: 1px solid ${border}; border-radius: 8px; padding: 18px; margin-bottom: 12px; }
  .row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .tag { font-size: 12px; padding: 3px 10px; border-radius: 999px; border: 1px solid ${border}; }
  .links { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 12px; }
  a { color: var(--primary); text-decoration: none; font-weight: 500; }
  .btn-primary { background: var(--primary); color: #fff; padding: 8px 16px; border-radius: 6px; }
  .btn-outline { border: 1px solid ${border}; color: ${fg}; padding: 8px 16px; border-radius: 6px; text-transform: capitalize; }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="badge">${safeLocation}</div>
      <h1>${safeName}</h1>
      <p class="muted">${safeTagline}</p>
    </header>
    <main>${sectionsHtml}</main>
  </div>
</body>
</html>`;
}

export function buildAnalysisMarkdown(portfolio, analysis) {
  const name = portfolio?.name || "Portfolio";
  const lines = [
    `# Career Readiness Report — ${name}`,
    `Generated: ${formatArcadeDate(new Date())}`,
    "",
    `## Overall Score: ${analysis.score} / 100 (${analysis.tierLabel})`,
    `Profile Completeness: ${analysis.completeness}% (${analysis.extractedSections} of 6 sections)`,
    "",
    analysis.summary,
    "",
    "## Dimension Breakdown",
    ...analysis.dimensions.map((d) => `- **${d.label}:** ${d.score} / 100`),
    "",
    "## Strengths Identified",
    ...analysis.strengths.map((s) => `- ${s}`),
    "",
    "## Areas Requiring Improvement",
    ...(analysis.improvements.length ? analysis.improvements.map((i) => `- ${i}`) : ["- None flagged."]),
    "",
    "## Missing Information",
    ...(analysis.missing.length ? analysis.missing.map((m) => `- ${m}`) : ["- All core fields present."]),
    "",
    "## Actionable Recommendations",
    ...analysis.recommendations.map((r, idx) => `${idx + 1}. ${r}`),
  ];
  return lines.join("\n");
}
