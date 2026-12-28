import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { deleteAccount, exportData, getSettings, updateSettings } from "../controller/settings.controller.js";

const settingsRouter = express.Router();

settingsRouter.get("/", isAuth, getSettings);
settingsRouter.put("/", isAuth, updateSettings);
settingsRouter.get("/export", isAuth, exportData);
settingsRouter.delete("/account", isAuth, deleteAccount);

export default settingsRouter;
