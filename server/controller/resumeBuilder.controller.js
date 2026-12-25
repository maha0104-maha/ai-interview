import fs from "fs";
import ResumeDoc from "../models/resumeDoc.model.js";
import User from "../models/user.model.js";
import { askAi } from "../services/openRouter.service.js";
import { extractPdfText } from "../services/pdf.service.js";
import { fetchGithub } from "../services/github.service.js";
import { TEMPLATE_IDS, cleanGaps, cleanResume, emptyResume } from "../services/resumeClean.js";

const MAX_RESUMES = 10;
const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

const publicDoc = (d) => ({
  id: d._id,
  title: d.title,
  template: d.template,
  targetRole: d.targetRole,
  data: d.data,
  gaps: d.gaps || [],
  updatedAt: d.updatedAt,
});

const find = (req) => ResumeDoc.findOne({ _id: req.params.id, userId: req.userId });

export const listResumes = async (req, res) => {
  try {
    const docs = await ResumeDoc.find({ userId: req.userId })
      .sort({ updatedAt: -1 })
      .select("title template targetRole updatedAt")
      .lean();
    return res.json(
      docs.map((d) => ({ id: d._id, title: d.title, template: d.template, targetRole: d.targetRole, updatedAt: d.updatedAt }))
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load your resumes: ${error.message}` });
  }
};

export const createResume = async (req, res) => {
  try {
    if ((await ResumeDoc.countDocuments({ userId: req.userId })) >= MAX_RESUMES) {
      return res.status(400).json({ message: `You can keep up to ${MAX_RESUMES} resumes. Delete one first.` });
    }

    const user = await User.findById(req.userId).select("name email").lean();
    const data = { ...emptyResume(), name: user?.name || "", email: user?.email || "" };

    const doc = await ResumeDoc.create({
      userId: req.userId,
      title: (typeof req.body.title === "string" && req.body.title.trim().slice(0, 80)) || "My Resume",
      data: cleanResume(data),
    });
    return res.status(201).json(publicDoc(doc));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not create the resume: ${error.message}` });
  }
};

export const getResume = async (req, res) => {
  try {
    const doc = await find(req);
    if (!doc) return res.status(404).json({ message: "Resume not found." });
    return res.json(publicDoc(doc));
  } catch {
    return res.status(404).json({ message: "Resume not found." });
  }
};

export const updateResume = async (req, res) => {
  try {
    const doc = await find(req);
    if (!doc) return res.status(404).json({ message: "Resume not found." });

    if (typeof req.body.title === "string" && req.body.title.trim()) doc.title = req.body.title.trim().slice(0, 80);
    if (TEMPLATE_IDS.includes(req.body.template)) doc.template = req.body.template;
    if (req.body.data !== undefined) {
      doc.data = cleanResume(req.body.data);
      doc.markModified("data");
    }
    await doc.save();
    return res.json(publicDoc(doc));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not save: ${error.message}` });
  }
};

export const deleteResume = async (req, res) => {
  try {
    const result = await ResumeDoc.deleteOne({ _id: req.params.id, userId: req.userId });
    if (!result.deletedCount) return res.status(404).json({ message: "Resume not found." });
    return res.json({ message: "Deleted." });
  } catch {
    return res.status(404).json({ message: "Resume not found." });
  }
};

/* --------------------------- AI draft for a target role --------------------------- */
export const generateResume = async (req, res) => {
  const filepath = req.file?.path;
  try {
    const targetRole = typeof req.body.targetRole === "string" ? req.body.targetRole.trim().slice(0, 100) : "";
    const jobDescription = typeof req.body.jobDescription === "string" ? req.body.jobDescription.trim().slice(0, 5000) : "";
    const useGithub = req.body.useGithub === true || req.body.useGithub === "true";

    if (!targetRole) {
      return res.status(400).json({ message: "Please enter the role you are applying for." });
    }
    if ((await ResumeDoc.countDocuments({ userId: req.userId })) >= MAX_RESUMES) {
      return res.status(400).json({ message: `You can keep up to ${MAX_RESUMES} resumes. Delete one first.` });
    }

    const user = await User.findById(req.userId).select("name email githubUsername").lean();

    let resumeText = "";
    if (req.file) {
      resumeText = await extractPdfText(filepath);
      if (!resumeText) {
        return res.status(400).json({ message: "Could not read any text from this PDF." });
      }
    }

    let github = null;
    if (useGithub && user?.githubUsername) {
      try {
        github = await fetchGithub(user.githubUsername);
      } catch (error) {
        console.error("GitHub fetch failed for resume:", error.message);
        if (!resumeText) return res.status(error.status || 502).json({ message: error.message });
      }
    }

    if (!resumeText && !github) {
      return res.status(400).json({
        message: "Upload your current resume or connect GitHub (and tick the GitHub option) so there is something to build from.",
      });
    }

    const repos = github
      ? github.repos.map((r) => ({ name: r.name, description: r.description, language: r.language, topics: r.topics }))
      : [];

    const messages = [
      {
        role: "system",
        content: `
You are an expert resume writer. Build a one-page, ATS-friendly resume for the TARGET ROLE using the candidate's RESUME and GITHUB data.

Strict rules:
- Use ONLY facts found in the data. NEVER invent employers, job titles, dates, degrees, certifications, numbers, tools or links.
- Rephrase bullets with strong action verbs. Use keywords from the JOB DESCRIPTION only where they are truthfully supported by the data.
- Each bullet is one line, under 25 words, and starts with an action verb.
- "summary": 2 to 3 sentences written for the target role.
- "skills": up to 20, the most relevant to the role first, only skills shown in the data.
- "projects": the 2 to 4 strongest, from the resume and the GitHub repositories. For a GitHub repository set "repo" to its exact name, otherwise use an empty string.
- Keep "experience" and "education" only if present in the data, otherwise empty arrays.
- "gaps": up to 6 skills or qualifications that the JOB DESCRIPTION or typical ${targetRole} roles require but the data does NOT show. For each: "why" (one sentence) and "howToLearn" (one concrete suggestion, such as a small project to build). NEVER add gap skills to the resume itself.
- Leave email, phone and linkedin empty unless they appear in the data.

Return ONLY valid JSON in this format:

{
  "resume": {
    "name": "string", "email": "string", "phone": "string", "location": "string",
    "linkedin": "string", "headline": "string", "summary": "string",
    "skills": ["string"],
    "experience": [ { "title": "string", "company": "string", "location": "string", "period": "string", "bullets": ["string"] } ],
    "projects": [ { "name": "string", "tech": ["string"], "repo": "string", "bullets": ["string"] } ],
    "education": [ { "degree": "string", "school": "string", "period": "string", "details": "string" } ],
    "certifications": ["string"]
  },
  "gaps": [ { "skill": "string", "why": "string", "howToLearn": "string" } ]
}
`,
      },
      {
        role: "user",
        content: `TARGET ROLE: ${targetRole}\n\nJOB DESCRIPTION:\n${jobDescription || "(not provided)"}\n\nRESUME:\n${
          resumeText ? resumeText.slice(0, 8000) : "(not provided)"
        }\n\nGITHUB REPOSITORIES:\n${repos.length ? JSON.stringify(repos) : "(not connected)"}`,
      },
    ];

    const parsed = parseJson(await askAi(messages));
    const r = parsed.resume || {};

    // Links come from GitHub itself, never from the AI
    const repoByName = new Map((github?.repos || []).map((x) => [x.name.toLowerCase(), x]));

    const links = [];
    if (github) links.push({ label: "GitHub", url: github.profile.url });
    if (typeof r.linkedin === "string" && /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i.test(r.linkedin.trim())) {
      links.push({ label: "LinkedIn", url: r.linkedin.trim() });
    }

    const data = cleanResume({
      ...r,
      name: r.name || user?.name,
      email: r.email,
      links,
      projects: (Array.isArray(r.projects) ? r.projects : []).map((p) => ({
        ...p,
        url: repoByName.get(String(p?.repo || "").toLowerCase())?.url || "",
      })),
    });

    const doc = await ResumeDoc.create({
      userId: req.userId,
      title: `${targetRole} resume`.slice(0, 80),
      targetRole,
      data,
      gaps: cleanGaps(parsed.gaps),
    });

    return res.status(201).json(publicDoc(doc));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to build the resume: ${error.message}` });
  } finally {
    if (filepath && fs.existsSync(filepath)) fs.unlinkSync(filepath);
  }
};
