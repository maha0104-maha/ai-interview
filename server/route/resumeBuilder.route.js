import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { upload } from "../middlewares/multer.js";
import {
  createResume,
  deleteResume,
  generateResume,
  getResume,
  listResumes,
  updateResume,
} from "../controller/resumeBuilder.controller.js";

const resumeBuilderRouter = express.Router();

resumeBuilderRouter.get("/", isAuth, listResumes);
resumeBuilderRouter.post("/", isAuth, createResume);
resumeBuilderRouter.post("/generate", isAuth, rateLimit({ name: "resume-generate", max: 10 }), upload.single("resume"), generateResume); // before "/:id"
resumeBuilderRouter.get("/:id", isAuth, getResume);
resumeBuilderRouter.put("/:id", isAuth, updateResume);
resumeBuilderRouter.delete("/:id", isAuth, deleteResume);

export default resumeBuilderRouter;
