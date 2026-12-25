import fs from "fs";
import { extractPdfText } from "../services/pdf.service.js";
import { askAi } from "../services/openRouter.service.js";

const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

const toStringArray = (value) =>
  Array.isArray(value) ? value.filter((v) => typeof v === "string" && v.trim()) : [];

export const tailorResume = async (req, res) => {
  const filepath = req.file?.path;
  try {
    const jobDescription = (req.body.jobDescription || "").trim();

    if (!req.file) {
      return res.status(400).json({ message: "Please upload your resume (PDF)." });
    }
    if (jobDescription.length < 50) {
      return res
        .status(400)
        .json({ message: "Please paste the full job description (at least 50 characters)." });
    }

    const resumeText = await extractPdfText(filepath);
    if (!resumeText) {
      return res.status(400).json({ message: "Could not read any text from this PDF." });
    }

    const messages = [
      {
        role: "system",
        content: `
You are an expert resume coach helping a candidate tailor their resume to a job description.

Compare the RESUME with the JOB DESCRIPTION.

Strict rules:
- NEVER invent experience, skills, companies, numbers or projects that are not in the resume.
- If the job needs something the resume does not show, list it under "missingKeywords", do not add it to the resume text.
- Rewrite bullets using only facts already in the resume, using stronger action verbs and the job's own keywords where they truthfully apply.
- Keep each improved bullet to one line.
- matchScore is a whole number from 0 to 100 showing how well the resume fits the job.

Return ONLY valid JSON in this format:

{
  "matchScore": number,
  "summary": "3 to 4 line professional summary tailored to this job, using only resume facts",
  "matchedKeywords": ["keyword"],
  "missingKeywords": ["keyword"],
  "improvedBullets": [
    { "original": "bullet from the resume", "improved": "rewritten bullet" }
  ],
  "suggestions": ["short actionable tip"]
}

Give 3 to 6 improvedBullets and 3 to 5 suggestions.
`,
      },
      {
        role: "user",
        content: `RESUME:\n${resumeText.slice(0, 8000)}\n\nJOB DESCRIPTION:\n${jobDescription.slice(0, 5000)}`,
      },
    ];

    const parsed = parseJson(await askAi(messages));

    const score = Math.round(Number(parsed.matchScore));

    return res.json({
      matchScore: Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0,
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      matchedKeywords: toStringArray(parsed.matchedKeywords),
      missingKeywords: toStringArray(parsed.missingKeywords),
      improvedBullets: Array.isArray(parsed.improvedBullets)
        ? parsed.improvedBullets
            .filter((b) => b && typeof b.improved === "string")
            .map((b) => ({ original: String(b.original || ""), improved: b.improved }))
        : [],
      suggestions: toStringArray(parsed.suggestions),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to tailor resume: ${error.message}` });
  } finally {
    if (filepath && fs.existsSync(filepath)) fs.unlinkSync(filepath);
  }
};
