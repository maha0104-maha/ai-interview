import { COMPANIES, PASS_SCORE } from "../config/companies.js";

export const buildRounds = (companyKey) =>
  COMPANIES[companyKey].rounds.map((r, i) => ({
    key: r.key,
    title: r.title,
    type: r.type,
    status: i === 0 ? "available" : "locked",
    score: 0,
    attempts: 0,
  }));

// Records a round's score on the run, unlocks the next round when passed.
// Changes the run in memory; the caller saves it.
export const applyRoundResult = (run, roundKey, score, { interviewId } = {}) => {
  const index = run.rounds.findIndex((r) => r.key === roundKey);
  if (index < 0) throw new Error("Round not found.");

  const round = run.rounds[index];
  const passed = score >= PASS_SCORE;

  round.score = Math.round(score * 10) / 10;
  round.attempts = (round.attempts || 0) + 1;
  round.status = passed ? "passed" : "failed";
  round.completedAt = new Date();
  if (interviewId) round.interviewId = interviewId;

  let nextTitle = null;
  if (passed) {
    const next = run.rounds[index + 1];
    if (next) {
      if (next.status === "locked") next.status = "available";
      nextTitle = next.title;
    } else {
      run.status = "completed";
    }
  }

  return {
    runId: String(run._id),
    passed,
    score: round.score,
    passScore: PASS_SCORE,
    nextTitle,
    runCompleted: run.status === "completed",
  };
};

export const summarizeRun = (run) => {
  const passed = run.rounds.filter((r) => r.status === "passed").length;
  const current = run.rounds.find((r) => r.status === "available" || r.status === "failed") || null;
  return {
    id: run._id,
    company: run.company,
    companyName: run.companyName,
    status: run.status,
    total: run.rounds.length,
    passed,
    currentTitle: current?.title || null,
    updatedAt: run.updatedAt,
  };
};
