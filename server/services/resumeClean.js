// Every resume, whether written by the AI or typed by the user, passes through cleanResume.
// It enforces the shape and size, and keeps out unsafe links, so templates can trust the data.

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const PHONE_RE = /^[+\d][\d\s().-]{5,24}$/;
const HTTPS_RE = /^https:\/\/[^\s"'<>]+$/i;

const str = (v, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v, maxItems) => (Array.isArray(v) ? v.slice(0, maxItems) : []);
const strList = (v, maxItems, maxLen = 200) =>
  list(v, maxItems).map((x) => str(x, maxLen)).filter(Boolean);
const url = (v) => {
  const u = str(v, 300);
  return HTTPS_RE.test(u) ? u : "";
};

export const TEMPLATE_IDS = ["classic", "modern", "compact"];

export const emptyResume = () => ({
  name: "",
  email: "",
  phone: "",
  location: "",
  links: [],
  headline: "",
  summary: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
});

export const cleanResume = (input) => {
  const d = input && typeof input === "object" ? input : {};
  const email = str(d.email, 100);
  const phone = str(d.phone, 30);

  return {
    name: str(d.name, 80),
    email: EMAIL_RE.test(email) ? email : "",
    phone: PHONE_RE.test(phone) ? phone : "",
    location: str(d.location, 80),
    links: list(d.links, 5)
      .map((l) => ({ label: str(l?.label, 30), url: url(l?.url) }))
      .filter((l) => l.label && l.url),
    headline: str(d.headline, 120),
    summary: str(d.summary, 700),
    skills: strList(d.skills, 30, 40),
    experience: list(d.experience, 8)
      .map((e) => ({
        title: str(e?.title, 100),
        company: str(e?.company, 100),
        location: str(e?.location, 80),
        period: str(e?.period, 50),
        bullets: strList(e?.bullets, 8, 250),
      }))
      .filter((e) => e.title || e.company),
    projects: list(d.projects, 6)
      .map((p) => ({
        name: str(p?.name, 80),
        tech: strList(p?.tech, 10, 30),
        url: url(p?.url),
        bullets: strList(p?.bullets, 5, 250),
      }))
      .filter((p) => p.name),
    education: list(d.education, 5)
      .map((e) => ({
        degree: str(e?.degree, 120),
        school: str(e?.school, 120),
        period: str(e?.period, 50),
        details: str(e?.details, 200),
      }))
      .filter((e) => e.degree || e.school),
    certifications: strList(d.certifications, 8, 120),
  };
};

// Skills the job asks for that the candidate's data does not show
export const cleanGaps = (input) =>
  list(input, 6)
    .map((g) => ({
      skill: str(g?.skill, 60),
      why: str(g?.why, 200),
      howToLearn: str(g?.howToLearn, 250),
    }))
    .filter((g) => g.skill);
