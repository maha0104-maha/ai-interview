import DsaPlan from "../models/dsaPlan.model.js";
import DsaProgress from "../models/dsaProgress.model.js";
import DsaAttempt from "../models/dsaAttempt.model.js";
import DsaProblemText from "../models/dsaProblemText.model.js";
import { askAi } from "../services/openRouter.service.js";
import { dateKey } from "../services/streak.service.js";
import {
  DSA_PASS_SCORE,
  REVIEW_INTERVALS,
  applyAttempt,
  loadPlanState,
  loadProgressMap,
  problemCard,
  scheduledDay,
  statusOf,
} from "../services/dsaPlan.service.js";
import { PATTERN_ORDER, PROBLEMS, PROBLEM_BY_ID, SHEETS, buildOrder, getSheet, leetcodeSearchUrl, patternCounts } from "../data/dsaProblems.js";

const MIN_DAYS = 7;
const MAX_DAYS = 730;
const MIN_PROBLEMS = 5;

const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());
const clampScore = (n) => Math.max(0, Math.min(10, Number(n) || 0));

/* ---------------------------------- sheets ---------------------------------- */
export const getSheets = (req, res) => {
  return res.json({
    sheets: SHEETS.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      count: buildOrder(s.id).length,
      patterns: patternCounts(s.id),
    })),
  });
};

/* ----------------------------------- plan ----------------------------------- */
export const createPlan = async (req, res) => {
  try {
    const sheet = getSheet(req.body.sheet);
    if (!sheet) return res.status(400).json({ message: "Please choose a sheet." });

    const days = Number(req.body.days);
    if (!Number.isInteger(days) || days < MIN_DAYS || days > MAX_DAYS) {
      return res.status(400).json({ message: `Plan length must be between ${MIN_DAYS} and ${MAX_DAYS} days.` });
    }

    const patterns = Array.isArray(req.body.patterns) ? [...new Set(req.body.patterns)] : [];
    if (patterns.some((p) => !PATTERN_ORDER.includes(p))) {
      return res.status(400).json({ message: "One of the chosen patterns is not valid." });
    }

    const problemIds = buildOrder(sheet.id, patterns);
    if (problemIds.length < MIN_PROBLEMS) {
      return res.status(400).json({ message: `That choice has only ${problemIds.length} problems. Pick more patterns or a bigger sheet.` });
    }

    // One active plan at a time: the old one is kept as history
    await DsaPlan.updateMany({ userId: req.userId, status: "active" }, { status: "archived" });

    const plan = await DsaPlan.create({
      userId: req.userId,
      name: `${sheet.name} sheet${patterns.length ? `, ${patterns.length} pattern${patterns.length > 1 ? "s" : ""}` : ""} in ${days} days`,
      sheet: sheet.id,
      patterns,
      days,
      startDate: dateKey(),
      problemIds,
    });

    return res.status(201).json({ id: plan._id, total: problemIds.length });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not create the plan: ${error.message}` });
  }
};

export const getPlan = async (req, res) => {
  try {
    const loaded = await loadPlanState(req.userId);
    if (!loaded) return res.json({ plan: null });

    const { plan, progressMap, state } = loaded;
    const card = (id) => problemCard(id, progressMap.get(id));

    return res.json({
      plan: { id: plan._id, name: plan.name, sheet: plan.sheet, patterns: plan.patterns, days: plan.days, startDate: plan.startDate },
      state: {
        day: state.day,
        days: state.days,
        total: state.total,
        done: state.done,
        solvedToday: state.solvedToday,
        target: state.target,
        behind: state.behind,
        ended: state.ended,
        completed: state.completed,
        revisionsDue: state.revisionsDue,
      },
      today: state.todayIds.map(card),
      optional: state.optionalIds.map(card),
      revisions: state.revisionIds.map(card),
      patternProgress: state.patternProgress,
      // every problem in study order, with the day it is planned for
      problems: plan.problemIds.map((id, i) => ({ ...card(id), plannedDay: scheduledDay(i, plan.problemIds.length, plan.days) })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load your plan: ${error.message}` });
  }
};

export const deletePlan = async (req, res) => {
  try {
    await DsaPlan.updateMany({ userId: req.userId, status: "active" }, { status: "archived" });
    return res.json({ plan: null });
  } catch (error) {
    return res.status(500).json({ message: `Could not remove the plan: ${error.message}` });
  }
};

/* ------------------------------ browsing problems ------------------------------ */
export const listProblems = async (req, res) => {
  try {
    const sheet = getSheet(req.query.sheet) || getSheet("master");
    const patterns = typeof req.query.patterns === "string" && req.query.patterns ? req.query.patterns.split(",") : [];
    const progressMap = await loadProgressMap(req.userId);
    return res.json(buildOrder(sheet.id, patterns).map((id) => problemCard(id, progressMap.get(id))));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load problems: ${error.message}` });
  }
};

/* ------------------------------ one problem ------------------------------ */
// The statement is written by AI once per problem and then stored for everyone.
const getStatement = async (problem) => {
  const cached = await DsaProblemText.findOne({ problemId: problem.id }).lean();
  if (cached) return cached.statement;

  const messages = [
    {
      role: "system",
      content: `
You write coding interview problem statements.

Write the standard statement for the classic problem titled "${problem.title}" (pattern: ${problem.pattern}, difficulty: ${problem.difficulty}).

Rules:
- Plain text, no markdown.
- Include: a clear 2 to 4 sentence statement, one or two examples with input and output, and the key constraints.
- Do NOT include the solution, hints or complexity.
- If you do not know a standard problem with this exact title, write a faithful problem that fits the title and the pattern.

Return ONLY valid JSON: { "statement": "..." }
`,
    },
    { role: "user", content: problem.title },
  ];

  const parsed = parseJson(await askAi(messages));
  const statement = typeof parsed.statement === "string" ? parsed.statement.trim() : "";
  if (!statement) throw new Error("The AI returned an empty statement.");

  try {
    await DsaProblemText.create({ problemId: problem.id, statement });
  } catch (error) {
    if (error.code === 11000) {
      const winner = await DsaProblemText.findOne({ problemId: problem.id }).lean();
      if (winner) return winner.statement;
    } else {
      throw error;
    }
  }
  return statement;
};

export const getProblem = async (req, res) => {
  try {
    const problem = PROBLEM_BY_ID.get(req.params.id);
    if (!problem) return res.status(404).json({ message: "Problem not found." });

    const progress = await DsaProgress.findOne({ userId: req.userId, problemId: problem.id }).lean();
    const history = await DsaAttempt.find({ userId: req.userId, problemId: problem.id }).sort({ createdAt: -1 }).limit(5).select("date score passed isRevision feedback").lean();

    let statement = null;
    let statementError = "";
    try {
      statement = await getStatement(problem);
    } catch (error) {
      console.error("Statement generation failed:", error.message);
      statementError = "The statement could not be written right now. You can still solve it on LeetCode with the link above.";
    }

    const today = dateKey();
    return res.json({
      problem: { ...problemCard(problem.id, progress), link: leetcodeSearchUrl(problem.title) },
      statement,
      statementError,
      isRevision: Boolean(progress?.firstSolvedDate),
      revisionDue: Boolean(progress?.firstSolvedDate && progress?.nextReview && progress.nextReview <= today),
      notes: progress?.notes || "",
      lastFeedback: progress?.lastFeedback || "",
      lastIdealApproach: progress?.lastIdealApproach || "",
      history: history.map((h) => ({ date: h.date, score: h.score, passed: h.passed, isRevision: h.isRevision, feedback: h.feedback })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load the problem: ${error.message}` });
  }
};

/* ------------------ verified attempt (no plain tick marks) ------------------ */
export const submitAttempt = async (req, res) => {
  try {
    const problem = PROBLEM_BY_ID.get(req.params.id);
    if (!problem) return res.status(404).json({ message: "Problem not found." });

    const explanation = typeof req.body.explanation === "string" ? req.body.explanation.trim().slice(0, 4000) : "";
    const code = typeof req.body.code === "string" ? req.body.code.trim().slice(0, 6000) : "";
    if (explanation.length < 20 && !code) {
      return res.status(400).json({ message: "Explain your approach in a few sentences, or write your code, so it can be checked." });
    }

    let statement;
    try {
      statement = await getStatement(problem);
    } catch (error) {
      console.error(error);
      return res.status(502).json({ message: "Could not prepare this problem to check your answer. Please try again." });
    }

    const messages = [
      {
        role: "system",
        content: `
You are a senior engineer checking a candidate's solution to a DSA problem. The answer has an "Explanation" and a "Code" section.

Score from 0 to 10 for: a correct approach, code that logically works, edge cases, and correct time and space complexity.

Rules:
- Be realistic. A missing, wrong or brute-force-only solution without reasoning scores low. 6 or more means a solid, acceptable solution.
- feedback: at most 25 words, specific to their answer.
- idealApproach: at most 60 words describing the best approach with its time and space complexity.

Return ONLY valid JSON:

{ "score": number, "feedback": "string", "idealApproach": "string" }
`,
      },
      {
        role: "user",
        content: `
Problem: ${problem.title}
${statement}

Explanation:
${explanation || "(none)"}

Code:
${code || "(none)"}
`,
      },
    ];

    const parsed = parseJson(await askAi(messages));
    const score = clampScore(parsed.score);
    const passed = score >= DSA_PASS_SCORE;
    const feedback = String(parsed.feedback || "Thanks for your answer.").slice(0, 300);
    const idealApproach = String(parsed.idealApproach || "").slice(0, 500);
    const today = dateKey();

    let progress = await DsaProgress.findOne({ userId: req.userId, problemId: problem.id });
    const before = progress ? statusOf(progress) : "new";
    const { next, isRevision } = applyAttempt(progress || {}, { passed, score, today });

    if (!progress) {
      progress = await DsaProgress.create({ userId: req.userId, problemId: problem.id, ...next, lastFeedback: feedback, lastIdealApproach: idealApproach });
    } else {
      Object.assign(progress, next, { lastFeedback: feedback, lastIdealApproach: idealApproach });
      await progress.save();
    }

    await DsaAttempt.create({ userId: req.userId, problemId: problem.id, date: today, score, passed, isRevision, explanation, code, feedback });

    return res.status(201).json({
      score,
      passed,
      feedback,
      idealApproach,
      passScore: DSA_PASS_SCORE,
      isRevision,
      newlySolved: passed && before !== "solved",
      status: statusOf(progress),
      nextReview: progress.nextReview || null,
      mastered: Boolean(progress.firstSolvedDate && !progress.nextReview),
      reviewStage: progress.reviewStage,
      reviewSteps: REVIEW_INTERVALS.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not check your answer: ${error.message}` });
  }
};

/* ----------------------------------- notes ----------------------------------- */
export const saveNotes = async (req, res) => {
  try {
    const problem = PROBLEM_BY_ID.get(req.params.id);
    if (!problem) return res.status(404).json({ message: "Problem not found." });

    const notes = typeof req.body.notes === "string" ? req.body.notes.slice(0, 3000) : "";
    let progress = await DsaProgress.findOne({ userId: req.userId, problemId: problem.id });
    if (!progress) {
      progress = await DsaProgress.create({ userId: req.userId, problemId: problem.id, notes });
    } else {
      progress.notes = notes;
      await progress.save();
    }
    return res.json({ notes });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not save notes: ${error.message}` });
  }
};

// For other controllers
export const TOTAL_PROBLEMS = PROBLEMS.length;
