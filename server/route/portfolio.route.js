import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import { generatePortfolio } from "../controller/portfolio.controller.js";

const portfolioRouter = express.Router();

// The resume is optional here: GitHub alone is enough
portfolioRouter.post("/generate", isAuth, upload.single("resume"), generatePortfolio);

export default portfolioRouter;
