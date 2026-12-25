import mongoose from "mongoose";

// One document per user per problem
const dsaProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    problemId: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    bestScore: { type: Number, default: 0 },
    lastScore: { type: Number, default: 0 },
    firstSolvedDate: { type: String }, // set the first time an attempt passes
    lastAttemptDate: { type: String },
    reviewStage: { type: Number, default: 0 }, // successful revisions so far (0 to 3)
    nextReview: { type: String }, // YYYY-MM-DD, empty once mastered
    notes: { type: String, default: "" },
    lastFeedback: { type: String, default: "" },
    lastIdealApproach: { type: String, default: "" },
  },
  { timestamps: true }
);

dsaProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });

const DsaProgress = mongoose.model("DsaProgress", dsaProgressSchema);
export default DsaProgress;
