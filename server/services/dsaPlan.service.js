import DsaPlan from "../models/dsaPlan.model.js";
import DsaProgress from "../models/dsaProgress.model.js";
import { PROBLEM_BY_ID, leetcodeSearchUrl } from "../data/dsaProblems.js";
import { dateKey, shiftKey } from "./streak.service.js";

export const DSA_PASS_SCORE = 6; // out of 10, an attempt at or above this counts as solved
export const REVIEW_INTERVALS = [3, 7, 21]; // days until each revision: after solving, then after each good revision
export const FAILED_REVIEW_DAYS = 2; // a failed revision comes back sooner
const MAX_TODAY_SHOWN = 10;
const MAX_REVISIONS_SHOWN = 10;

/* ------------------------------ pure functions ------------------------------ */

export const daysBetween = (fromKey, toKey) => {
  const parse = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((parse(toKey) - parse(fromKey)) / 86400000);
};

// Where a problem sits in the plan, as a day number (1 to days)
export const scheduledDay = (index, total, days) => Math.floor((index * days) / total) + 1;

// What the next attempt does to a problem's progress.
// An attempt that passes marks it solved and schedules its first revision.
// Revising a solved problem: a pass pushes the next revision further out, a fail brings it back sooner.
export const applyAttempt = (progress, { passed, score, today }) => {
  const wasSolved = Boolean(progress.firstSolvedDate);
  const next = {
    attempts: (progress.attempts || 0) + 1,
    lastScore: score,
    bestScore: Math.max(progress.bestScore || 0, score),
    lastAttemptDate: today,
    firstSolvedDate: progress.firstSolvedDate,
    reviewStage: progress.reviewStage || 0,
    nextReview: progress.nextReview,
  };
  let isRevision = false;

  if (!wasSolved) {
    if (passed) {
      next.firstSolvedDate = today;
      next.reviewStage = 0;
      next.nextReview = shiftKey(today, REVIEW_INTERVALS[0]);
    }
  } else {
    isRevision = true;
    if (passed) {
      next.reviewStage = Math.min((progress.reviewStage || 0) + 1, REVIEW_INTERVALS.length);
      next.nextReview = next.reviewStage >= REVIEW_INTERVALS.length ? undefined : shiftKey(today, REVIEW_INTERVALS[next.reviewStage]);
    } else {
      next.reviewStage = 0;
      next.nextReview = shiftKey(today, FAILED_REVIEW_DAYS);
    }
  }
  return { next, isRevision };
};

export const statusOf = (progress) => {
  if (!progress) return "new";
  if (progress.firstSolvedDate) return "solved";
  return progress.attempts > 0 ? "attempted" : "new";
};

// Works out where the user is in the plan today. Pure: the caller supplies the data.
export const computePlanState = ({ plan, progressMap, today }) => {
  const total = plan.problemIds.length;
  const isSolved = (id) => Boolean(progressMap.get(id)?.firstSolvedDate);

  const solvedIds = plan.problemIds.filter(isSolved);
  const done = solvedIds.length;
  const unsolved = plan.problemIds.filter((id) => !isSolved(id));

  const rawDay = Math.max(0, daysBetween(plan.startDate, today)); // 0 on the first day
  const ended = rawDay >= plan.days;
  const dayNumber = Math.min(rawDay + 1, plan.days);

  // How many problems should be finished by the end of today / by the end of yesterday
  const expectedToday = ended ? total : Math.min(total, Math.ceil((total * (rawDay + 1)) / plan.days));
  const expectedBefore = ended ? total : Math.min(total, Math.ceil((total * rawDay) / plan.days));

  const target = Math.max(0, expectedToday - done); // what to solve today to stay on track (includes any backlog)
  const behind = Math.max(0, expectedBefore - done); // already overdue before today
  const completed = done === total;

  const todayIds = unsolved.slice(0, Math.min(target, MAX_TODAY_SHOWN));
  const optionalIds = target === 0 && unsolved.length > 0 ? [unsolved[0]] : [];

  const solvedToday = solvedIds.filter((id) => progressMap.get(id).firstSolvedDate === today).length;

  // Revisions cover every problem the user has solved, not only this plan
  const revisions = [...progressMap.values()]
    .filter((p) => p.firstSolvedDate && p.nextReview && p.nextReview <= today)
    .sort((a, b) => (a.nextReview < b.nextReview ? -1 : 1));

  const patterns = new Map();
  plan.problemIds.forEach((id) => {
    const pattern = PROBLEM_BY_ID.get(id)?.pattern;
    if (!pattern) return;
    const entry = patterns.get(pattern) || { pattern, total: 0, solved: 0 };
    entry.total++;
    if (isSolved(id)) entry.solved++;
    patterns.set(pattern, entry);
  });

  return {
    day: dayNumber,
    days: plan.days,
    total,
    done,
    solvedToday,
    target,
    behind,
    ended,
    completed,
    todayIds,
    optionalIds,
    revisionIds: revisions.slice(0, MAX_REVISIONS_SHOWN).map((p) => p.problemId),
    revisionsDue: revisions.length,
    patternProgress: [...patterns.values()],
  };
};

/* ----------------------------- shaping for the API ----------------------------- */

export const problemCard = (id, progress, today = dateKey()) => {
  const p = PROBLEM_BY_ID.get(id);
  if (!p) return null;
  return {
    id: p.id,
    title: p.title,
    pattern: p.pattern,
    difficulty: p.difficulty,
    level: p.level,
    status: statusOf(progress),
    attempts: progress?.attempts || 0,
    bestScore: progress?.bestScore || 0,
    nextReview: progress?.nextReview || null,
    mastered: Boolean(progress?.firstSolvedDate && !progress?.nextReview),
    revisionDue: Boolean(progress?.firstSolvedDate && progress?.nextReview && progress.nextReview <= today),
    link: leetcodeSearchUrl(p.title),
  };
};

/* ----------------------------- loading from the database ----------------------------- */

export const loadProgressMap = async (userId) => {
  const docs = await DsaProgress.find({ userId }).lean();
  return new Map(docs.map((d) => [d.problemId, d]));
};

export const getActivePlan = (userId) => DsaPlan.findOne({ userId, status: "active" }).sort({ createdAt: -1 }).lean();

// Everything the plan screen, dashboard and reminders need
export const loadPlanState = async (userId, today = dateKey()) => {
  const plan = await getActivePlan(userId);
  if (!plan) return null;
  const progressMap = await loadProgressMap(userId);
  const state = computePlanState({ plan, progressMap, today });
  return { plan, progressMap, state, today };
};
