import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";

const formatClock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const LETTERS = ["A", "B", "C", "D"];

function AptitudeTest() {
  const { id, key } = useParams();
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const lockRef = useRef(false);
  const submitRef = useRef(null);

  useEffect(() => {
    const start = async () => {
      try {
        const res = await axios.post(
          ServerUrl + `/api/rounds/runs/${id}/rounds/${key}/aptitude/start`,
          {},
          { withCredentials: true, timeout: 90000 }
        );
        setTest(res.data);
        setAnswers(res.data.questions.map(() => -1));
        setLeft(res.data.remainingSec);
        setDeadline(Date.now() + res.data.remainingSec * 1000);
      } catch (err) {
        setError(err.response?.data?.message || "Could not start the test.");
      } finally {
        setLoading(false);
      }
    };
    start();
  }, [id, key]);

  // countdown based on the deadline, so it stays correct even if the tab is in the background
  useEffect(() => {
    if (!deadline || result) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        submitRef.current?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, result]);

  const submit = async () => {
    if (lockRef.current || !test) return;
    lockRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const res = await axios.post(
        ServerUrl + `/api/rounds/runs/${id}/rounds/${key}/aptitude/submit`,
        { answers },
        { withCredentials: true }
      );
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit. Please try again.");
      lockRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    submitRef.current = submit;
  });

  const answered = answers.filter((a) => a >= 0).length;
  const q = test?.questions[current];

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16 space-y-6">
        {loading && <p className="text-gray-400">Preparing your test. This can take a few seconds...</p>}
        {error && (
          <div className="space-y-3">
            <p className="text-red-500 text-sm">{error}</p>
            <button onClick={() => navigate(`/company-rounds/${id}`)} className="text-sm text-gray-600 underline cursor-pointer">
              Back to rounds
            </button>
          </div>
        )}

        {/* Taking the test */}
        {test && !result && q && (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-800">Aptitude Test</h1>
              <span
                className={`text-sm font-semibold px-3 py-1 rounded-full border ${
                  left <= 120 ? "text-red-600 border-red-200 bg-red-50" : "text-gray-600 border-gray-200 bg-white"
                }`}
              >
                Time left {formatClock(left)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {test.questions.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-9 h-9 rounded-full text-sm border cursor-pointer ${
                    i === current
                      ? "bg-black text-white border-black"
                      : answers[i] >= 0
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : "bg-white text-gray-500 border-gray-200"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <motion.div
              key={current}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8"
            >
              <p className="text-xs text-gray-400 capitalize mb-2">
                Question {current + 1} of {test.questions.length} · {q.category}
              </p>
              <p className="text-lg font-semibold text-gray-800 mb-5 whitespace-pre-line">{q.question}</p>
              <div className="space-y-3">
                {q.options.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => setAnswers(answers.map((a, j) => (j === current ? i : a)))}
                    className={`w-full text-left px-4 py-3 rounded-2xl border transition cursor-pointer ${
                      answers[current] === i
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <span className="font-semibold mr-2">{LETTERS[i]}.</span>
                    {opt}
                  </button>
                ))}
              </div>
            </motion.div>

            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setCurrent(Math.max(0, current - 1))}
                disabled={current === 0}
                className="px-6 py-2.5 border border-gray-300 rounded-full text-gray-600 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              {current < test.questions.length - 1 ? (
                <button
                  onClick={() => setCurrent(current + 1)}
                  className="px-6 py-2.5 bg-black text-white rounded-full cursor-pointer"
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={submitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 text-white rounded-full font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Submitting..." : `Submit (${answered}/${test.questions.length} answered)`}
                </button>
              )}
            </div>
            {current < test.questions.length - 1 && (
              <p className="text-xs text-gray-400 text-center">
                You can submit on the last question. Skipped questions count as wrong. Questions are AI-generated and may occasionally
                contain mistakes.
              </p>
            )}
          </>
        )}

        {/* Result */}
        {result && (
          <>
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
              <div className="flex items-end gap-3">
                <span className={`text-5xl font-bold ${result.passed ? "text-emerald-600" : "text-red-500"}`}>{result.score}</span>
                <span className="text-gray-400 mb-1">/ 10 · {result.correct} of {result.total} correct</span>
              </div>
              {result.passed ? (
                <p className="text-emerald-700 bg-emerald-50 rounded-2xl p-4 text-sm">
                  You passed.{" "}
                  {result.runCompleted
                    ? "You have completed every round!"
                    : result.nextTitle
                    ? `${result.nextTitle} is now unlocked.`
                    : ""}
                </p>
              ) : (
                <p className="text-red-600 bg-red-50 rounded-2xl p-4 text-sm">
                  You need {result.passScore}/10 to pass. Review the answers below, then try again with a fresh test.
                </p>
              )}
              <button
                onClick={() => navigate(`/company-rounds/${id}`)}
                className="bg-black text-white px-8 py-3 rounded-full hover:opacity-90 cursor-pointer"
              >
                Back to rounds
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
              <h3 className="font-semibold text-gray-800">Review</h3>
              {result.review.map((item, i) => {
                const right = item.yourIndex === item.correctIndex;
                return (
                  <div key={i} className="border-b border-gray-100 pb-5 last:border-0 last:pb-0">
                    <p className="font-medium text-gray-800">
                      {i + 1}. {item.question}
                    </p>
                    <p className={`text-sm mt-2 ${right ? "text-emerald-600" : "text-red-500"}`}>
                      Your answer: {item.yourIndex >= 0 ? `${LETTERS[item.yourIndex]}. ${item.options[item.yourIndex]}` : "Skipped"}
                    </p>
                    {!right && (
                      <p className="text-sm text-emerald-600">
                        Correct answer: {LETTERS[item.correctIndex]}. {item.options[item.correctIndex]}
                      </p>
                    )}
                    {item.explanation && <p className="text-sm text-gray-500 mt-1">{item.explanation}</p>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AptitudeTest;
