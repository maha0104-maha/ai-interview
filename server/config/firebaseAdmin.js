import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Verifying Firebase ID tokens only needs the project id (Google's public keys are fetched automatically).
const projectId = process.env.FIREBASE_PROJECT_ID || "interviewiq-5f39b";

if (!getApps().length) {
  initializeApp({ projectId });
}

export const adminAuth = getAuth();
