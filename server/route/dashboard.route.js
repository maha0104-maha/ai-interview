import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { getDashboard, getHistory } from "../controller/dashboard.controller.js";

const dashboardRouter = express.Router();

dashboardRouter.get("/", isAuth, getDashboard);
dashboardRouter.get("/history", isAuth, getHistory);

export default dashboardRouter;
