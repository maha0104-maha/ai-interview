import CompanyRun from "../models/companyRun.model.js";
import AptitudeTest from "../models/aptitudeTest.model.js";
import { COMPANIES, PASS_SCORE, getCompany, getRoundConfig } from "../config/companies.js";
import { applyRoundResult, buildRounds, summarizeRun } from "../services/rounds.service.js";
import { askAi } from "../services/openRouter.service.js";

const GRACE_SEC = 90; // extra time allowed for the final submit request
const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

const publicRounds = (run) =>
  run.rounds.map((r) => {
    const cfg = getRoundConfig(run.company, r.key);
    return {
      key: r.key,
      title: r.title,
      type: r.type,
      mode: cfg?.mode || null,
      description: cfg?.description || "",
      status: r.status,
      score: r.score,
      attempts: r.attempts,
    };
  });

const publicRun = (run) => ({
  id: run._id,
  company: run.company,
  companyName: run.companyName,
  status: run.status,
  passScore: PASS_SCORE,
  rounds: publicRounds(run),
});

// Loads a run only if it belongs to the signed-in user
const findRun = async (req) => CompanyRun.findOne({ _id: req.params.id, userId: req.userId });

/* ------------------------------ list / create ------------------------------ */
export const listCompanies = async (req, res) => {
  return res.json(
    Object.entries(COMPANIES).map(([key, c]) => ({
      key,
      name: c.name,
      tagline: c.tagline,
      rounds: c.rounds.map((r) => ({ title: r.title, type: r.type })),
    }))
  );
};

export const listRuns = async (req, res) => {
  try {
    const runs = await CompanyRun.find({ userId: req.userId }).sort({ updatedAt: -1 }).limit(20).lean();
    return res.json(runs.map(summarizeRun));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load your rounds: ${error.message}` });
  }
};

export const createRun = async (req, res) => {
  try {
    const company = getCompany(req.body.company);
    if (!company) {
      return res.status(400).json({ message: "Please choose a valid company." });
    }

    // Keep one active run per company: continue it instead of starting a duplicate
    const existing = await CompanyRun.findOne({ userId: req.userId, company: req.body.company, status: "active" });
    if (existing) return res.json(publicRun(existing));

    const run = await CompanyRun.create({
      userId: req.userId,
      company: req.body.company,
      companyName: company.name,
      rounds: buildRounds(req.body.company),
    });
    return res.status(201).json(publicRun(run));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not start the rounds: ${error.message}` });
  }
};

export const getRun = async (req, res) => {
  try {
    const run = await findRun(req);
    if (!run) return res.status(404).json({ message: "Run not found." });
    return res.json(publicRun(run));
  } catch {
    return res.status(404).json({ message: "Run not found." });
  }
};

/* --------------------------------- aptitude -------------------------------- */
const generateAptitude = async (cfg, companyName) => {
  const messages = [
    {
      role: "system",
      content: `
You are writing an aptitude test for a ${companyName} style online assessment.

Create exactly ${cfg.count} multiple-choice questions: 4 quantitative (percentages, ratios, time and work, speed and distance, probability), 3 logical reasoning (series, puzzles, seating, deduction) and 3 verbal (grammar, vocabulary, sentence correction).

Rules:
- Each question has exactly 4 options and exactly ONE correct answer.
- Questions must be solvable in about 1 to 2 minutes without a calculator.
- Double check every answer. Do not write questions with ambiguous or multiple correct answers.
- "answerIndex" is the 0-based index of the correct option.
- "explanation" is one or two sentences showing how to get the answer.

Return ONLY valid JSON:

{ "questions": [ { "category": "quantitative|logical|verbal", "question": "...", "options": ["A", "B", "C", "D"], "answerIndex": 0, "explanation": "..." } ] }
`,
    },
    { role: "user", content: "Generate the test." },
  ];

  const attempt = async () => {
    const parsed = parseJson(await askAi(messages));
    const list = Array.isArray(parsed.questions) ? parsed.questions : [];
    const seen = new Set();
    return list
      .filter(
        (q) =>
          q &&
          typeof q.question === "string" &&
          q.question.trim() &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          q.options.every((o) => typeof o === "string" && o.trim()) &&
          new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4 && // no duplicate options
          Number.isInteger(q.answerIndex) &&
          q.answerIndex >= 0 &&
          q.answerIndex <= 3
      )
      .filter((q) => {
        const key = q.question.trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((q) => ({
        category: typeof q.category === "string" ? q.category.toLowerCase() : "general",
        question: q.question.trim(),
        options: q.options.map((o) => o.trim()),
        answerIndex: q.answerIndex,
        explanation: typeof q.explanation === "string" ? q.explanation.trim() : "",
      }));
  };

  let questions = [];
  try {
    questions = await attempt();
  } catch (error) {
    console.error("Aptitude JSON parse failed, retrying:", error.message);
  }
  if (questions.length < cfg.count) {
    try {
      const retried = await attempt();
      if (retried.length > questions.length) questions = retried;
    } catch (error) {
      console.error("Aptitude retry failed:", error.message);
    }
  }
  // Accept a slightly short test rather than failing, but not a tiny one
  if (questions.length < Math.ceil(cfg.count * 0.8)) {
    throw new Error("The AI could not prepare a valid test. Please try again.");
  }
  return questions.slice(0, cfg.count);
};

const loadAptitudeRound = async (req) => {
  const run = await findRun(req);
  if (!run) return { error: [404, "Run not found."] };

  const round = run.rounds.find((r) => r.key === req.params.key);
  const cfg = getRoundConfig(run.company, req.params.key);
  if (!round || !cfg) return { error: [404, "Round not found."] };
  if (round.type !== "aptitude") return { error: [400, "This round is not an aptitude test."] };
  if (round.status === "locked") return { error: [400, "Pass the previous round to unlock this one."] };
  if (round.status === "passed") return { error: [400, "You already passed this round."] };
  return { run, round, cfg };
};

export const startAptitude = async (req, res) => {
  try {
    const loaded = await loadAptitudeRound(req);
    if (loaded.error) return res.status(loaded.error[0]).json({ message: loaded.error[1] });
    const { run, cfg } = loaded;

    const limit = cfg.minutes * 60;

    // Resume an unfinished test that has not run out of time
    let test = await AptitudeTest.findOne({ userId: req.userId, runId: run._id, roundKey: cfg.key, submitted: false });
    if (test && Date.now() - new Date(test.startedAt).getTime() > (limit + GRACE_SEC) * 1000) test = null;

    if (!test) {
      const questions = await generateAptitude(cfg, run.companyName);
      test = await AptitudeTest.create({
        userId: req.userId,
        runId: run._id,
        roundKey: cfg.key,
        timeLimitSec: limit,
        questions,
      });
    }

    const elapsed = Math.floor((Date.now() - new Date(test.startedAt).getTime()) / 1000);
    return res.json({
      timeLimitSec: limit,
      remainingSec: Math.max(0, limit - elapsed),
      // answers are NOT included
      questions: test.questions.map((q) => ({ category: q.category, question: q.question, options: q.options })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: error.message || "Could not start the test." });
  }
};

export const submitAptitude = async (req, res) => {
  try {
    const loaded = await loadAptitudeRound(req);
    if (loaded.error) return res.status(loaded.error[0]).json({ message: loaded.error[1] });
    const { run, cfg } = loaded;

    const test = await AptitudeTest.findOne({ userId: req.userId, runId: run._id, roundKey: cfg.key, submitted: false });
    if (!test) {
      return res.status(404).json({ message: "No test in progress. Please start the round again." });
    }

    const elapsed = (Date.now() - new Date(test.startedAt).getTime()) / 1000;
    if (elapsed > test.timeLimitSec + GRACE_SEC) {
      return res.status(400).json({ message: "Time is up for this test. Please start the round again." });
    }

    const raw = Array.isArray(req.body.answers) ? req.body.answers : [];
    const answers = test.questions.map((_, i) => (Number.isInteger(raw[i]) && raw[i] >= 0 && raw[i] <= 3 ? raw[i] : -1));
    const correct = test.questions.reduce((n, q, i) => n + (answers[i] === q.answerIndex ? 1 : 0), 0);
    const score = Math.round((correct / test.questions.length) * 100) / 10; // out of 10, one decimal

    test.answers = answers;
    test.score = score;
    test.submitted = true;
    await test.save();

    const result = applyRoundResult(run, cfg.key, score);
    await run.save();

    return res.json({
      ...result,
      correct,
      total: test.questions.length,
      review: test.questions.map((q, i) => ({
        category: q.category,
        question: q.question,
        options: q.options,
        correctIndex: q.answerIndex,
        yourIndex: answers[i],
        explanation: q.explanation,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not submit the test: ${error.message}` });
  }
};
