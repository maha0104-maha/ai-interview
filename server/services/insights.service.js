import { PROBLEM_BY_ID } from "../data/dsaProblems.js";

const round1 = (n) => Math.round(n * 10) / 10;

const TIPS = {
  confidence: "Practise saying your answer out loud, and start with your conclusion before the details.",
  communication: "Use a simple structure for each answer: the point, the reason, then an example.",
  correctness: "Revise the fundamentals of the topics you missed, and use your DSA plan or a domain interview to practise them.",
};
const LABELS = { confidence: "Confidence", communication: "Communication", correctness: "Correctness" };

// Looks at your recent interviews and DSA attempts and points out what to work on.
// interviews: your latest completed interviews (with their questions). attempts: DSA attempts { problemId, score }.
export const buildInsights = (interviews, attempts = []) => {
  // only answers you actually gave are counted
  const values = { confidence: [], communication: [], correctness: [] };
  interviews.forEach((i) =>
    (i.questions || []).forEach((q) => {
      if (q.answer && String(q.answer).trim()) {
        values.confidence.push(q.confidence || 0);
        values.communication.push(q.communication || 0);
        values.correctness.push(q.correctness || 0);
      }
    })
  );

  let skills = null;
  const answered = values.correctness.length;
  if (answered >= 3) {
    const averages = {};
    Object.keys(values).forEach((k) => (averages[k] = round1(values[k].reduce((a, b) => a + b, 0) / answered)));
    const ranked = Object.entries(averages).sort((a, b) => a[1] - b[1]);
    const [lowKey, lowVal] = ranked[0];
    const [, highVal] = ranked[2];
    const clear = highVal - lowVal >= 0.5; // only call something a weak spot if it really stands out
    skills = {
      answered,
      ...averages,
      weakest: clear ? { key: lowKey, label: LABELS[lowKey], tip: TIPS[lowKey] } : null,
      strongest: clear ? { key: ranked[2][0], label: LABELS[ranked[2][0]] } : null,
    };
  }

  const byMode = new Map();
  interviews.forEach((i) => {
    const entry = byMode.get(i.mode) || { mode: i.mode, total: 0, count: 0 };
    entry.total += i.finalScore || 0;
    entry.count++;
    byMode.set(i.mode, entry);
  });
  const modes = [...byMode.values()]
    .map((m) => ({ mode: m.mode, average: round1(m.total / m.count), count: m.count }))
    .sort((a, b) => b.count - a.count);

  const byPattern = new Map();
  attempts.forEach((a) => {
    const pattern = PROBLEM_BY_ID.get(a.problemId)?.pattern;
    if (!pattern) return;
    const entry = byPattern.get(pattern) || { pattern, total: 0, count: 0 };
    entry.total += a.score || 0;
    entry.count++;
    byPattern.set(pattern, entry);
  });
  const weakPatterns = [...byPattern.values()]
    .filter((p) => p.count >= 2 && p.total / p.count < 7)
    .map((p) => ({ pattern: p.pattern, average: round1(p.total / p.count), attempts: p.count }))
    .sort((a, b) => a.average - b.average)
    .slice(0, 3);

  if (!skills && modes.length === 0 && weakPatterns.length === 0) return null;
  return { basedOn: interviews.length, skills, modes, weakPatterns };
};
