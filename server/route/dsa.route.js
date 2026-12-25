import express from "express";
import isAuth from "../middlewares/isAuth.js";
import {
  createPlan,
  deletePlan,
  getPlan,
  getProblem,
  getSheets,
  listProblems,
  saveNotes,
  submitAttempt,
} from "../controller/dsa.controller.js";

const dsaRouter = express.Router();

dsaRouter.get("/sheets", isAuth, getSheets);
dsaRouter.get("/plan", isAuth, getPlan);
dsaRouter.post("/plan", isAuth, createPlan);
dsaRouter.delete("/plan", isAuth, deletePlan);
dsaRouter.get("/problems", isAuth, listProblems);
dsaRouter.get("/problems/:id", isAuth, getProblem);
dsaRouter.post("/problems/:id/submit", isAuth, submitAttempt);
dsaRouter.put("/problems/:id/notes", isAuth, saveNotes);

export default dsaRouter;
