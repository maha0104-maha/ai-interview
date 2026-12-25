import mongoose from "mongoose";

const questionsSchema = new mongoose.Schema({
  question: String,
  category: String, // definition | concept | scenario | practical (domain mode)
  difficulty: String,
  timeLimit: Number,
  answer: String,
  feedback: String,
  followUp: String, // the interviewer's "why / how" probing question
  followUpAnswer: String,
  followUpFeedback: String,
  followUpScore: { type: Number, default: 0 },
  score: { type: Number, default: 0 },
  confidence: { type: Number, default: 0 },
  communication: { type: Number, default: 0 },
  correctness: { type: Number, default: 0 },
});

const interviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true },
    experience: { type: String, required: true },
    mode: { type: String, enum: ["HR", "Technical", "DSA", "Domain"], required: true },
    domain: { type: String },
    company: { type: String }, // set when started from a company round
    runId: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyRun" },
    roundKey: { type: String },
    roundApplied: { type: Boolean, default: false },
    durationMinutes: { type: Number }, // set for the full 1-hour interview
    resumeText: { type: String },
    questions: [questionsSchema],
    finalScore: { type: Number, default: 0 },
    status: { type: String, enum: ["Incompleted", "completed"], default: "Incompleted" },
  },
  { timestamps: true }
);

const Interview = mongoose.model("Interview", interviewSchema);
export default Interview;
