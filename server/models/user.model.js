import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    githubUsername: {
      type: String,
      trim: true,
    },
    settings: {
      interviewer: { type: String, enum: ["female", "male"], default: "female" },
      defaultRole: { type: String, default: "" },
      defaultExperience: { type: String, default: "" },
      browserAlerts: { type: Boolean, default: false },
    },
    credits: {
      type: Number,
      default: 100,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
