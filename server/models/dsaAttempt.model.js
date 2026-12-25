import mongoose from "mongoose";

// Every scored attempt, kept as history and used for the practice streak
const dsaAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    problemId: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    score: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    isRevision: { type: Boolean, default: false },
    explanation: { type: String, default: "" },
    code: { type: String, default: "" },
    feedback: { type: String, default: "" },
  },
  { timestamps: true }
);

dsaAttemptSchema.index({ userId: 1, problemId: 1, createdAt: -1 });

const DsaAttempt = mongoose.model("DsaAttempt", dsaAttemptSchema);
export default DsaAttempt;
