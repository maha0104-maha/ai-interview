import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/connectDb.js";
import authRouter from "./route/auth.route.js";
import userRouter from "./route/user.route.js";
import interviewRouter from "./route/interview.route.js";
import resumeRouter from "./route/resume.route.js";
import scheduleRouter from "./route/schedule.route.js";
import dashboardRouter from "./route/dashboard.route.js";
import dailyRouter from "./route/daily.route.js";
import githubRouter from "./route/github.route.js";
import portfolioRouter from "./route/portfolio.route.js";
import roundsRouter from "./route/rounds.route.js";
import resumeBuilderRouter from "./route/resumeBuilder.route.js";
import notificationsRouter from "./route/notifications.route.js";
import dsaRouter from "./route/dsa.route.js";
import settingsRouter from "./route/settings.route.js";

const app = express();

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({ "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" });
  next();
});

const allowedOrigins = [
  "http://localhost:5173",
  "https://vercel.app",
  ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL.replace(/\/$/, "")] : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);


app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/resume", resumeRouter);
app.use("/api/schedule", scheduleRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/daily", dailyRouter);
app.use("/api/github", githubRouter);
app.use("/api/portfolio", portfolioRouter);
app.use("/api/rounds", roundsRouter);
app.use("/api/resumes", resumeBuilderRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/dsa", dsaRouter);
app.use("/api/settings", settingsRouter);

app.get("/", (req, res) => {
  return res.json({ message: "server started" });
});

// Catches upload errors (wrong file type, file too large) and returns JSON
app.use((err, req, res, next) => {
  const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  return res.status(status).json({ message: err.message });
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`server running on port ${PORT}`);
  connectDB();
});
