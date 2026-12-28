import Interview from "../models/interview.model.js";
import Schedule from "../models/schedule.model.js";
import DailySubmission from "../models/dailySubmission.model.js";
import CompanyRun from "../models/companyRun.model.js";
import DsaAttempt from "../models/dsaAttempt.model.js";
import { buildInsights } from "../services/insights.service.js";
import { summarizeRun } from "../services/rounds.service.js";
import { loadPlanState } from "../services/dsaPlan.service.js";
import { buildActivity, dateKey, getPracticeCounts } from "../services/streak.service.js";

const round1 = (n) => Math.round(n * 10) / 10;

const summarize = (i) => ({
  id: i._id,
  mode: i.mode,
  domain: i.domain || null,
  role: i.role,
  finalScore: round1(i.finalScore || 0),
  status: i.status,
  questionCount: i.questions?.length || 0,
  durationMinutes: i.durationMinutes || null,
  createdAt: i.createdAt,
});

export const getDashboard = async (req, res) => {
  try {
    const completed = await Interview.find({ userId: req.userId, status: "completed" })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    const scores = completed.map((i) => i.finalScore || 0);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const stats = {
      completed: completed.length,
      averageScore: scores.length ? round1(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      bestScore: scores.length ? round1(Math.max(...scores)) : 0,
      thisWeek: completed.filter((i) => new Date(i.createdAt).getTime() >= weekAgo).length,
    };

    // Oldest to newest, for the trend chart
    const trend = completed
      .slice(0, 7)
      .reverse()
      .map((i) => ({ score: round1(i.finalScore || 0), mode: i.mode, date: i.createdAt }));

    const upcoming = await Schedule.findOne({
      userId: req.userId,
      status: "upcoming",
      scheduledAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
    })
      .sort({ scheduledAt: 1 })
      .lean();

    const today = dateKey();
    const activity = buildActivity(await getPracticeCounts(req.userId), today);
    const dailyDone = Boolean(await DailySubmission.exists({ userId: req.userId, date: today }));

    const activeRun = await CompanyRun.findOne({ userId: req.userId, status: "active" }).sort({ updatedAt: -1 }).lean();

    const dsa = await loadPlanState(req.userId, today);
    const attempts = await DsaAttempt.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(500).select("problemId score").lean();

    return res.json({
      insights: buildInsights(completed.slice(0, 10), attempts),
      dsaPlan: dsa
        ? {
            name: dsa.plan.name,
            day: dsa.state.day,
            days: dsa.state.days,
            done: dsa.state.done,
            total: dsa.state.total,
            target: dsa.state.target,
            behind: dsa.state.behind,
            revisionsDue: dsa.state.revisionsDue,
            completed: dsa.state.completed,
          }
        : null,
      activeRun: activeRun ? summarizeRun(activeRun) : null,
      streak: activity.streak,
      week: activity.week,
      dailyDone,
      stats,
      latest: completed[0] ? summarize(completed[0]) : null,
      previousScore: completed[1] ? round1(completed[1].finalScore || 0) : null,
      trend,
      recent: completed.slice(0, 5).map(summarize),
      upcoming: upcoming || null,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to load dashboard: ${error.message}` });
  }
};

export const getHistory = async (req, res) => {
  try {
    const items = await Interview.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(100).lean();
    return res.json(items.map(summarize));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to load history: ${error.message}` });
  }
};
