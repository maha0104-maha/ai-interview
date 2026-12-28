import { BsRobot } from 'react-icons/bs';

function Footer() {
  return (
    <div className="bg-[#f3f3f3] flex justify-center px-4 pb-10 pt-6">
      <div className="w-full max-w-6xl bg-white rounded-[24px] shadow-sm border border-gray-200 py-8 px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="bg-black text-white p-2 rounded-lg">
              <BsRobot size={16} />
            </div>
            <div>
              <h2 className="font-semibold leading-tight">InterviewIQ.AI</h2>
              <p className="text-xs text-gray-400">Practice interviews that talk back.</p>
            </div>
          </div>

          <nav className="flex flex-wrap justify-center gap-6 text-sm text-gray-500">
            <a href="#how-it-works" className="hover:text-black">How it works</a>
            <a href="#features" className="hover:text-black">Features</a>
            <a href="#faq" className="hover:text-black">FAQ</a>
          </nav>
        </div>

        <div className="border-t border-gray-100 mt-6 pt-5 text-center">
          <p className="text-gray-400 text-xs max-w-2xl mx-auto">
            Practice questions are written by AI and are not real questions from any company. Scores are guidance to help you improve, not a
            prediction of any hiring decision.
          </p>
          <p className="text-gray-400 text-xs mt-2">© {new Date().getFullYear()} InterviewIQ.AI. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}

export default Footer;
