import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "motion/react";
import { FaFire } from "react-icons/fa";
import Navbar from "../components/Navbar";
import WeekStrip from "../components/WeekStrip";
import { ServerUrl } from "../config";

const scoreColor = (score) =>
  score >= 7 ? "text-emerald-600" : score >= 5 ? "text-amber-500" : "text-red-500";

function DailyChallenge() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [explanation, setExplanation] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/daily", { withCredentials: true });
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load today's challenge.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const submit = async () => {
    if (submitting || (!explanation.trim() && !code.trim())) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await axios.post(ServerUrl + "/api/daily/submit", { explanation, code }, { withCredentials: true });
      setData((prev) => ({ ...prev, submission: res.data.submission, streak: res.data.streak, week: res.data.week }));
    } catch (err) {
      if (err.response?.status === 409 && err.response.data.submission) {
        setData((prev) => ({ ...prev, submission: err.response.data.submission }));
      } else {
        setError(err.response?.data?.message || "Could not submit. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onCodeKeyDown = (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const { selectionStart: start, selectionEnd: end } = e.target;
    setCode(code.slice(0, start) + "  " + code.slice(end));
    requestAnimationFrame(() => {
      e.target.selectionStart = e.target.selectionEnd = start + 2;
    });
  };

  const challenge = data?.challenge;
  const submission = data?.submission;

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Daily DSA Challenge</h1>
            <p className="text-gray-500 mt-1">One new problem every day. Explain your approach, then write the code.</p>
          </div>
          {data && (
            <div className="flex items-center gap-2 bg-orange-50 text-orange-600 px-4 py-2 rounded-full font-semibold shrink-0">
              <FaFire /> {data.streak.current} day streak
            </div>
          )}
        </div>

        {loading && <p className="text-gray-400">Preparing today's problem...</p>}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        {challenge && (
          <>
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full capitalize">{challenge.difficulty}</span>
                <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full capitalize">{challenge.topic}</span>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-3">{challenge.title}</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{challenge.question}</p>
            </div>

            {!submission ? (
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain your approach: idea, data structure, time and space complexity..."
                  className="w-full h-32 bg-gray-100 p-4 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 text-gray-800"
                />
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={onCodeKeyDown}
                  spellCheck={false}
                  placeholder="// Write your code here (any language)"
                  className="w-full h-64 bg-gray-900 text-green-300 font-mono text-sm p-4 rounded-2xl resize-none outline-none border border-gray-700 focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-400">You get one scored attempt per day. Your code is read by AI and is not run.</p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={submit}
                  disabled={submitting || (!explanation.trim() && !code.trim())}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Evaluating..." : "Submit Solution"}
                </motion.button>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-end gap-3">
                  <span className={`text-5xl font-bold ${scoreColor(submission.score)}`}>{submission.score}</span>
                  <span className="text-gray-400 mb-1">/ 10</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">Feedback</p>
                  <p className="text-gray-600">{submission.feedback}</p>
                </div>
                {submission.idealApproach && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                    <p className="text-sm font-semibold text-emerald-700 mb-1">Best approach</p>
                    <p className="text-gray-700 text-sm">{submission.idealApproach}</p>
                  </div>
                )}
                <p className="text-sm text-gray-400">Done for today. Come back tomorrow to keep your streak going.</p>
              </motion.div>
            )}

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
              <p className="text-sm font-semibold text-gray-700 mb-4">
                This week <span className="text-gray-400 font-normal">· longest streak {data.streak.longest} days</span>
              </p>
              <WeekStrip week={data.week} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default DailyChallenge;
