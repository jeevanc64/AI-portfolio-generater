import {
  getFontFamilyCss,
  getVisibleSections,
  sanitizeEmail,
  sanitizeExternalUrl,
  sanitizeHexColor,
  sanitizeImageUrl,
} from "../../utils/url";

export default function CreativeTemplate({ portfolio, theme }) {
  const dark = theme.dark_mode;
  const primary = sanitizeHexColor(theme.primary_color);
  const visibleSections = getVisibleSections(portfolio);
  const safeEmail = sanitizeEmail(portfolio.email);
  const safeSocials = Object.entries(portfolio.socials || {})
    .map(([key, url]) => [key, sanitizeExternalUrl(url)])
    .filter(([, url]) => Boolean(url));

  const cardClass = dark
    ? "bg-[#1e1b26] text-violet-50 shadow-xl"
    : "bg-white text-stone-900 shadow-lg";

  const renderSection = (section) => {
    switch (section) {
      case "about":
        return portfolio.bio && portfolio.bio.trim() ? (
          <section id="about" key="about" className="py-9">
            <h2 className="text-2xl font-bold mb-4" style={{ color: primary }}>
              About Me
            </h2>
            <div className={`p-6 rounded-2xl ${cardClass}`}>
              <p className="leading-relaxed opacity-90 whitespace-pre-line">{portfolio.bio}</p>
            </div>
          </section>
        ) : null;

      case "experience":
        return portfolio.experience.length > 0 ? (
          <section id="experience" key="experience" className="py-9">
            <h2 className="text-2xl font-bold mb-5" style={{ color: primary }}>
              Experience
            </h2>
            <div className="space-y-4">
              {portfolio.experience.map((exp) => (
                <div key={exp.id} className={`p-6 rounded-2xl ${cardClass}`}>
                  <div className="flex justify-between items-center gap-4">
                    <h3 className="text-lg font-bold">{exp.role}</h3>
                    <span className="text-xs opacity-65 shrink-0">{exp.duration}</span>
                  </div>
                  <p className="font-semibold text-sm my-1" style={{ color: primary }}>
                    {exp.company}
                  </p>
                  <p className="text-sm opacity-85">{exp.description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case "projects":
        return portfolio.projects.length > 0 ? (
          <section id="projects" key="projects" className="py-9">
            <h2 className="text-2xl font-bold mb-5" style={{ color: primary }}>
              Projects
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {portfolio.projects.map((proj) => {
                const safeImage = sanitizeImageUrl(proj.image_url);
                const safeLiveUrl = sanitizeExternalUrl(proj.live_url);
                const safeRepoUrl = sanitizeExternalUrl(proj.repo_url);
                return (
                  <div key={proj.id} className={`rounded-2xl overflow-hidden ${cardClass}`}>
                    {safeImage && (
                      <img src={safeImage} alt={proj.title} className="w-full h-48 object-cover" />
                    )}
                    <div className="p-6">
                      <h3 className="text-lg font-bold mb-1">{proj.title}</h3>
                      <p className="text-sm opacity-80 mb-3">{proj.description}</p>
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {proj.tech_stack.map((tech, i) => (
                          <span
                            key={i}
                            className="text-xs font-semibold px-3 py-1 rounded-full"
                            style={{ backgroundColor: `${primary}22`, color: primary }}
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      {(safeLiveUrl || safeRepoUrl) && (
                        <div className="flex gap-4 text-sm font-bold" style={{ color: primary }}>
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
          <section id="skills" key="skills" className="py-9">
            <h2 className="text-2xl font-bold mb-4" style={{ color: primary }}>
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {portfolio.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="text-xs font-semibold px-4 py-1.5 rounded-full"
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
          <section id="education" key="education" className="py-9">
            <h2 className="text-2xl font-bold mb-5" style={{ color: primary }}>
              Education
            </h2>
            <div className="space-y-4">
              {portfolio.education.map((edu) => (
                <div key={edu.id} className={`p-6 rounded-2xl ${cardClass}`}>
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold">{edu.degree}</h3>
                    <span className="text-xs opacity-65">{edu.year}</span>
                  </div>
                  <p className="text-sm font-semibold mt-1" style={{ color: primary }}>
                    {edu.institution}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case "contact":
        return safeEmail || safeSocials.length > 0 ? (
          <section id="contact" key="contact" className="py-9">
            <h2 className="text-2xl font-bold mb-5" style={{ color: primary }}>
              Get In Touch
            </h2>
            <div className="flex flex-wrap gap-3">
              {safeEmail && (
                <a
                  href={`mailto:${safeEmail}`}
                  className="px-6 py-2.5 rounded-full text-white text-sm font-semibold"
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
                  className="px-6 py-2.5 rounded-full border-2 text-sm font-semibold capitalize"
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
        dark ? "bg-[#141218] text-violet-50" : "bg-[#fdfbf7] text-stone-900"
      }`}
      style={{ fontFamily: getFontFamilyCss(theme.font_family) }}
    >
      <header
        className="py-16 px-6 text-white rounded-b-[32px]"
        style={{ background: `linear-gradient(135deg, ${primary}, #9333ea)` }}
      >
        <div className="max-w-4xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full text-xs bg-white/20 backdrop-blur">
            {portfolio.location || "Portfolio"}
          </span>
          <h1 className="text-4xl font-bold mt-3 mb-2">{portfolio.name}</h1>
          <p className="text-lg opacity-90 max-w-2xl">{portfolio.tagline}</p>
          {visibleSections.length > 0 && (
            <nav className="flex flex-wrap gap-2.5 mt-6">
              {visibleSections.map((sec) => (
                <a
                  key={sec}
                  href={`#${sec}`}
                  className="px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs capitalize transition"
                >
                  {sec}
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6">{(portfolio.section_order || []).map(renderSection)}</main>

      <footer className="py-8 text-center text-xs opacity-60">
        &copy; {portfolio.name}. Built with AI Portfolio Generator.
      </footer>
    </div>
  );
}