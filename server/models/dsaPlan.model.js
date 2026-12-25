import mongoose from "mongoose";

const dsaPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    sheet: { type: String, enum: ["starter", "core", "master"], required: true },
    patterns: [String], // empty = every pattern in the sheet
    days: { type: Number, required: true },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    problemIds: [String], // the study order, fixed when the plan is created
    status: { type: String, enum: ["active", "archived"], default: "active" },
  },
  { timestamps: true }
);

dsaPlanSchema.index({ userId: 1, status: 1 });

const DsaPlan = mongoose.model("DsaPlan", dsaPlanSchema);
export default DsaPlan;
