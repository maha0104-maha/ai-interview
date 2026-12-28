import { useState } from 'react';
import Navbar from '../components/Navbar';
import { useSelector } from 'react-redux';
import { motion } from 'motion/react';
import {
  BsRobot,
  BsMic,
  BsClock,
  BsBarChart,
  BsQuestionCircle,
  BsCodeSlash,
  BsCpu,
  BsBuilding,
  BsListCheck,
  BsFire,
  BsFileEarmarkText,
  BsGlobe,
  BsBell,
  BsLock,
  BsCheckCircleFill,
  BsChevronDown,
} from 'react-icons/bs';
import { HiSparkles } from 'react-icons/hi';
import { useNavigate } from 'react-router-dom';
import AuthModel from '../components/AuthModel';
import Footer from '../components/Footer';

import aiAnsImg from '../assets/ai-ans.png';
import resumeImg from '../assets/resume.png';
import historyImg from '../assets/history.png';
import confiImg from '../assets/confi.png';
import hrImg from '../assets/HR.png';
import techImg from '../assets/tech.png';

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
};

/* ------------------------ small product mockups (drawn with CSS) ------------------------ */
function InterviewMockup() {
  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="absolute -inset-4 bg-gradient-to-br from-green-100 via-white to-emerald-100 rounded-[2.5rem] blur-xl opacity-80" />
      <div className="relative bg-white rounded-3xl border border-gray-200 shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center">
              <BsRobot size={22} />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800">AI Interviewer</p>
              <p className="text-xs text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Speaking
              </p>
            </div>
          </div>
          <div className="relative w-12 h-12">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" stroke="#e5e7eb" strokeWidth="4" fill="none" />
              <circle cx="24" cy="24" r="20" stroke="#10b981" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="126" strokeDashoffset="38" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold text-gray-700">42s</span>
          </div>
        </div>

        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
          <p className="text-[11px] text-gray-400 mb-1">Question 2 of 5</p>
          <p className="text-sm font-medium text-gray-800 leading-relaxed">
            Walk me through a project where you had to choose between two approaches. What made you pick one?
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3">
          <p className="text-[11px] font-semibold text-emerald-700">Follow-up</p>
          <p className="text-sm text-gray-800">Why did you choose that time complexity?</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center shrink-0">
            <BsMic />
          </div>
          <div className="flex-1 h-10 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-sm font-semibold flex items-center justify-center">
            Submit Answer
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.8, duration: 0.4 }}
          className="absolute -right-3 -bottom-5 bg-white border border-gray-200 shadow-xl rounded-2xl px-4 py-3"
        >
          <p className="text-[11px] text-gray-400">Your score</p>
          <p className="text-2xl font-bold text-emerald-600">
            7.5<span className="text-sm text-gray-400 font-medium"> / 10</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function PlanMockup() {
  const rows = [
    { t: 'Two Sum', pill: 'Solved · 8.5', cls: 'bg-emerald-50 text-emerald-700' },
    { t: 'Valid Anagram', pill: 'Revise now', cls: 'bg-blue-50 text-blue-700' },
    { t: 'Group Anagrams', pill: 'Attempted · 4', cls: 'bg-amber-50 text-amber-700' },
    { t: 'Valid Parentheses', pill: 'Mastered', cls: 'bg-purple-50 text-purple-700' },
    { t: 'Min Stack', pill: 'Not started', cls: 'bg-gray-100 text-gray-500' },
  ];
  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-xl p-5 w-full">
      <p className="text-xs text-gray-400">Your plan</p>
      <p className="font-semibold text-gray-800">Core sheet in 100 days</p>
      <p className="text-xs text-gray-500 mt-1">Day 11 of 100 · 3 of 164 solved</p>
      <div className="h-2 bg-gray-200 rounded-full mt-3 overflow-hidden">
        <div className="h-full w-[18%] bg-emerald-500 rounded-full" />
      </div>
      <div className="mt-3 divide-y divide-gray-100">
        {rows.map((r) => (
          <div key={r.t} className="flex items-center justify-between py-2.5 text-sm">
            <span className="text-gray-700">{r.t}</span>
            <span className={`text-xs px-2.5 py-1 rounded-full ${r.cls}`}>{r.pill}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RoundsMockup() {
  const rounds = [
    { t: 'Online Assessment', note: 'Passed · 8/10', state: 'done' },
    { t: 'Basic DSA', note: 'Ready to start', state: 'open' },
    { t: 'Dynamic Programming', note: 'Pass the previous round', state: 'locked' },
    { t: 'Leadership Principles', note: 'Pass the previous round', state: 'locked' },
  ];
  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-xl p-5 w-full">
      <p className="text-xs text-gray-400">Company rounds</p>
      <p className="font-semibold text-gray-800 mb-3">Amazon style process</p>
      <div className="space-y-2.5">
        {rounds.map((r, i) => (
          <div key={r.t} className={`flex items-center gap-3 rounded-2xl border p-3 ${r.state === 'locked' ? 'border-gray-100 opacity-60' : 'border-gray-200'}`}>
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-semibold ${
                r.state === 'done' ? 'bg-emerald-100 text-emerald-700' : r.state === 'open' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-400'
              }`}
            >
              {r.state === 'done' ? <BsCheckCircleFill /> : r.state === 'locked' ? <BsLock size={13} /> : i + 1}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{r.t}</p>
              <p className="text-xs text-gray-400">{r.note}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------- the page ----------------------------------- */
function Home() {
  const { userData } = useSelector((state) => state.user);
  const [showAuth, setShowAuth] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  const start = () => {
    if (!userData) {
      setShowAuth(true);
      return;
    }
    navigate('/');
  };

  const steps = [
    {
      icon: <BsRobot size={24} />,
      step: 'STEP 1',
      title: 'Choose your interview',
      desc: 'Pick HR, Technical, DSA or a domain like ML and Agentic AI. Add your resume or GitHub projects for questions about your own work.',
    },
    {
      icon: <BsMic size={24} />,
      step: 'STEP 2',
      title: 'Talk it out loud',
      desc: 'The AI asks the question in a voice. You answer by speaking or typing, against a timer, and get follow-ups like "why did you choose that?".',
    },
    {
      icon: <BsBarChart size={24} />,
      step: 'STEP 3',
      title: 'Get scored and improve',
      desc: 'See scores for confidence, communication and correctness, read the feedback, and track your progress over time.',
    },
  ];

  const features = [
    { icon: <BsMic size={20} />, title: 'Voice interviews', desc: 'The AI speaks each question. You can answer with your voice and edit the text before you submit.' },
    { icon: <BsQuestionCircle size={20} />, title: '"Why" follow-ups', desc: 'Like a real interviewer, it asks why you chose an approach or a time complexity, then scores both answers.' },
    { icon: <BsCodeSlash size={20} />, title: 'DSA mock tests', desc: 'Explain your approach, write the code, and defend it. Built for the way coding interviews really go.' },
    { icon: <BsCpu size={20} />, title: 'Domain interviews', desc: 'Machine Learning, Agentic AI, Generative AI, System Design and more, with definitions, scenarios and practical questions.' },
    { icon: <BsBuilding size={20} />, title: 'Company rounds', desc: 'Work through a full hiring process round by round, from aptitude to DSA to behavioral. Pass a round to unlock the next.' },
    { icon: <BsListCheck size={20} />, title: 'DSA sheets and plans', desc: 'Pick 30, 100, 365 or custom days, or study by pattern. Solved problems come back for revision at the right time.' },
    { icon: <BsFire size={20} />, title: 'Daily challenge and streaks', desc: 'One new DSA problem every day. Build a practice streak and see your week at a glance.' },
    { icon: <BsFileEarmarkText size={20} />, title: 'Resume builder and tailor', desc: 'Build a resume for the role you want, see which required skills you are missing, and match it to any job description.' },
    { icon: <BsGlobe size={20} />, title: 'Portfolio builder', desc: 'Turn your resume and GitHub projects into a portfolio website in a few clicks. Download it and host it anywhere.' },
  ];

  const capabilities = [
    { image: aiAnsImg, icon: <BsBarChart size={20} />, title: 'AI answer evaluation', desc: 'Every answer is scored out of 10 for confidence, communication and correctness, with short feedback you can act on.' },
    { image: resumeImg, icon: <BsFileEarmarkText size={20} />, title: 'Questions from your resume', desc: 'Upload your resume and the questions are about your projects and skills, not a generic list.' },
    { image: confiImg, icon: <BsMic size={20} />, title: 'Real interview pressure', desc: 'Per-question timers and an optional full 1-hour interview help you get used to thinking and speaking under time.' },
    { image: historyImg, icon: <BsBell size={20} />, title: 'Progress and reminders', desc: 'See your scores over time, and get reminded about scheduled interviews, your streak, and problems due for revision.' },
  ];

  const modes = [
    { img: hrImg, title: 'HR interview', desc: 'Practice common HR questions and learn to answer them clearly and calmly.' },
    { img: techImg, title: 'Technical interview', desc: 'Questions about your role, skills and projects, getting harder as you go.' },
  ];

  const faqs = [
    { q: 'Can I try it without paying?', a: 'Yes. Sign in with Google and start your first interview straight away.' },
    { q: 'Does it really listen to my voice?', a: 'Yes. You can speak your answer, it is turned into text for you to check and edit, and then you submit it. You can also just type. Your browser will ask for microphone permission the first time.' },
    { q: 'Are the company questions real?', a: 'No. Company rounds follow the typical shape of each hiring process, and every question is written by AI for practice. They are not real questions from those companies.' },
    { q: 'Does it run my code?', a: 'No. The AI reads your explanation and your code, scores them, and asks why you chose your approach. It trains you to explain your thinking, but it is not a test-case judge.' },
    { q: 'What happens to my resume and my voice?', a: 'Your resume PDF is read to find your skills and projects, then deleted from our server. The text of your resume is kept with your interviews so questions can use it. Your voice recording is sent to a speech service to be turned into text and is not saved by us.' },
    { q: 'Does it work on my phone?', a: 'Yes, the site is designed for phones as well as computers. Voice features need a browser that allows microphone access.' },
  ];

  const primaryBtn =
    'bg-black text-white px-10 py-3 rounded-full hover:opacity-90 transition shadow-md cursor-pointer';

  return (
    <div className="min-h-screen bg-[#f3f3f3] flex flex-col">
      <Navbar />

      <div className="flex-1 px-6 pt-16 pb-10 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          {/* ------------------------------- Hero ------------------------------- */}
          <div className="grid lg:grid-cols-[1.1fr_1fr] gap-14 items-center mb-28">
            <div className="text-center lg:text-left">
              <div className="flex justify-center lg:justify-start mb-6">
                <div className="bg-white border border-gray-200 text-gray-600 text-sm px-4 py-2 rounded-full flex items-center gap-2">
                  <HiSparkles size={16} className="text-green-600" />
                  AI-powered interview practice
                </div>
              </div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-4xl md:text-6xl font-semibold leading-tight"
              >
                Practice interviews that{' '}
                <span className="bg-green-100 text-green-600 px-4 py-1 rounded-full inline-block mt-2">talk back</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
                className="text-gray-500 mt-6 max-w-xl mx-auto lg:mx-0 text-lg"
              >
                Speak your answers, get asked the follow-up questions a real interviewer would ask, and see exactly where to improve. From HR
                and DSA to ML and company-style rounds.
              </motion.p>

              <div className="flex flex-wrap justify-center lg:justify-start gap-4 mt-9">
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} onClick={start} className={primaryBtn}>
                  Start for free
                </motion.button>
                <a
                  href="#how-it-works"
                  className="border border-gray-300 px-10 py-3 rounded-full hover:bg-white transition cursor-pointer text-gray-700"
                >
                  See how it works
                </a>
              </div>

              <div className="flex flex-wrap justify-center lg:justify-start gap-2 mt-8 text-xs text-gray-500">
                {['Voice interviews', 'DSA mock tests', 'Company rounds', 'Resume and portfolio builder'].map((t) => (
                  <span key={t} className="bg-white border border-gray-200 px-3 py-1.5 rounded-full">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
              <InterviewMockup />
            </motion.div>
          </div>

          {/* ---------------------------- How it works ---------------------------- */}
          <div id="how-it-works" className="mb-32 scroll-mt-10">
            <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-4xl font-semibold text-center mb-20">
              How it <span className="text-green-600">works</span>
            </motion.h2>
            <div className="flex flex-col md:flex-row justify-center items-center md:items-stretch gap-10">
              {steps.map((item, index) => (
                <motion.div
                  key={index}
                  {...fadeUp}
                  transition={{ duration: 0.6, delay: index * 0.15 }}
                  whileHover={{ rotate: 0, scale: 1.04 }}
                  className={`relative bg-white rounded-3xl border-2 border-green-100 hover:border-green-500 p-10 w-80 max-w-[90%] shadow-md hover:shadow-2xl transition-all duration-300 ${
                    index === 0 ? 'md:rotate-[-3deg]' : ''
                  } ${index === 1 ? 'md:rotate-[2deg] md:-mt-4 shadow-xl' : ''} ${index === 2 ? 'md:rotate-[-2deg]' : ''}`}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-white border-2 border-green-500 text-green-600 w-16 h-16 rounded-2xl flex items-center justify-center shadow-md">
                    {item.icon}
                  </div>
                  <div className="pt-10 text-center">
                    <div className="text-xs text-green-600 font-semibold mb-2 tracking-wider">{item.step}</div>
                    <h3 className="font-semibold text-lg mb-3">{item.title}</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ------------------------------ Features ------------------------------ */}
          <div id="features" className="mb-32 scroll-mt-10">
            <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-4xl font-semibold text-center mb-4">
              Everything you need to get <span className="text-green-600">interview ready</span>
            </motion.h2>
            <p className="text-gray-500 text-center max-w-2xl mx-auto mb-14">
              One place to practise speaking, coding, and preparing your resume, with feedback after every answer.
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
                  whileHover={{ y: -6 }}
                  className="bg-white border border-gray-200 rounded-3xl p-7 shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="bg-green-50 text-green-600 w-11 h-11 rounded-xl flex items-center justify-center mb-4">{f.icon}</div>
                  <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ------------------------- Plans and rounds showcase ------------------------- */}
          <div className="mb-32 space-y-24">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <motion.div {...fadeUp} transition={{ duration: 0.6 }}>
                <p className="text-sm font-semibold text-green-600 mb-2">DSA PRACTICE</p>
                <h3 className="text-3xl font-semibold mb-4">A study plan that paces you and remembers for you</h3>
                <p className="text-gray-500 leading-relaxed mb-5">
                  Choose a sheet, a length and the patterns you care about. You get a daily target, a catch-up plan if you fall behind, and a revision
                  queue that brings solved problems back after 3, 7 and 21 days.
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex gap-2"><BsCheckCircleFill className="text-green-600 mt-0.5 shrink-0" /> No plain tick boxes. A problem counts as solved only after you explain it and it is checked.</li>
                  <li className="flex gap-2"><BsCheckCircleFill className="text-green-600 mt-0.5 shrink-0" /> Starter, Core and Master sheets, or pick patterns like Graphs and DP.</li>
                  <li className="flex gap-2"><BsCheckCircleFill className="text-green-600 mt-0.5 shrink-0" /> Your own notes on every problem, shown when you revise.</li>
                </ul>
              </motion.div>
              <motion.div {...fadeUp} transition={{ duration: 0.6, delay: 0.1 }}>
                <PlanMockup />
              </motion.div>
            </div>

            <div className="grid md:grid-cols-2 gap-12 items-center">
              <motion.div {...fadeUp} transition={{ duration: 0.6 }} className="md:order-2">
                <p className="text-sm font-semibold text-green-600 mb-2">COMPANY ROUNDS</p>
                <h3 className="text-3xl font-semibold mb-4">Practise the whole process, one round at a time</h3>
                <p className="text-gray-500 leading-relaxed mb-5">
                  Start with an aptitude test, move to basic DSA, then dynamic programming and behavioral questions. Score 6 out of 10 to unlock the
                  next round, and retry any round you miss.
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex gap-2"><BsCheckCircleFill className="text-green-600 mt-0.5 shrink-0" /> Amazon, Google, Microsoft and service-company style rounds.</li>
                  <li className="flex gap-2"><BsCheckCircleFill className="text-green-600 mt-0.5 shrink-0" /> Timed aptitude tests with a full answer review.</li>
                  <li className="flex gap-2"><BsClock className="text-green-600 mt-0.5 shrink-0" /> All questions are AI-written practice, not real company questions.</li>
                </ul>
              </motion.div>
              <motion.div {...fadeUp} transition={{ duration: 0.6, delay: 0.1 }} className="md:order-1">
                <RoundsMockup />
              </motion.div>
            </div>
          </div>

          {/* --------------------------- AI capabilities --------------------------- */}
          <div className="mb-32">
            <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-4xl font-semibold text-center mb-16">
              Feedback that helps you <span className="text-green-600">improve</span>
            </motion.h2>
            <div className="grid md:grid-cols-2 gap-10">
              {capabilities.map((item, index) => (
                <motion.div
                  key={index}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="flex flex-col sm:flex-row items-center gap-8">
                    <div className="w-36 h-36 flex-shrink-0 flex items-center justify-center">
                      <img src={item.image} alt={item.title} className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <div className="bg-green-50 text-green-600 w-10 h-10 rounded-xl flex items-center justify-center mb-4">{item.icon}</div>
                      <h3 className="font-semibold text-xl mb-2">{item.title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ---------------------------- Interview modes ---------------------------- */}
          <div className="mb-32">
            <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-4xl font-semibold text-center mb-16">
              Pick the interview you <span className="text-green-600">need</span>
            </motion.h2>
            <div className="grid md:grid-cols-2 gap-10">
              {modes.map((mode, index) => (
                <motion.div
                  key={index}
                  {...fadeUp}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -6 }}
                  className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="flex items-center justify-between gap-6">
                    <div className="w-1/2">
                      <h3 className="font-semibold text-xl mb-3">{mode.title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{mode.desc}</p>
                    </div>
                    <div className="w-1/2 flex justify-end">
                      <img src={mode.img} alt={mode.title} className="w-28 h-28 object-contain" />
                    </div>
                  </div>
                </motion.div>
              ))}
              <motion.div {...fadeUp} whileHover={{ y: -6 }} className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all">
                <div className="bg-green-50 text-green-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-4"><BsCodeSlash size={22} /></div>
                <h3 className="font-semibold text-xl mb-3">DSA mock test</h3>
                <p className="text-gray-500 text-sm leading-relaxed">Explain your approach, code it, and answer why you chose it. One-hour mode available.</p>
              </motion.div>
              <motion.div {...fadeUp} whileHover={{ y: -6 }} className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all">
                <div className="bg-green-50 text-green-600 w-12 h-12 rounded-2xl flex items-center justify-center mb-4"><BsCpu size={22} /></div>
                <h3 className="font-semibold text-xl mb-3">Domain interview</h3>
                <p className="text-gray-500 text-sm leading-relaxed">Machine Learning, Agentic AI and more, with definitions, scenarios and practical questions.</p>
              </motion.div>
            </div>
          </div>

          {/* ---------------------------------- FAQ ---------------------------------- */}
          <div id="faq" className="mb-28 scroll-mt-10 max-w-3xl mx-auto">
            <motion.h2 {...fadeUp} transition={{ duration: 0.6 }} className="text-4xl font-semibold text-center mb-12">
              Common <span className="text-green-600">questions</span>
            </motion.h2>
            <div className="space-y-3">
              {faqs.map((f, i) => {
                const open = openFaq === i;
                return (
                  <div key={f.q} className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(open ? -1 : i)}
                      className="w-full flex items-center justify-between gap-4 text-left px-6 py-4 cursor-pointer"
                      aria-expanded={open}
                    >
                      <span className="font-medium text-gray-800">{f.q}</span>
                      <BsChevronDown className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && <p className="px-6 pb-5 text-sm text-gray-500 leading-relaxed">{f.a}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ------------------------------ Final call to action ------------------------------ */}
          <motion.div
            {...fadeUp}
            transition={{ duration: 0.6 }}
            className="bg-black text-white rounded-[2rem] px-8 py-14 text-center shadow-xl"
          >
            <h2 className="text-3xl md:text-4xl font-semibold">Your next interview starts here</h2>
            <p className="text-gray-300 mt-4 max-w-xl mx-auto">
              Sign in with Google, pick an interview, and get your first score in minutes.
            </p>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.98 }}
              onClick={start}
              className="mt-8 bg-white text-black px-10 py-3 rounded-full font-medium hover:opacity-90 transition cursor-pointer"
            >
              Start for free
            </motion.button>
          </motion.div>
        </div>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}

      <Footer />
    </div>
  );
}

export default Home;
