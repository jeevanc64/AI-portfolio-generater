import {
  getFontFamilyCss,
  getVisibleSections,
  sanitizeEmail,
  sanitizeExternalUrl,
  sanitizeHexColor,
  sanitizeImageUrl,
} from "../../utils/url";

export default function DeveloperTemplate({ portfolio, theme }) {
  const dark = theme.dark_mode;
  const primary = sanitizeHexColor(theme.primary_color);
  const visibleSections = getVisibleSections(portfolio);
  const safeEmail = sanitizeEmail(portfolio.email);
  const safeSocials = Object.entries(portfolio.socials || {})
    .map(([key, url]) => [key, sanitizeExternalUrl(url)])
    .filter(([, url]) => Boolean(url));

  const cardClass = dark
    ? "bg-[#161b22] border-[#30363d] text-[#e6edf3]"
    : "bg-white border-slate-200 text-slate-900";

  const renderSection = (section) => {
    switch (section) {
      case "about":
        return portfolio.bio && portfolio.bio.trim() ? (
          <section id="about" key="about" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              About Me
            </h2>
            <div className={`p-5 rounded-lg border ${cardClass}`}>
              <p className="leading-relaxed opacity-90 whitespace-pre-line">{portfolio.bio}</p>
            </div>
          </section>
        ) : null;

      case "experience":
        return portfolio.experience.length > 0 ? (
          <section id="experience" key="experience" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              Experience
            </h2>
            <div className="space-y-4">
              {portfolio.experience.map((exp) => (
                <div key={exp.id} className={`p-5 rounded-lg border ${cardClass}`}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="font-bold">{exp.role}</h3>
                    <span className="font-mono text-xs opacity-60 shrink-0">{exp.duration}</span>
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
          <section id="projects" key="projects" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              Projects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {portfolio.projects.map((proj) => {
                const safeImage = sanitizeImageUrl(proj.image_url);
                const safeLiveUrl = sanitizeExternalUrl(proj.live_url);
                const safeRepoUrl = sanitizeExternalUrl(proj.repo_url);
                return (
                  <div key={proj.id} className={`rounded-lg border overflow-hidden ${cardClass}`}>
                    {safeImage && (
                      <img
                        src={safeImage}
                        alt={proj.title}
                        className={`w-full h-40 object-cover border-b ${
                          dark ? "border-[#30363d]" : "border-slate-200"
                        }`}
                      />
                    )}
                    <div className="p-5">
                      <h3 className="font-bold text-lg mb-1">{proj.title}</h3>
                      <p className="text-sm opacity-80 mb-3">{proj.description}</p>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {proj.tech_stack.map((tech, i) => (
                          <span
                            key={i}
                            className="font-mono text-xs px-2 py-0.5 rounded"
                            style={{ backgroundColor: `${primary}22`, color: primary }}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      {(safeLiveUrl || safeRepoUrl) && (
                        <div className="flex gap-4 text-sm font-semibold" style={{ color: primary }}>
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
          <section id="skills" key="skills" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {portfolio.skills.map((skill, i) => (
                <span
                  key={i}
                  className="font-mono text-xs px-3 py-1.5 rounded"
                  style={{ backgroundColor: `${primary}22`, color: primary }}
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        ) : null;

      case "education":
        return portfolio.education.length > 0 ? (
          <section id="education" key="education" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              Education
            </h2>
            <div className="space-y-3">
              {portfolio.education.map((edu) => (
                <div key={edu.id} className={`p-5 rounded-lg border ${cardClass}`}>
                  <div className="flex justify-between">
                    <h3 className="font-bold">{edu.degree}</h3>
                    <span className="font-mono text-xs opacity-60">{edu.year}</span>
                  </div>
                  <p className="font-mono text-sm mt-1" style={{ color: primary }}>
                    {edu.institution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case "contact":
        return safeEmail || safeSocials.length > 0 ? (
          <section id="contact" key="contact" className="py-8">
            <h2 className="text-xl font-bold mb-4 pl-3 border-l-4" style={{ borderColor: primary }}>
              Get In Touch
            </h2>
            <div className="flex flex-wrap gap-3">
              {safeEmail && (
                <a
                  href={`mailto:${safeEmail}`}
                  className="px-4 py-2 rounded-md text-white text-sm font-semibold"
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
                  className={`px-4 py-2 rounded-md border text-sm capitalize ${
                    dark ? "border-[#30363d]" : "border-slate-300"
                  }`}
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
        dark ? "bg-[#0d1117] text-[#e6edf3]" : "bg-[#f6f8fa] text-[#1f2328]"
      }`}
      style={{ fontFamily: getFontFamilyCss(theme.font_family) }}
    >
      <div className="max-w-4xl mx-auto px-6">
        <header className={`py-14 border-b ${dark ? "border-[#30363d]" : "border-slate-200"}`}>
          <span
            className="inline-block px-2.5 py-1 rounded text-xs font-mono mb-3"
            style={{ backgroundColor: `${primary}24`, color: primary }}
          >
            {portfolio.location || "~/portfolio"}
          </span>
          <h1 className="text-4xl font-bold mb-1">{portfolio.name}</h1>
          <p className="text-lg opacity-70">{portfolio.tagline}</p>
          {visibleSections.length > 0 && (
            <nav className="flex flex-wrap gap-4 mt-5 font-mono text-xs" style={{ color: primary }}>
              {visibleSections.map((sec) => (
                <a key={sec} href={`#${sec}`} className="hover:underline">
                  ./{sec}
                </a>
              ))}
            </nav>
          )}
        </header>

        <main>{(portfolio.section_order || []).map(renderSection)}</main>

        <footer className={`py-8 text-center text-xs opacity-60 border-t ${dark ? "border-[#30363d]" : "border-slate-200"}`}>
          &copy; {portfolio.name}. Built with AI Portfolio Generator.
        </footer>
      </div>
    </div>
  );
}