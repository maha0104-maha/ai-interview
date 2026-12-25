import mongoose from "mongoose";

const roundSchema = new mongoose.Schema({
  key: String,
  title: String,
  type: { type: String, enum: ["aptitude", "interview"] },
  status: { type: String, enum: ["locked", "available", "passed", "failed"], default: "locked" },
  score: { type: Number, default: 0 },
  attempts: { type: Number, default: 0 },
  interviewId: { type: mongoose.Schema.Types.ObjectId, ref: "Interview" },
  completedAt: Date,
});

const companyRunSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    company: { type: String, required: true }, // key, e.g. "amazon"
    companyName: { type: String, required: true },
    status: { type: String, enum: ["active", "completed"], default: "active" },
    rounds: [roundSchema],
  },
  { timestamps: true }
);

const CompanyRun = mongoose.model("CompanyRun", companyRunSchema);
export default CompanyRun;
