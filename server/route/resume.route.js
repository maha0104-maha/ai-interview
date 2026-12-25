import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import { tailorResume } from "../controller/resume.controller.js";

const resumeRouter = express.Router();

resumeRouter.post("/tailor", isAuth, upload.single("resume"), tailorResume);

export default resumeRouter;
