import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import Navbar from "../components/Navbar";
import { StatusPill } from "../components/ProblemRow";
import { ServerUrl } from "../config";

const formatDate = (key) => new Date(key + "T00:00:00").toLocaleDateString("en-IN", { dateStyle: "medium" });

function DsaProblem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [explanation, setExplanation] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [notes, setNotes] = useState("");
  const [notesMsg, setNotesMsg] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + `/api/dsa/problems/${id}`, { withCredentials: true, timeout: 60000 });
        setData(res.data);
        setNotes(res.data.notes);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this problem.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, reloadKey]);

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await axios.post(ServerUrl + `/api/dsa/problems/${id}/submit`, { explanation, code }, { withCredentials: true });
      setResult(res.data);
      setExplanation("");
      setCode("");
      setReloadKey((k) => k + 1); // refresh status and history
    } catch (err) {
      setError(err.response?.data?.message || "Could not check your answer. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const saveNotes = async () => {
    try {
      await axios.put(ServerUrl + `/api/dsa/problems/${id}/notes`, { notes }, { withCredentials: true });
      setNotesMsg("Saved");
      setTimeout(() => setNotesMsg(""), 1500);
    } catch (err) {
      setNotesMsg(err.response?.data?.message || "Could not save");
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

  const problem = data?.problem;
  const canSubmit = !submitting && (explanation.trim().length >= 20 || code.trim());

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <button onClick={() => navigate("/dsa")} className="text-sm text-gray-500 hover:text-black cursor-pointer">
          &larr; DSA Practice
        </button>

        {loading && <p className="text-gray-400">Preparing the problem. This can take a few seconds the first time...</p>}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        {problem && (
          <>
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-800">{problem.title}</h1>
                  <p className="text-sm text-gray-400 mt-1 capitalize">
                    {problem.pattern} · {problem.difficulty}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill problem={problem} />
                  <a href={problem.link} target="_blank" rel="noreferrer" className="text-sm text-emerald-600 hover:underline">
                    Find on LeetCode &rarr;
                  </a>
                </div>
              </div>

              {data.statement ? (
                <>
                  <p className="text-gray-700 leading-relaxed whitespace-pre-line">{data.statement}</p>
                  <p className="text-xs text-gray-400">This statement is written by AI for this classic problem. The original on LeetCode may differ in wording.</p>
                </>
              ) : (
                <p className="text-sm text-amber-600">{data.statementError}</p>
              )}

              {data.revisionDue && (
                <p className="bg-blue-50 text-blue-800 text-sm rounded-2xl p-4">
                  Revision is due. Explain your approach again from memory without looking at old notes.
                </p>
              )}
              {data.isRevision && !data.revisionDue && problem.nextReview && (
                <p className="text-sm text-gray-500">Next revision: {formatDate(problem.nextReview)}</p>
              )}
              {problem.mastered && <p className="text-sm text-purple-700">You passed all three revisions. Mastered.</p>}
            </div>

            {/* Result of the latest attempt */}
            {result && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
                <div className="flex items-end gap-3">
                  <span className={`text-5xl font-bold ${result.passed ? "text-emerald-600" : "text-red-500"}`}>{result.score}</span>
                  <span className="text-gray-400 mb-1">/ 10</span>
                </div>
                <p className={`text-sm rounded-2xl p-4 ${result.passed ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
                  {result.mastered
                    ? "Revision passed. You have mastered this problem."
                    : result.passed && result.newlySolved
                    ? `Solved. Your first revision is on ${formatDate(result.nextReview)}.`
                    : result.passed
                    ? `Revision passed. Next revision on ${formatDate(result.nextReview)}.`
                    : result.isRevision
                    ? `Not quite. It comes back for revision on ${formatDate(result.nextReview)}.`
                    : `Not solved yet. You need ${result.passScore}/10. Read the feedback and try again.`}
                </p>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-1">Feedback</p>
                  <p className="text-gray-600">{result.feedback}</p>
                </div>
                {result.idealApproach && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                    <p className="text-sm font-semibold text-emerald-700 mb-1">Best approach</p>
                    <p className="text-gray-700 text-sm">{result.idealApproach}</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* Attempt */}
            {data.statement && (
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
                <h3 className="font-semibold text-gray-800">{data.isRevision ? "Revise this problem" : "Solve it here"}</h3>
                <textarea
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain your approach: the idea, the data structure, and the time and space complexity..."
                  className="w-full h-32 bg-gray-100 p-4 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 text-gray-800"
                />
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={onCodeKeyDown}
                  spellCheck={false}
                  placeholder="// Your code (any language, optional but recommended)"
                  className="w-full h-56 bg-gray-900 text-green-300 font-mono text-sm p-4 rounded-2xl resize-none outline-none border border-gray-700 focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-400">
                  A problem is marked solved only when your explanation scores 6/10 or more. Code is read by AI, not run.
                </p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={submit}
                  disabled={!canSubmit}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? "Checking..." : "Check my solution"}
                </motion.button>
              </div>
            )}

            {/* Notes */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">My notes</h3>
                <span className="text-xs text-emerald-600">{notesMsg}</span>
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={saveNotes}
                rows={4}
                placeholder="Write the key idea, a trick, or what you got wrong. These are shown to you when you revise."
                className="w-full bg-gray-50 p-4 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 text-sm text-gray-800"
              />
            </div>

            {/* History */}
            {data.history.length > 0 && (
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                <h3 className="font-semibold text-gray-800 mb-3">Your attempts</h3>
                <div className="divide-y divide-gray-100">
                  {data.history.map((h, i) => (
                    <div key={i} className="py-3 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm text-gray-700">
                          {formatDate(h.date)}
                          {h.isRevision ? " · revision" : ""}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{h.feedback}</p>
                      </div>
                      <span className={`text-sm font-semibold shrink-0 ${h.passed ? "text-emerald-600" : "text-red-500"}`}>{h.score}/10</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default DsaProblem;
