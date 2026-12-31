import {
  getFontFamilyCss,
  getVisibleSections,
  sanitizeEmail,
  sanitizeExternalUrl,
  sanitizeHexColor,
  sanitizeImageUrl,
} from "../../utils/url";

export default function MinimalistTemplate({ portfolio, theme }) {
  const dark = theme.dark_mode;
  const primary = sanitizeHexColor(theme.primary_color);
  const visibleSections = getVisibleSections(portfolio);
  const safeEmail = sanitizeEmail(portfolio.email);
  const safeSocials = Object.entries(portfolio.socials || {})
    .map(([key, url]) => [key, sanitizeExternalUrl(url)])
    .filter(([, url]) => Boolean(url));

  const renderSection = (section) => {
    switch (section) {
      case "about":
        return portfolio.bio && portfolio.bio.trim() ? (
          <section id="about" key="about" className={`py-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
            <h2 className="text-2xl font-semibold mb-4">About Me</h2>
            <p className="leading-relaxed opacity-90 whitespace-pre-line">{portfolio.bio}</p>
          </section>
        ) : null;

      case "experience":
        return portfolio.experience.length > 0 ? (
          <section id="experience" key="experience" className={`py-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
            <h2 className="text-2xl font-semibold mb-6">Experience</h2>
            <div className="space-y-6">
              {portfolio.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="text-lg font-semibold">{exp.role}</h3>
                    <span className="text-sm opacity-60 shrink-0">{exp.duration}</span>
                  </div>
                  <p className="font-medium text-sm mb-1" style={{ color: primary }}>
                    {exp.company}
                  </p>
                  <p className="text-sm opacity-85 leading-relaxed">{exp.description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case "projects":
        return portfolio.projects.length > 0 ? (
          <section id="projects" key="projects" className={`py-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
            <h2 className="text-2xl font-semibold mb-6">Projects</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {portfolio.projects.map((proj) => {
                const safeImage = sanitizeImageUrl(proj.image_url);
                const safeLiveUrl = sanitizeExternalUrl(proj.live_url);
                const safeRepoUrl = sanitizeExternalUrl(proj.repo_url);
                return (
                  <div
                    key={proj.id}
                    className={`rounded-xl border overflow-hidden ${
                      dark ? "bg-zinc-900 border-zinc-800" : "bg-white border-zinc-200"
                    }`}
                  >
                    {safeImage && (
                      <img src={safeImage} alt={proj.title} className="w-full h-44 object-cover" />
                    )}
                    <div className="p-5">
                      <h3 className="text-lg font-semibold mb-1">{proj.title}</h3>
                      <p className="text-sm opacity-80 mb-3">{proj.description}</p>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {proj.tech_stack.map((tech, i) => (
                          <span
                            key={i}
                            className={`text-xs px-2.5 py-0.5 rounded-full border ${
                              dark ? "border-zinc-700" : "border-zinc-300"
                            }`}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      {(safeLiveUrl || safeRepoUrl) && (
                        <div className="flex gap-4 text-sm font-medium" style={{ color: primary }}>
                          {safeLiveUrl && (
                            <a href={safeLiveUrl} target="_blank" rel="noopener noreferrer">
                              Live Demo &rarr;
                            </a>
                          )}
                          {safeRepoUrl && (
                            <a href={safeRepoUrl} target="_blank" rel="noopener noreferrer">
                              Source Code &rarr;
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null;

      case "skills":
        return portfolio.skills.length > 0 ? (
          <section id="skills" key="skills" className={`py-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
            <h2 className="text-2xl font-semibold mb-4">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {portfolio.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className={`text-xs px-3 py-1 rounded-full border ${
                    dark ? "border-zinc-700" : "border-zinc-300"
                  }`}
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        ) : null;

      case "education":
        return portfolio.education.length > 0 ? (
          <section id="education" key="education" className={`py-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
            <h2 className="text-2xl font-semibold mb-6">Education</h2>
            <div className="space-y-4">
              {portfolio.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold">{edu.degree}</h3>
                    <span className="text-sm opacity-60">{edu.year}</span>
                  </div>
                  <p className="text-sm" style={{ color: primary }}>
                    {edu.institution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case "contact":
        return safeEmail || safeSocials.length > 0 ? (
          <section id="contact" key="contact" className="py-10">
            <h2 className="text-2xl font-semibold mb-5">Get In Touch</h2>
            <div className="flex flex-wrap gap-3">
              {safeEmail && (
                <a
                  href={`mailto:${safeEmail}`}
                  className="px-5 py-2.5 rounded-lg text-white text-sm font-medium"
                  style={{ backgroundColor: primary }}
                >
                  Email Me
                </a>
              )}
              {safeSocials.map(([key, url]) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-lg border text-sm font-medium capitalize"
                  style={{ borderColor: primary, color: primary }}
                >
                  {key}
                </a>
              ))}
            </div>
          </section>
        ) : null;

      default:
        return null;
    }
  };

  return (
    <div
      className={`min-h-full transition-colors ${
        dark ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900"
      }`}
      style={{ fontFamily: getFontFamilyCss(theme.font_family) }}
    >
      <div className="max-w-3xl mx-auto px-6">
        <header className={`pt-16 pb-10 border-b ${dark ? "border-zinc-800" : "border-zinc-200"}`}>
          <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: primary }}>
            {portfolio.location || "Portfolio"}
          </p>
          <h1 className="text-4xl font-bold tracking-tight mb-2">{portfolio.name}</h1>
          <p className={`text-lg ${dark ? "text-zinc-400" : "text-zinc-600"}`}>{portfolio.tagline}</p>
          {visibleSections.length > 0 && (
            <nav className="flex flex-wrap gap-5 mt-6 text-sm opacity-75">
              {visibleSections.map((sec) => (
                <a key={sec} href={`#${sec}`} className="capitalize hover:opacity-100">
                  {sec}
                </a>
              ))}
            </nav>
          )}
        </header>

        <main>{(portfolio.section_order || []).map(renderSection)}</main>

        <footer className="py-8 text-center text-xs opacity-50">
          &copy; {portfolio.name}. Built with AI Portfolio Generator.
        </footer>
      </div>
    </div>
  );
}