import Schedule from "../models/schedule.model.js";
import DailySubmission from "../models/dailySubmission.model.js";
import CompanyRun from "../models/companyRun.model.js";
import { buildActivity, dateKey, getPracticeCounts } from "../services/streak.service.js";
import { summarizeRun } from "../services/rounds.service.js";
import { loadPlanState } from "../services/dsaPlan.service.js";

const modeLabel = (mode, domain) =>
  mode === "DSA" ? "DSA Mock Test" : mode === "Domain" ? domain || "Domain Interview" : `${mode} Interview`;

// Notifications are worked out from your current activity, so they disappear on their own
// once you act on them. Nothing is stored.
export const getNotifications = async (req, res) => {
  try {
    const today = dateKey();
    const now = Date.now();
    const items = [];

    const [upcoming, dailyDone, activeRun, counts] = await Promise.all([
      Schedule.findOne({
        userId: req.userId,
        status: "upcoming",
        scheduledAt: { $gte: new Date(now - 30 * 60 * 1000), $lte: new Date(now + 24 * 60 * 60 * 1000) },
      })
        .sort({ scheduledAt: 1 })
        .lean(),
      DailySubmission.exists({ userId: req.userId, date: today }),
      CompanyRun.findOne({ userId: req.userId, status: "active" }).sort({ updatedAt: -1 }).lean(),
      getPracticeCounts(req.userId),
    ]);

    if (upcoming) {
      const minutes = Math.round((new Date(upcoming.scheduledAt).getTime() - now) / 60000);
      items.push({
        id: `schedule-${upcoming._id}`,
        type: "schedule",
        priority: 1,
        title: minutes <= 0 ? "Your interview is due now" : "Interview coming up",
        text: modeLabel(upcoming.mode, upcoming.domain),
        at: upcoming.scheduledAt,
        link: "/",
      });
    }

    const { streak } = buildActivity(counts, today);
    if (streak.current > 0 && !counts.get(today)) {
      items.push({
        id: "streak",
        type: "streak",
        priority: 2,
        title: `Your ${streak.current}-day streak ends tonight`,
        text: "Solve today's DSA problem or finish an interview to keep it going.",
        link: "/daily",
      });
    }

    if (!dailyDone) {
      items.push({
        id: "daily",
        type: "daily",
        priority: 3,
        title: "Today's DSA challenge is waiting",
        text: "One problem a day keeps your skills sharp.",
        link: "/daily",
      });
    }

    if (activeRun) {
      const run = summarizeRun(activeRun);
      if (run.currentTitle) {
        items.push({
          id: `run-${run.id}`,
          type: "rounds",
          priority: 4,
          title: `Continue your ${run.companyName} rounds`,
          text: run.currentTitle,
          link: `/company-rounds/${run.id}`,
        });
      }
    }

    // DSA practice plan: today's problems, backlog and revisions that are due
    const plan = await loadPlanState(req.userId, today);
    if (plan) {
      const { state } = plan;
      if (state.completed) {
        items.push({
          id: "dsa-complete",
          type: "dsa",
          priority: 5,
          title: "You finished your DSA plan",
          text: "Start a new plan or keep revising what you solved.",
          link: "/dsa",
        });
      } else {
        if (state.behind > 0) {
          items.push({
            id: "dsa-behind",
            type: "dsa",
            priority: 2,
            title: `You are ${state.behind} problem${state.behind > 1 ? "s" : ""} behind your DSA plan`,
            text: `Day ${state.day} of ${state.days}. Catch up a little each day.`,
            link: "/dsa",
          });
        }
        if (state.target > 0) {
          items.push({
            id: "dsa-today",
            type: "dsa",
            priority: 3,
            title: `Today's DSA plan: ${state.target} problem${state.target > 1 ? "s" : ""} to solve`,
            text: `Day ${state.day} of ${state.days} · ${state.done} of ${state.total} solved`,
            link: "/dsa",
          });
        }
      }
      if (state.revisionsDue > 0) {
        items.push({
          id: "dsa-revise",
          type: "dsa",
          priority: 3,
          title: `${state.revisionsDue} problem${state.revisionsDue > 1 ? "s" : ""} due for revision`,
          text: "A quick revision now helps you remember the pattern.",
          link: "/dsa",
        });
      }
    }

    items.sort((a, b) => a.priority - b.priority);
    return res.json(items);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load notifications: ${error.message}` });
  }
};
