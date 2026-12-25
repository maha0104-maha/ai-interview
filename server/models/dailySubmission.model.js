import mongoose from "mongoose";

const dailySubmissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    explanation: { type: String, default: "" },
    code: { type: String, default: "" },
    score: { type: Number, default: 0 },
    feedback: { type: String, default: "" },
    idealApproach: { type: String, default: "" },
  },
  { timestamps: true }
);

// One attempt per user per day
dailySubmissionSchema.index({ userId: 1, date: 1 }, { unique: true });

const DailySubmission = mongoose.model("DailySubmission", dailySubmissionSchema);
export default DailySubmission;
