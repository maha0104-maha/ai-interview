import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { upload } from "../middlewares/multer.js";
import { tailorResume } from "../controller/resume.controller.js";

const resumeRouter = express.Router();

resumeRouter.post("/tailor", isAuth, rateLimit({ name: "tailor", max: 15 }), upload.single("resume"), tailorResume);

export default resumeRouter;
