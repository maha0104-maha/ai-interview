import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import { audioUpload } from "../middlewares/audioUpload.js";
import {
  analyzeResume,
  finishInterview,
  generateQuestion,
  speak,
  transcribe,
  submitAnswer,
  submitFollowUp,
} from "../controller/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/resume", isAuth, upload.single("resume"), analyzeResume);
interviewRouter.post("/generate-questions", isAuth, generateQuestion);
interviewRouter.post("/submit-answer", isAuth, submitAnswer);
interviewRouter.post("/submit-follow-up", isAuth, submitFollowUp);
interviewRouter.post("/finish", isAuth, finishInterview);
interviewRouter.post("/speak", isAuth, speak);
interviewRouter.post("/transcribe", isAuth, audioUpload.single("audio"), transcribe);

export default interviewRouter;
