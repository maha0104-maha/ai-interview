import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { getDaily, submitDaily } from "../controller/daily.controller.js";

const dailyRouter = express.Router();

dailyRouter.get("/", isAuth, getDaily);
dailyRouter.post("/submit", isAuth, submitDaily);

export default dailyRouter;
