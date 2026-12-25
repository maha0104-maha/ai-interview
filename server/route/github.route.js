import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { connectGithub, disconnectGithub, getGithub } from "../controller/github.controller.js";

const githubRouter = express.Router();

githubRouter.get("/", isAuth, getGithub);
githubRouter.put("/", isAuth, connectGithub);
githubRouter.delete("/", isAuth, disconnectGithub);

export default githubRouter;
