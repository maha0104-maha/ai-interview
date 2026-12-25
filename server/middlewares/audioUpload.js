import multer from "multer";

// Audio answers are kept in memory only (never written to disk)
export const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB, safely under Whisper's 25MB limit
  fileFilter: (req, file, cb) => {
    if (/^audio\//.test(file.mimetype) || file.mimetype === "video/webm") return cb(null, true);
    cb(new Error("Only audio recordings are allowed."));
  },
});
