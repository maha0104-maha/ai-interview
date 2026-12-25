import express from "express";
import isAuth from "../middlewares/isAuth.js";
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
roundsRouter.post("/runs/:id/rounds/:key/aptitude/start", isAuth, startAptitude);
roundsRouter.post("/runs/:id/rounds/:key/aptitude/submit", isAuth, submitAptitude);

export default roundsRouter;
