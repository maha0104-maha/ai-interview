import DailyChallenge from "../models/dailyChallenge.model.js";
import DailySubmission from "../models/dailySubmission.model.js";
import { askAi } from "../services/openRouter.service.js";
import { buildActivity, dateKey, getPracticeCounts } from "../services/streak.service.js";

const TOPICS = [
  "arrays and hashing",
  "two pointers",
  "sliding window",
  "stack",
  "binary search",
  "linked list",
  "trees",
  "graphs (BFS or DFS)",
  "recursion and backtracking",
  "dynamic programming",
  "greedy",
  "heap and priority queue",
  "strings",
  "intervals",
];
const DIFFICULTIES = ["easy", "easy", "medium", "medium", "medium", "hard", "medium"];

const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());
const clampScore = (n) => Math.max(0, Math.min(10, Number(n) || 0));

// Same day number for everyone, so the topic rotates daily
const dayNumber = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
};

const generateChallenge = async (date) => {
  const n = dayNumber(date);
  const topic = TOPICS[n % TOPICS.length];
  const difficulty = DIFFICULTIES[n % DIFFICULTIES.length];

  const messages = [
    {
      role: "system",
      content: `
You are a senior engineer writing one data structures and algorithms interview problem.

Topic: ${topic}
Difficulty: ${difficulty}

Rules:
- A classic interview-style problem, clearly worded, with one correct best approach.
- Plain text, no markdown. Include: a 2 to 4 sentence statement, one example with input and output, and the key constraints.
- Do NOT include the solution, hints or complexity.

Return ONLY valid JSON:

{ "title": "short problem title", "question": "Problem statement. Example: ... Constraints: ..." }
`,
    },
    { role: "user", content: `Date: ${date}` },
  ];

  const parsed = parseJson(await askAi(messages));
  if (!parsed.title || !parsed.question) throw new Error("AI returned an incomplete problem.");

  try {
    const created = await DailyChallenge.create({
      date,
      title: String(parsed.title).trim(),
      question: String(parsed.question).trim(),
      difficulty,
      topic,
    });
    return created.toObject ? created.toObject() : created;
  } catch (error) {
    // Two people opened the page at the same moment: use the one that was saved first
    if (error.code === 11000) return DailyChallenge.findOne({ date }).lean();
    throw error;
  }
};

const publicChallenge = (c) => ({
  date: c.date,
  title: c.title,
  question: c.question,
  difficulty: c.difficulty,
  topic: c.topic,
});

const publicSubmission = (s) =>
  s
    ? {
        score: s.score,
        feedback: s.feedback,
        idealApproach: s.idealApproach,
        explanation: s.explanation,
        code: s.code,
      }
    : null;

export const getDaily = async (req, res) => {
  try {
    const today = dateKey();

    let challenge = await DailyChallenge.findOne({ date: today }).lean();
    if (!challenge) challenge = await generateChallenge(today);

    const submission = await DailySubmission.findOne({ userId: req.userId, date: today }).lean();
    const activity = buildActivity(await getPracticeCounts(req.userId), today);

    return res.json({
      challenge: publicChallenge(challenge),
      submission: publicSubmission(submission),
      streak: activity.streak,
      week: activity.week,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load today's challenge: ${error.message}` });
  }
};

export const submitDaily = async (req, res) => {
  try {
    const today = dateKey();
    const explanation = typeof req.body.explanation === "string" ? req.body.explanation.trim().slice(0, 4000) : "";
    const code = typeof req.body.code === "string" ? req.body.code.trim().slice(0, 6000) : "";

    if (!explanation && !code) {
      return res.status(400).json({ message: "Please explain your approach or write some code." });
    }

    const existing = await DailySubmission.findOne({ userId: req.userId, date: today }).lean();
    if (existing) {
      return res.status(409).json({ message: "You already submitted today's challenge.", submission: publicSubmission(existing) });
    }

    const challenge = await DailyChallenge.findOne({ date: today }).lean();
    if (!challenge) {
      return res.status(404).json({ message: "Today's challenge is not ready yet. Please reload the page." });
    }

    const messages = [
      {
        role: "system",
        content: `
You are a senior engineer evaluating a candidate's solution to a DSA problem.
The answer has an "Explanation" and a "Code" section.

Score from 0 to 10 based on: correct approach, working code, edge cases, and correct time and space complexity.

Rules:
- Be realistic. A missing, wrong or brute-force-only solution without reasoning scores low.
- feedback: at most 25 words, honest and specific to their answer.
- idealApproach: at most 60 words describing the best approach with its time and space complexity.

Return ONLY valid JSON:

{ "score": number, "feedback": "string", "idealApproach": "string" }
`,
      },
      {
        role: "user",
        content: `
Problem: ${challenge.title}
${challenge.question}

Explanation:
${explanation || "(none)"}

Code:
${code || "(none)"}
`,
      },
    ];

    const parsed = parseJson(await askAi(messages));

    let saved;
    try {
      saved = await DailySubmission.create({
        userId: req.userId,
        date: today,
        explanation,
        code,
        score: clampScore(parsed.score),
        feedback: String(parsed.feedback || "Thanks for your answer."),
        idealApproach: String(parsed.idealApproach || ""),
      });
    } catch (error) {
      if (error.code === 11000) {
        const again = await DailySubmission.findOne({ userId: req.userId, date: today }).lean();
        return res.status(409).json({ message: "You already submitted today's challenge.", submission: publicSubmission(again) });
      }
      throw error;
    }

    const activity = buildActivity(await getPracticeCounts(req.userId), today);

    return res.status(201).json({
      submission: publicSubmission(saved),
      streak: activity.streak,
      week: activity.week,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not submit: ${error.message}` });
  }
};
