import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { cancelSchedule, createSchedule, listSchedules } from "../controller/schedule.controller.js";

const scheduleRouter = express.Router();

scheduleRouter.get("/", isAuth, listSchedules);
scheduleRouter.post("/", isAuth, createSchedule);
scheduleRouter.delete("/:id", isAuth, cancelSchedule);

export default scheduleRouter;
