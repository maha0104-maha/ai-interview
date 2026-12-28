import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { upload } from "../middlewares/multer.js";
import { audioUpload } from "../middlewares/audioUpload.js";
import {
  analyzeResume,
  finishInterview,
  generateQuestion,
  getReport,
  speak,
  transcribe,
  voiceStatus,
  submitAnswer,
  submitFollowUp,
} from "../controller/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post("/resume", isAuth, rateLimit({ name: "resume-analyze", max: 15 }), upload.single("resume"), analyzeResume);
interviewRouter.post("/generate-questions", isAuth, rateLimit({ name: "generate", max: 15 }), generateQuestion);
interviewRouter.post("/submit-answer", isAuth, rateLimit({ name: "submit-answer", max: 80 }), submitAnswer);
interviewRouter.post("/submit-follow-up", isAuth, rateLimit({ name: "submit-follow-up", max: 80 }), submitFollowUp);
interviewRouter.post("/finish", isAuth, finishInterview);
interviewRouter.get("/:id/report", isAuth, getReport);
interviewRouter.post("/speak", isAuth, rateLimit({ name: "speak", max: 200 }), speak);
interviewRouter.get("/voice-status", isAuth, voiceStatus);
interviewRouter.post("/transcribe", isAuth, rateLimit({ name: "transcribe", max: 80 }), audioUpload.single("audio"), transcribe);

export default interviewRouter;
