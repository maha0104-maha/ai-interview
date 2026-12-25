import { useState } from 'react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import { setUserData } from '../redux/userSlice';
import { BsRobot } from 'react-icons/bs';
import { IoSparkles } from 'react-icons/io5';
import { motion } from 'motion/react';
import { FcGoogle } from 'react-icons/fc';
import { signInWithPopup } from 'firebase/auth';
import { auth, provider } from '../utils/firebase';
import { ServerUrl } from '../config';

function Auth({ isModel = false }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const dispatch = useDispatch();

  const handleGoogleAuth = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await signInWithPopup(auth, provider);
      // Send the Firebase ID token; the server verifies it and reads name/email itself
      const idToken = await response.user.getIdToken();
      const result = await axios.post(
        ServerUrl + '/api/auth/google',
        { idToken },
        { withCredentials: true }
      );
      dispatch(setUserData(result.data));
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        // user closed the popup, not an error worth showing
      } else {
        console.error(err);
        setError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={
        isModel
          ? "w-full flex items-center justify-center"
          : "w-full min-h-screen bg-[#f3f3f3] flex items-center justify-center px-6 py-20"
      }
    >
      <motion.div 
       initial={{opacity:0,y:-40}}
       animate={{opacity:1,y:0}}
       transition={{duration:1.05}}
       className="w-full max-w-md p-8 rounded-3xl bg-white shadow-2xl border border-gray-200">
        
        {/* Logo Section */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="bg-black text-white p-2 rounded-lg">
            <BsRobot size={18} />
          </div>
          <h2 className="font-semibold text-lg">InterviewIQ AI</h2>
        </div>

        {/* Heading Section */}
        <h1 className="text-2xl md:text-3xl font-semibold text-center leading-snug mb-4">
          Continue with{' '}
          <span className="bg-green-100 text-green-600 px-3 py-1 rounded-full inline-flex items-center gap-2">
            <IoSparkles size={16} /> AI Smart Interview
          </span>
        </h1>

        {/* Description Section */}
        <p className="text-gray-500 text-center text-sm md:text-base leading-relaxed mb-8">
          Sign in to start AI-powered mock interviews, 
          track your progress, and unlock detailed performance insights.
        </p>
        <motion.button 
        onClick={handleGoogleAuth}
        disabled={submitting}
        whileHover={{opacity:0.9,scale:1.03}}
        whileTap={{opacity:1,scale:0.98}}
        
        className='w-full flex items-center justify-center
        gap-3 py-3 bg-black text-white rounded-full shadow-md'>
            <FcGoogle size={20} />
            {submitting ? 'Signing in...' : 'Continue with Google'}
        </motion.button>
        {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}
        
      </motion.div>
    </div>
  );
}

export default Auth;
