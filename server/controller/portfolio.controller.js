import fs from "fs";
import User from "../models/user.model.js";
import { askAi } from "../services/openRouter.service.js";
import { extractPdfText } from "../services/pdf.service.js";
import { fetchGithub } from "../services/github.service.js";

const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

const str = (v, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const strList = (v, maxItems, maxLen = 60) =>
  Array.isArray(v) ? v.map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems) : [];

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/[^\s"'<>]+$/i;

// Builds portfolio content from the resume and/or the connected GitHub account.
export const generatePortfolio = async (req, res) => {
  const filepath = req.file?.path;
  try {
    const user = await User.findById(req.userId).select("name githubUsername").lean();
    if (!user) return res.status(404).json({ message: "User not found." });

    let resumeText = "";
    if (req.file) {
      resumeText = await extractPdfText(filepath);
      if (!resumeText) {
        return res.status(400).json({ message: "Could not read any text from this PDF." });
      }
    }

    let github = null;
    if (user.githubUsername) {
      try {
        github = await fetchGithub(user.githubUsername);
      } catch (error) {
        console.error("GitHub fetch failed for portfolio:", error.message);
        // continue without GitHub if the resume is available
        if (!resumeText) {
          return res.status(error.status || 502).json({ message: error.message });
        }
      }
    }

    if (!resumeText && !github) {
      return res.status(400).json({ message: "Upload your resume or connect your GitHub account first." });
    }

    const repoSummary = github
      ? github.repos.map((r) => ({
          name: r.name,
          description: r.description,
          language: r.language,
          topics: r.topics,
          stars: r.stars,
        }))
      : [];

    const messages = [
      {
        role: "system",
        content: `
You are a professional portfolio writer. Create the content for a personal portfolio website from the RESUME and GITHUB data given.

Strict rules:
- Use ONLY facts found in the data. NEVER invent jobs, degrees, skills, numbers, awards or links.
- "about": first person, 3 to 4 sentences, confident but honest.
- "headline": one short line, for example "Full Stack Developer | React, Node.js".
- "projects": choose the 3 to 6 strongest from the resume projects and the GitHub repositories. Each description is 1 to 2 sentences. If a project is a GitHub repository, set "repo" to its exact repository name, otherwise use an empty string.
- "skills": up to 15, only from the data.
- "experience" and "education": only if present in the resume, otherwise empty arrays.
- Leave "email" and "linkedin" empty unless they appear in the resume.

Return ONLY valid JSON in this format:

{
  "name": "string",
  "headline": "string",
  "about": "string",
  "skills": ["string"],
  "projects": [ { "name": "string", "description": "string", "tech": ["string"], "repo": "string" } ],
  "experience": [ { "title": "string", "company": "string", "period": "string", "summary": "string" } ],
  "education": [ { "degree": "string", "school": "string", "period": "string" } ],
  "contact": { "email": "string", "linkedin": "string" }
}
`,
      },
      {
        role: "user",
        content: `RESUME:\n${resumeText ? resumeText.slice(0, 8000) : "(not provided)"}\n\nGITHUB REPOSITORIES:\n${
          repoSummary.length ? JSON.stringify(repoSummary) : "(not connected)"
        }`,
      },
    ];

    const parsed = parseJson(await askAi(messages));

    // Links come from GitHub itself, never from the AI
    const repoByName = new Map((github?.repos || []).map((r) => [r.name.toLowerCase(), r]));

    const projects = (Array.isArray(parsed.projects) ? parsed.projects : [])
      .filter((p) => p && str(p.name))
      .slice(0, 6)
      .map((p) => {
        const repo = repoByName.get(str(p.repo).toLowerCase());
        return {
          name: str(p.name, 80),
          description: str(p.description, 300),
          tech: strList(p.tech, 8, 30),
          url: repo?.url || "",
        };
      });

    const email = str(parsed.contact?.email, 100);
    const linkedin = str(parsed.contact?.linkedin, 200);

    return res.json({
      name: str(parsed.name, 80) || user.name,
      headline: str(parsed.headline, 120),
      about: str(parsed.about, 900),
      skills: strList(parsed.skills, 15),
      projects,
      experience: (Array.isArray(parsed.experience) ? parsed.experience : []).slice(0, 6).map((e) => ({
        title: str(e?.title, 100),
        company: str(e?.company, 100),
        period: str(e?.period, 50),
        summary: str(e?.summary, 300),
      })),
      education: (Array.isArray(parsed.education) ? parsed.education : []).slice(0, 4).map((e) => ({
        degree: str(e?.degree, 120),
        school: str(e?.school, 120),
        period: str(e?.period, 50),
      })),
      contact: {
        email: EMAIL_RE.test(email) ? email : "",
        linkedin: LINKEDIN_RE.test(linkedin) ? linkedin : "",
        github: github?.profile.url || "",
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to build portfolio: ${error.message}` });
  } finally {
    if (filepath && fs.existsSync(filepath)) fs.unlinkSync(filepath);
  }
};
