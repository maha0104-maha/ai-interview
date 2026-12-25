import Schedule from "../models/schedule.model.js";
import { DOMAINS } from "./interview.controller.js";

const MODES = ["HR", "Technical", "DSA", "Domain"];
const MAX_UPCOMING = 20;

export const createSchedule = async (req, res) => {
  try {
    const { scheduledAt, mode, domain, fullInterview } = req.body;

    const when = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(when.getTime())) {
      return res.status(400).json({ message: "Please choose a valid date and time." });
    }
    if (when.getTime() < Date.now() - 60 * 1000) {
      return res.status(400).json({ message: "Please choose a time in the future." });
    }
    if (!MODES.includes(mode)) {
      return res.status(400).json({ message: "Invalid interview mode." });
    }
    if (mode === "Domain" && !DOMAINS.includes(domain)) {
      return res.status(400).json({ message: "Please choose a valid domain." });
    }

    const upcomingCount = await Schedule.countDocuments({ userId: req.userId, status: "upcoming" });
    if (upcomingCount >= MAX_UPCOMING) {
      return res.status(400).json({ message: "You have too many scheduled interviews. Cancel some first." });
    }

    const schedule = await Schedule.create({
      userId: req.userId,
      scheduledAt: when,
      mode,
      domain: mode === "Domain" ? domain : undefined,
      fullInterview: fullInterview === true || fullInterview === "true",
    });

    return res.status(201).json(schedule);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to schedule interview: ${error.message}` });
  }
};

export const listSchedules = async (req, res) => {
  try {
    const items = await Schedule.find({
      userId: req.userId,
      status: "upcoming",
      scheduledAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
    })
      .sort({ scheduledAt: 1 })
      .lean();
    return res.json(items);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to load schedule: ${error.message}` });
  }
};

export const cancelSchedule = async (req, res) => {
  try {
    const result = await Schedule.updateOne(
      { _id: req.params.id, userId: req.userId, status: "upcoming" },
      { status: "cancelled" }
    );
    if (!result.matchedCount) {
      return res.status(404).json({ message: "Scheduled interview not found." });
    }
    return res.json({ message: "Cancelled." });
  } catch (error) {
    return res.status(400).json({ message: "Invalid schedule id." });
  }
};
