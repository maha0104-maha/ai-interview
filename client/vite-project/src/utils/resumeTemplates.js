// Builds a one-page, print-ready resume as a self-contained HTML document.
// "Download PDF" prints this same HTML, so what you see in the preview is what you get.

export const RESUME_TEMPLATES = [
  { id: "classic", name: "Classic", description: "Traditional and ATS friendly" },
  { id: "modern", name: "Modern", description: "Coloured header" },
  { id: "compact", name: "Compact", description: "Smaller text, fits more" },
];

const THEMES = {
  classic: {
    font: 'Georgia, "Times New Roman", serif', size: "11pt", accent: "#111111", rule: "#111111",
    headAlign: "center", headBg: "transparent", headText: "#111111", headMuted: "#444444", headPad: "0",
  },
  modern: {
    font: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', size: "10.5pt", accent: "#0f766e", rule: "#0f766e",
    headAlign: "left", headBg: "#0f766e", headText: "#ffffff", headMuted: "rgba(255,255,255,.88)", headPad: "18px 22px",
  },
  compact: {
    font: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', size: "9.5pt", accent: "#1f2937", rule: "#d1d5db",
    headAlign: "left", headBg: "transparent", headText: "#111827", headMuted: "#4b5563", headPad: "0",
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
const shortUrl = (url) => url.replace(/^https:\/\/(www\.)?/i, "").replace(/\/$/, "");

export const buildResumeHtml = (data, templateId = "classic") => {
  const t = THEMES[templateId] || THEMES.classic;
  const {
    name = "", email = "", phone = "", location = "", links = [], headline = "", summary = "",
    skills = [], experience = [], projects = [], education = [], certifications = [],
  } = data || {};

  const contact = [
    email && `<a href="mailto:${esc(email)}">${esc(email)}</a>`,
    phone && esc(phone),
    location && esc(location),
    ...links
      .filter((l) => safeUrl(l.url))
      .map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}: ${esc(shortUrl(l.url))}</a>`),
  ].filter(Boolean);

  const bullets = (items = []) =>
    items.filter(Boolean).length ? `<ul>${items.filter(Boolean).map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "";

  const section = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : "");

  const experienceHtml = experience
    .map(
      (e) => `<div class="item">
  <div class="row"><strong>${esc(e.title)}${e.company ? `, ${esc(e.company)}` : ""}</strong><span>${esc(e.period)}</span></div>
  ${e.location ? `<div class="muted">${esc(e.location)}</div>` : ""}
  ${bullets(e.bullets)}
</div>`
    )
    .join("");

  const projectsHtml = projects
    .map(
      (p) => `<div class="item">
  <div class="row"><strong>${esc(p.name)}</strong>${safeUrl(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(shortUrl(p.url))}</a>` : ""}</div>
  ${p.tech?.length ? `<div class="muted">${p.tech.map(esc).join(", ")}</div>` : ""}
  ${bullets(p.bullets)}
</div>`
    )
    .join("");

  const educationHtml = education
    .map(
      (e) => `<div class="item">
  <div class="row"><strong>${esc(e.degree)}${e.school ? `, ${esc(e.school)}` : ""}</strong><span>${esc(e.period)}</span></div>
  ${e.details ? `<div class="muted">${esc(e.details)}</div>` : ""}
</div>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name || "Resume")}</title>
<style>
@page{size:A4;margin:12mm}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:${t.font};font-size:${t.size};line-height:1.45;color:#111827;max-width:794px;margin:0 auto;padding:32px 40px;background:#fff}
a{color:inherit;text-decoration:none}
header{text-align:${t.headAlign};background:${t.headBg};color:${t.headText};padding:${t.headPad};border-radius:6px;margin-bottom:14px}
h1{font-size:2em;line-height:1.15}
.headline{color:${t.headMuted};margin-top:2px}
.contact{color:${t.headMuted};margin-top:6px;font-size:.92em;display:flex;flex-wrap:wrap;gap:4px 14px;justify-content:${t.headAlign === "center" ? "center" : "flex-start"}}
section{margin-top:12px}
h2{font-size:1em;text-transform:uppercase;letter-spacing:.08em;color:${t.accent};border-bottom:1px solid ${t.rule};padding-bottom:2px;margin-bottom:6px}
.item{margin-bottom:8px;break-inside:avoid}
.row{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
.row span,.muted{color:#4b5563;font-size:.92em}
ul{margin:3px 0 0 18px}
li{margin-bottom:1px}
p{margin:0}
@media print{body{padding:0;max-width:none}}
</style>
</head>
<body>
<header>
  <h1>${esc(name)}</h1>
  ${headline ? `<div class="headline">${esc(headline)}</div>` : ""}
  ${contact.length ? `<div class="contact">${contact.map((c) => `<span>${c}</span>`).join("")}</div>` : ""}
</header>
${section("Summary", summary ? `<p>${esc(summary)}</p>` : "")}
${section("Skills", skills.length ? `<p>${skills.map(esc).join(", ")}</p>` : "")}
${section("Experience", experienceHtml)}
${section("Projects", projectsHtml)}
${section("Education", educationHtml)}
${section("Certifications", bullets(certifications))}
</body>
</html>`;
};

// Opens the print dialog for the HTML (choose "Save as PDF" as the destination)
export const printHtml = (html) => {
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  iframe.srcdoc = html;
  iframe.onload = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 2000);
  };
  document.body.appendChild(iframe);
};
