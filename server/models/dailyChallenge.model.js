import mongoose from "mongoose";

// One DSA problem per calendar day, shared by all users
const dailyChallengeSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true }, // YYYY-MM-DD
    title: { type: String, required: true },
    question: { type: String, required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
    topic: { type: String, required: true },
  },
  { timestamps: true }
);

const DailyChallenge = mongoose.model("DailyChallenge", dailyChallengeSchema);
export default DailyChallenge;
