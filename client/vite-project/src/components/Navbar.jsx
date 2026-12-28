import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'motion/react';
import { BsRobot, BsCoin } from 'react-icons/bs';
import { HiOutlineLogout, HiMenu, HiX } from 'react-icons/hi';
import { FaUserAstronaut } from 'react-icons/fa';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ServerUrl, CREDITS_ENABLED } from '../config';
import { setUserData } from '../redux/userSlice';
import AuthModel from './AuthModel';
import NotificationBell from './NotificationBell';

const NAV_LINKS = [
  { label: 'Dashboard', path: '/' },
  { label: 'Interview', path: '/interview' },
  { label: 'Daily DSA', path: '/daily' },
  { label: 'DSA Sheets', path: '/dsa' },
  { label: 'Rounds', path: '/company-rounds' },
  { label: 'Portfolio', path: '/portfolio' },
  { label: 'Resume', path: '/resume-builder' },
  { label: 'History', path: '/history' },
];

function Navbar() {
  const { userData } = useSelector((state) => state.user);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [showAuth, setShowAuth] = useState(false);

  const go = (path) => {
    setShowMenu(false);
    setShowUserPopup(false);
    navigate(path);
  };

  const handleLogout = async () => {
    try {
      await axios.get(ServerUrl + '/api/auth/logout', {
        withCredentials: true,
      });
      dispatch(setUserData(null));
      setShowCreditPopup(false);
      setShowUserPopup(false);
      setShowMenu(false);
      navigate('/');
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className="bg-[#f3f3f3] flex justify-center px-4 pt-6">
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-6xl bg-white rounded-[24px] shadow-sm border border-gray-200 px-5 sm:px-8 py-4 flex justify-between items-center relative"
      >
        {/* Left: logo + mobile menu button */}
        <div className="flex items-center gap-3">
          {userData && (
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="xl:hidden text-gray-600 cursor-pointer"
              aria-label="Toggle menu"
            >
              {showMenu ? <HiX size={22} /> : <HiMenu size={22} />}
            </button>
          )}
          <div onClick={() => go('/')} className="flex items-center gap-3 cursor-pointer">
            <div className="bg-black text-white p-2 rounded-lg">
              <BsRobot size={18} />
            </div>
            <h1 className="font-semibold hidden sm:block text-lg">InterviewIQ.AI</h1>
          </div>
        </div>

        {/* Center: page links (desktop) */}
        {userData && (
          <nav className="hidden xl:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active = location.pathname === link.path;
              return (
                <button
                  key={link.path}
                  onClick={() => go(link.path)}
                  className={`px-3 py-2 rounded-full text-sm transition cursor-pointer ${
                    active ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: credits & user profile */}
        <div className="flex items-center gap-4 sm:gap-6 relative">
          {CREDITS_ENABLED && (
            <div className="relative">
              <button
                onClick={() => {
                  if (!userData) {
                    setShowAuth(true);
                    return;
                  }
                  setShowCreditPopup(!showCreditPopup);
                  setShowUserPopup(false);
                }}
                className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-full text-md hover:bg-gray-200 transition cursor-pointer"
              >
                <BsCoin size={20} />
                {userData?.credits || 0}
              </button>

              {showCreditPopup && (
                <div className="absolute right-[-50px] mt-3 w-64 bg-white shadow-xl border border-gray-200 rounded-xl p-5 z-50">
                  <p className="text-sm text-gray-600 mb-4">Need more credits to continue interviews?</p>
                  <button
                    onClick={() => navigate('/pricing')}
                    className="w-full bg-black text-white py-2 rounded-lg text-sm cursor-pointer"
                  >
                    Buy more credits
                  </button>
                </div>
              )}
            </div>
          )}

          {!userData && (
            <button
              onClick={() => setShowAuth(true)}
              className="bg-black text-white px-5 py-2 rounded-full text-sm cursor-pointer"
            >
              Sign in
            </button>
          )}

          {userData && <NotificationBell />}

          {/* User avatar & popup */}
          {userData && (
            <div className="relative">
              <button
                onClick={() => {
                  setShowUserPopup(!showUserPopup);
                  setShowCreditPopup(false);
                }}
                className="w-9 h-9 bg-black text-white rounded-full flex items-center justify-center font-semibold cursor-pointer"
              >
                {userData?.name?.slice(0, 1).toUpperCase() || <FaUserAstronaut size={16} />}
              </button>

              {showUserPopup && (
                <div className="absolute right-0 mt-3 w-52 bg-white shadow-xl border border-gray-200 rounded-xl p-4 z-50">
                  <p className="text-md text-blue-500 font-medium">{userData?.name}</p>
                  <p className="text-xs text-gray-400 mb-2 truncate">{userData?.email}</p>
                  <button
                    onClick={() => go('/history')}
                    className="w-full text-left text-sm py-2 hover:text-black text-gray-600 cursor-pointer"
                  >
                    Interview History
                  </button>
                  <button
                    onClick={() => go('/settings')}
                    className="w-full text-left text-sm py-2 hover:text-black text-gray-600 cursor-pointer"
                  >
                    Settings
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left text-sm py-2 flex items-center gap-2 text-red-500 cursor-pointer"
                  >
                    <HiOutlineLogout size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile menu */}
        {userData && showMenu && (
          <div className="xl:hidden absolute left-0 right-0 top-full mt-2 bg-white border border-gray-200 shadow-xl rounded-2xl p-3 z-40">
            {NAV_LINKS.map((link) => (
              <button
                key={link.path}
                onClick={() => go(link.path)}
                className={`block w-full text-left px-4 py-3 rounded-xl text-sm cursor-pointer ${
                  location.pathname === link.path ? 'bg-black text-white' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
        )}
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}

export default Navbar;
