import User from "../models/user.model.js";
import { fetchGithub, USERNAME_RE } from "../services/github.service.js";

const sendError = (res, error) =>
  res.status(error.status || 500).json({ message: error.message || "Something went wrong." });

export const connectGithub = async (req, res) => {
  try {
    const username = typeof req.body.username === "string" ? req.body.username.trim().replace(/^@/, "") : "";
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ message: "Please enter a valid GitHub username." });
    }

    const data = await fetchGithub(username); // also confirms the user exists
    await User.updateOne({ _id: req.userId }, { githubUsername: data.username });
    return res.json(data);
  } catch (error) {
    return sendError(res, error);
  }
};

export const getGithub = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("githubUsername").lean();
    if (!user?.githubUsername) return res.json({ username: null });
    return res.json(await fetchGithub(user.githubUsername));
  } catch (error) {
    return sendError(res, error);
  }
};

export const disconnectGithub = async (req, res) => {
  try {
    await User.updateOne({ _id: req.userId }, { $unset: { githubUsername: "" } });
    return res.json({ username: null });
  } catch (error) {
    return sendError(res, error);
  }
};
