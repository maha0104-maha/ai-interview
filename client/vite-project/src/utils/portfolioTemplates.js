// Builds a complete, self-contained portfolio web page (one .html file, no scripts, no external files).

export const TEMPLATES = [
  { id: "minimal", name: "Minimal", description: "Clean and light" },
  { id: "midnight", name: "Midnight", description: "Dark with a green accent" },
  { id: "sunrise", name: "Sunrise", description: "Warm and colourful" },
];

const THEMES = {
  minimal: {
    bg: "#ffffff", text: "#111827", muted: "#6b7280", card: "#ffffff", border: "#e5e7eb",
    accent: "#0f766e", chip: "#f0fdfa", chipText: "#0f766e",
    heroBg: "#ffffff", heroText: "#111827", heroMuted: "#6b7280", heroAlign: "left",
    btnBg: "#111827", btnText: "#ffffff",
  },
  midnight: {
    bg: "#0b1020", text: "#e5e7eb", muted: "#9ca3af", card: "#121a33", border: "#1f2a4d",
    accent: "#34d399", chip: "#0f2a2a", chipText: "#34d399",
    heroBg: "#0b1020", heroText: "#ffffff", heroMuted: "#9ca3af", heroAlign: "left",
    btnBg: "#34d399", btnText: "#06281d",
  },
  sunrise: {
    bg: "#fff7ed", text: "#1f2937", muted: "#6b7280", card: "#ffffff", border: "#fed7aa",
    accent: "#ea580c", chip: "#ffedd5", chipText: "#c2410c",
    heroBg: "linear-gradient(135deg,#f97316,#ec4899)", heroText: "#ffffff", heroMuted: "rgba(255,255,255,.85)", heroAlign: "center",
    btnBg: "#ffffff", btnText: "#c2410c",
  },
};

// Everything that comes from the user or the AI goes through esc()
const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const safeUrl = (url) => (typeof url === "string" && /^https:\/\//i.test(url) ? url : "");

export const buildPortfolioHtml = (data, templateId = "minimal") => {
  const t = THEMES[templateId] || THEMES.minimal;
  const { name, headline, about, skills = [], projects = [], experience = [], education = [], contact = {} } = data;

  const links = [
    safeUrl(contact.github) && { label: "GitHub", href: contact.github },
    safeUrl(contact.linkedin) && { label: "LinkedIn", href: contact.linkedin },
    contact.email && { label: "Email", href: `mailto:${contact.email}` },
  ].filter(Boolean);

  const section = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : "");

  const aboutHtml = about ? `<p class="about">${esc(about)}</p>` : "";

  const skillsHtml = skills.length
    ? `<div class="chips">${skills.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>`
    : "";

  const projectsHtml = projects.length
    ? `<div class="grid">${projects
        .map(
          (p) => `<article class="card">
  <h3>${esc(p.name)}</h3>
  <p>${esc(p.description)}</p>
  ${p.tech?.length ? `<div class="chips small">${p.tech.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
  ${safeUrl(p.url) ? `<a class="link" href="${esc(p.url)}" target="_blank" rel="noopener">View code &rarr;</a>` : ""}
</article>`
        )
        .join("")}</div>`
    : "";

  const experienceHtml = experience.length
    ? experience
        .map(
          (e) => `<div class="row">
  <div class="rowhead"><strong>${esc(e.title)}</strong>${e.company ? ` · ${esc(e.company)}` : ""}<span class="period">${esc(e.period)}</span></div>
  ${e.summary ? `<p>${esc(e.summary)}</p>` : ""}
</div>`
        )
        .join("")
    : "";

  const educationHtml = education.length
    ? education
        .map(
          (e) => `<div class="row">
  <div class="rowhead"><strong>${esc(e.degree)}</strong>${e.school ? ` · ${esc(e.school)}` : ""}<span class="period">${esc(e.period)}</span></div>
</div>`
        )
        .join("")
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)} | Portfolio</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:${t.bg};color:${t.text};line-height:1.6}
.hero{background:${t.heroBg};color:${t.heroText};padding:72px 24px 56px;text-align:${t.heroAlign}}
.wrap{max-width:860px;margin:0 auto}
.hero h1{font-size:clamp(2rem,6vw,3.2rem);line-height:1.15}
.hero .headline{color:${t.heroMuted};font-size:1.15rem;margin-top:10px}
.links{margin-top:24px;display:flex;gap:12px;flex-wrap:wrap;justify-content:${t.heroAlign === "center" ? "center" : "flex-start"}}
.btn{display:inline-block;background:${t.btnBg};color:${t.btnText};text-decoration:none;padding:10px 20px;border-radius:999px;font-weight:600;font-size:.95rem}
main{padding:24px}
section{padding:36px 0;border-bottom:1px solid ${t.border}}
section:last-child{border-bottom:none}
h2{font-size:1.4rem;margin-bottom:18px;color:${t.accent}}
h3{font-size:1.1rem;margin-bottom:6px}
.about{font-size:1.05rem;color:${t.text}}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips.small{margin-top:12px}
.chip{background:${t.chip};color:${t.chipText};padding:4px 12px;border-radius:999px;font-size:.85rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.card{background:${t.card};border:1px solid ${t.border};border-radius:16px;padding:20px}
.card p{color:${t.muted};font-size:.95rem}
.link{display:inline-block;margin-top:12px;color:${t.accent};text-decoration:none;font-weight:600;font-size:.9rem}
.row{margin-bottom:18px}
.row p{color:${t.muted};font-size:.95rem;margin-top:4px}
.rowhead{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}
.period{margin-left:auto;color:${t.muted};font-size:.85rem}
footer{text-align:center;color:${t.muted};font-size:.85rem;padding:32px 24px}
</style>
</head>
<body>
<header class="hero"><div class="wrap">
  <h1>${esc(name)}</h1>
  ${headline ? `<p class="headline">${esc(headline)}</p>` : ""}
  ${links.length ? `<div class="links">${links.map((l) => `<a class="btn" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join("")}</div>` : ""}
</div></header>
<main class="wrap">
${section("About", aboutHtml)}
${section("Skills", skillsHtml)}
${section("Projects", projectsHtml)}
${section("Experience", experienceHtml)}
${section("Education", educationHtml)}
</main>
<footer>&copy; ${new Date().getFullYear()} ${esc(name)}</footer>
</body>
</html>`;
};
