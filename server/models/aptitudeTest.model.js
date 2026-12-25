import mongoose from "mongoose";

const aptitudeTestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    runId: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyRun", required: true },
    roundKey: { type: String, required: true },
    timeLimitSec: { type: Number, required: true },
    startedAt: { type: Date, default: Date.now },
    questions: [
      {
        category: String,
        question: String,
        options: [String],
        answerIndex: Number, // never sent to the client before submitting
        explanation: String,
      },
    ],
    answers: [Number], // -1 = skipped
    submitted: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const AptitudeTest = mongoose.model("AptitudeTest", aptitudeTestSchema);
export default AptitudeTest;
