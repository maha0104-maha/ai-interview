import mongoose from "mongoose";

// The AI-written statement for a problem is made once, then reused for everyone
const dsaProblemTextSchema = new mongoose.Schema(
  {
    problemId: { type: String, required: true, unique: true },
    statement: { type: String, required: true },
  },
  { timestamps: true }
);

const DsaProblemText = mongoose.model("DsaProblemText", dsaProblemTextSchema);
export default DsaProblemText;
