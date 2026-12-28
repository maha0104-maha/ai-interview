import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import Schedule from "../models/schedule.model.js";
import DailySubmission from "../models/dailySubmission.model.js";
import DsaPlan from "../models/dsaPlan.model.js";
import DsaProgress from "../models/dsaProgress.model.js";
import DsaAttempt from "../models/dsaAttempt.model.js";
import CompanyRun from "../models/companyRun.model.js";
import AptitudeTest from "../models/aptitudeTest.model.js";
import ResumeDoc from "../models/resumeDoc.model.js";
import { cookieOptions } from "./auth.controller.js";

const DEFAULTS = { interviewer: "female", defaultRole: "", defaultExperience: "", browserAlerts: false };
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const withDefaults = (settings) => ({ ...DEFAULTS, ...(settings || {}) });

export const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("name email settings githubUsername").lean();
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ name: user.name, email: user.email, githubUsername: user.githubUsername || null, settings: withDefaults(user.settings) });
  } catch (error) {
    return res.status(500).json({ message: `Could not load settings: ${error.message}` });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const next = {};

    if (body.interviewer !== undefined) {
      if (!["female", "male"].includes(body.interviewer)) {
        return res.status(400).json({ message: "Interviewer must be female or male." });
      }
      next.interviewer = body.interviewer;
    }
    if (body.defaultRole !== undefined) next.defaultRole = str(body.defaultRole, 80);
    if (body.defaultExperience !== undefined) next.defaultExperience = str(body.defaultExperience, 80);
    if (body.browserAlerts !== undefined) next.browserAlerts = body.browserAlerts === true;

    const user = await User.findById(req.userId).select("settings").lean();
    if (!user) return res.status(404).json({ message: "User not found." });

    const settings = { ...withDefaults(user.settings), ...next };
    await User.updateOne({ _id: req.userId }, { $set: { settings } });
    return res.json({ settings });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not save settings: ${error.message}` });
  }
};

// Everything the app stores about you, as one JSON file
export const exportData = async (req, res) => {
  try {
    const userId = req.userId;
    const user = await User.findById(userId).select("name email githubUsername settings createdAt").lean();
    if (!user) return res.status(404).json({ message: "User not found." });

    const [interviews, schedules, daily, plans, progress, attempts, runs, resumes] = await Promise.all([
      Interview.find({ userId }).lean(),
      Schedule.find({ userId }).lean(),
      DailySubmission.find({ userId }).lean(),
      DsaPlan.find({ userId }).lean(),
      DsaProgress.find({ userId }).lean(),
      DsaAttempt.find({ userId }).lean(),
      CompanyRun.find({ userId }).lean(),
      ResumeDoc.find({ userId }).lean(),
    ]);

    res.set({
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="interviewiq-my-data.json"',
    });
    return res.send(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), profile: user, interviews, schedules, dailyChallengeAnswers: daily, dsaPlans: plans, dsaProgress: progress, dsaAttempts: attempts, companyRounds: runs, resumes },
        null,
        2
      )
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not export your data: ${error.message}` });
  }
};

// Permanently removes the account and everything stored for it
export const deleteAccount = async (req, res) => {
  try {
    if (req.body?.confirm !== "DELETE") {
      return res.status(400).json({ message: 'Type DELETE to confirm.' });
    }
    const userId = req.userId;

    await Promise.all([
      Interview.deleteMany({ userId }),
      Schedule.deleteMany({ userId }),
      DailySubmission.deleteMany({ userId }),
      DsaPlan.deleteMany({ userId }),
      DsaProgress.deleteMany({ userId }),
      DsaAttempt.deleteMany({ userId }),
      CompanyRun.deleteMany({ userId }),
      AptitudeTest.deleteMany({ userId }),
      ResumeDoc.deleteMany({ userId }),
    ]);
    await User.deleteOne({ _id: userId });

    res.clearCookie("token", cookieOptions);
    return res.json({ message: "Your account and data were deleted." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not delete your account: ${error.message}` });
  }
};
