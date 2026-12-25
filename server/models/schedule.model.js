import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    scheduledAt: { type: Date, required: true },
    mode: { type: String, enum: ["HR", "Technical", "DSA", "Domain"], required: true },
    domain: { type: String },
    fullInterview: { type: Boolean, default: false },
    status: { type: String, enum: ["upcoming", "done", "cancelled"], default: "upcoming" },
  },
  { timestamps: true }
);

const Schedule = mongoose.model("Schedule", scheduleSchema);
export default Schedule;
