import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import {
  createRun,
  getRun,
  listCompanies,
  listRuns,
  startAptitude,
  submitAptitude,
} from "../controller/rounds.controller.js";

const roundsRouter = express.Router();

roundsRouter.get("/companies", isAuth, listCompanies);
roundsRouter.get("/runs", isAuth, listRuns);
roundsRouter.post("/runs", isAuth, createRun);
roundsRouter.get("/runs/:id", isAuth, getRun);
roundsRouter.post("/runs/:id/rounds/:key/aptitude/start", isAuth, rateLimit({ name: "aptitude-start", max: 10 }), startAptitude);
roundsRouter.post("/runs/:id/rounds/:key/aptitude/submit", isAuth, submitAptitude);

export default roundsRouter;
