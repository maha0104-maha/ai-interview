import { useState } from "react";
import axios from "axios";
import { motion } from "motion/react";
import { FaFileUpload, FaCheckCircle, FaExclamationCircle, FaCopy } from "react-icons/fa";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";

function ScoreRing({ score }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const color = score >= 75 ? "#10b981" : score >= 50 ? "#f59e0b" : "#ef4444";
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} stroke="#e5e7eb" strokeWidth="8" fill="none" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-gray-800">{score}%</span>
        <span className="text-xs text-gray-400">match</span>
      </div>
    </div>
  );
}

function ResumeTailor() {
  const [resumeFile, setResumeFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState("");

  const canSubmit = resumeFile && jobDescription.trim().length >= 50 && !loading;

  const handleTailor = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("resume", resumeFile);
    formData.append("jobDescription", jobDescription);

    try {
      const res = await axios.post(ServerUrl + "/api/resume/tailor", formData, {
        withCredentials: true,
      });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Could not copy. Please select the text and copy it manually.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 pt-12 pb-16 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Resume Tailor</h1>
          <p className="text-gray-500 mt-1">
            Upload your resume and paste a job description. We show how well you match and how to improve,
            using only what is already in your resume.
          </p>
        </div>

        {/* Input card */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6 sm:p-8 grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Your resume (PDF)</label>
            <label className="flex flex-col items-center justify-center h-52 border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition text-center px-4">
              <FaFileUpload className="text-3xl text-emerald-600 mb-2" />
              <span className="text-sm text-gray-600">
                {resumeFile ? resumeFile.name : "Click to upload your PDF resume"}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Job description</label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job description here..."
              className="w-full h-52 bg-gray-100 p-4 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 text-gray-800 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleTailor}
              disabled={!canSubmit}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? "Analyzing your resume..." : "Tailor My Resume"}
            </motion.button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-center sm:items-start">
              <ScoreRing score={result.matchScore} />
              <div className="flex-1 w-full">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-800">Tailored summary</h3>
                  <button
                    onClick={() => copyText(result.summary, "summary")}
                    className="text-xs text-emerald-600 flex items-center gap-1 cursor-pointer"
                  >
                    <FaCopy /> {copied === "summary" ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">{result.summary}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaCheckCircle className="text-emerald-500" /> Matched keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.matchedKeywords.length === 0 && <p className="text-sm text-gray-400">None found.</p>}
                  {result.matchedKeywords.map((k) => (
                    <span key={k} className="bg-emerald-50 text-emerald-700 text-xs px-3 py-1 rounded-full">
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <FaExclamationCircle className="text-amber-500" /> Missing keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {result.missingKeywords.length === 0 && <p className="text-sm text-gray-400">Nothing major missing.</p>}
                  {result.missingKeywords.map((k) => (
                    <span key={k} className="bg-amber-50 text-amber-700 text-xs px-3 py-1 rounded-full">
                      {k}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-3">
                  Add these only if you truly have the skill.
                </p>
              </div>
            </div>

            {result.improvedBullets.length > 0 && (
              <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6 sm:p-8 space-y-5">
                <h3 className="font-semibold text-gray-800">Improved bullet points</h3>
                {result.improvedBullets.map((b, i) => (
                  <div key={i} className="border-b border-gray-100 pb-5 last:border-0 last:pb-0">
                    {b.original && (
                      <p className="text-sm text-gray-400 line-through mb-1">{b.original}</p>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-gray-800">{b.improved}</p>
                      <button
                        onClick={() => copyText(b.improved, `b${i}`)}
                        className="text-xs text-emerald-600 flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <FaCopy /> {copied === `b${i}` ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {result.suggestions.length > 0 && (
              <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-6 sm:p-8">
                <h3 className="font-semibold text-gray-800 mb-3">Tips to improve</h3>
                <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600">
                  {result.suggestions.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default ResumeTailor;
