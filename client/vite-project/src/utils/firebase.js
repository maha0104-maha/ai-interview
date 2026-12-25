// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "interviewiq-5f39b.firebaseapp.com",
  projectId: "interviewiq-5f39b",
  storageBucket: "interviewiq-5f39b.firebasestorage.app",
  messagingSenderId: "989111545189",
  appId: "1:989111545189:web:34197ce9f5b2f17923c58c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth=getAuth(app)

const provider=new GoogleAuthProvider()

export {auth,provider}