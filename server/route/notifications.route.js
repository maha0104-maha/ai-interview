import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { getNotifications } from "../controller/notifications.controller.js";

const notificationsRouter = express.Router();

notificationsRouter.get("/", isAuth, getNotifications);

export default notificationsRouter;
