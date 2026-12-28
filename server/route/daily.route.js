import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { getDaily, submitDaily } from "../controller/daily.controller.js";

const dailyRouter = express.Router();

dailyRouter.get("/", isAuth, getDaily);
dailyRouter.post("/submit", isAuth, rateLimit({ name: "daily-submit", max: 10 }), submitDaily);

export default dailyRouter;
