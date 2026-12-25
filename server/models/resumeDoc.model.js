import mongoose from "mongoose";

const resumeDocSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    template: { type: String, enum: ["classic", "modern", "compact"], default: "classic" },
    targetRole: { type: String, default: "" },
    data: { type: mongoose.Schema.Types.Mixed, default: {} }, // always passed through cleanResume
    gaps: { type: mongoose.Schema.Types.Mixed, default: [] }, // skills the job wants that the data does not show
  },
  { timestamps: true }
);

const ResumeDoc = mongoose.model("ResumeDoc", resumeDocSchema);
export default ResumeDoc;
