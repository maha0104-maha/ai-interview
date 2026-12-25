import Interview from "../models/interview.model.js";
import DailySubmission from "../models/dailySubmission.model.js";
import DsaAttempt from "../models/dsaAttempt.model.js";

// Days roll over at midnight in this timezone (set APP_TIMEZONE in .env to change)
const TZ = process.env.APP_TIMEZONE || "Asia/Kolkata";

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "2026-12-20" for the given moment, in the app timezone
export const dateKey = (date = new Date()) => formatter.format(date);

// Moves a YYYY-MM-DD key forward or backward by whole days
export const shiftKey = (key, days) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

// The last n day keys, oldest first, ending today
export const lastDays = (n, today = dateKey()) =>
  Array.from({ length: n }, (_, i) => shiftKey(today, i - (n - 1)));

// Current streak counts back from today. If you have not practised yet today,
// the streak is still alive as long as you practised yesterday.
export const computeStreaks = (dayKeys, today = dateKey()) => {
  const days = new Set(dayKeys);

  let cursor = days.has(today) ? today : shiftKey(today, -1);
  let current = 0;
  while (days.has(cursor)) {
    current++;
    cursor = shiftKey(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const key of [...days].sort()) {
    run = previous && shiftKey(previous, 1) === key ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = key;
  }

  return { current, longest };
};

// How many practice sessions the user did on each day (interviews + daily challenges)
export const getPracticeCounts = async (userId) => {
  const [interviews, submissions, sheetAttempts] = await Promise.all([
    Interview.find({ userId, status: "completed" }).select("createdAt").lean(),
    DailySubmission.find({ userId }).select("date").lean(),
    DsaAttempt.find({ userId, passed: true }).select("date").lean(),
  ]);

  const counts = new Map();
  const add = (key) => counts.set(key, (counts.get(key) || 0) + 1);
  interviews.forEach((i) => add(dateKey(new Date(i.createdAt))));
  submissions.forEach((s) => add(s.date));
  sheetAttempts.forEach((a) => add(a.date));
  return counts;
};

export const buildActivity = (counts, today = dateKey()) => {
  const { current, longest } = computeStreaks([...counts.keys()], today);
  const week = lastDays(7, today).map((date) => ({ date, count: counts.get(date) || 0 }));
  return { streak: { current, longest }, week };
};
