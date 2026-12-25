import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import { FaFileUpload, FaTrash } from "react-icons/fa";
import Navbar from "../components/Navbar";
import GithubCard from "../components/GithubCard";
import { ServerUrl } from "../config";

function ResumeBuilder() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [useGithub, setUseGithub] = useState(true);
  const [github, setGithub] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/resumes", { withCredentials: true });
        setResumes(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load your resumes.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const canGenerate = targetRole.trim() && (resumeFile || (github && useGithub)) && !generating;

  const generate = async () => {
    if (!canGenerate) return;
    setGenerating(true);
    setError("");
    const form = new FormData();
    form.append("targetRole", targetRole);
    form.append("jobDescription", jobDescription);
    form.append("useGithub", String(useGithub && Boolean(github)));
    if (resumeFile) form.append("resume", resumeFile);
    try {
      const res = await axios.post(ServerUrl + "/api/resumes/generate", form, { withCredentials: true, timeout: 120000 });
      navigate(`/resume-builder/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not build the resume. Please try again.");
      setGenerating(false);
    }
  };

  const createBlank = async () => {
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const res = await axios.post(ServerUrl + "/api/resumes", { title: "My Resume" }, { withCredentials: true });
      navigate(`/resume-builder/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create a resume.");
      setCreating(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this resume? This cannot be undone.")) return;
    try {
      await axios.delete(ServerUrl + `/api/resumes/${id}`, { withCredentials: true });
      setResumes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete.");
    }
  };

  const field =
    "w-full py-2.5 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white";

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-10 pb-16 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Resume Builder</h1>
          <p className="text-gray-500 mt-1">
            Build a new resume for the role you want. We write it from your real experience and show which required skills you are missing.{" "}
            <button onClick={() => navigate("/resume-tailor")} className="text-emerald-600 hover:underline cursor-pointer">
              Or tailor an existing resume to a job description
            </button>
          </p>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        {/* Create with AI */}
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-4">
            <h3 className="font-semibold text-gray-800">Build a resume for a role</h3>
            <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Role you are applying for (e.g. Frontend Developer)" className={field} />
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={5}
              placeholder="Paste the job description (optional, but gives a better match)"
              className={`${field} resize-none`}
            />
            <label className="flex items-center gap-3 border-2 border-dashed border-gray-300 rounded-2xl px-4 py-3 cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition">
              <FaFileUpload className="text-emerald-600 shrink-0" />
              <span className="text-sm text-gray-600 truncate">{resumeFile ? resumeFile.name : "Upload your current resume (PDF, optional)"}</span>
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} />
            </label>
            <label className={`flex items-center gap-2 text-sm ${github ? "text-gray-600 cursor-pointer" : "text-gray-300"}`}>
              <input type="checkbox" checked={useGithub && Boolean(github)} disabled={!github} onChange={(e) => setUseGithub(e.target.checked)} />
              Use my GitHub projects {!github && "(connect GitHub on the right first)"}
            </label>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={generate}
              disabled={!canGenerate}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {generating ? "Writing your resume..." : "Build My Resume"}
            </motion.button>
            <p className="text-xs text-gray-400">
              We only use facts from your resume and GitHub. Nothing is invented, and skills you do not have are listed separately so you can work on them.
            </p>
          </div>

          <GithubCard onChange={setGithub} />
        </div>

        {/* Saved resumes */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-800">Your resumes</h3>
            <button onClick={createBlank} disabled={creating} className="text-sm text-emerald-600 cursor-pointer disabled:opacity-60">
              + Start from blank
            </button>
          </div>
          {loading && <p className="text-gray-400 text-sm">Loading...</p>}
          {!loading && resumes.length === 0 && <p className="text-sm text-gray-400">No resumes yet.</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.map((r) => (
              <div key={r.id} className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5 flex flex-col gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 truncate">{r.title}</p>
                  <p className="text-xs text-gray-400 capitalize">
                    {r.template} · updated {new Date(r.updatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                  </p>
                </div>
                <div className="flex gap-2 mt-auto">
                  <button onClick={() => navigate(`/resume-builder/${r.id}`)} className="flex-1 bg-black text-white py-2 rounded-full text-sm cursor-pointer">
                    Edit
                  </button>
                  <button
                    onClick={() => remove(r.id)}
                    className="px-4 border border-gray-300 text-gray-500 hover:text-red-500 rounded-full cursor-pointer"
                    aria-label="Delete resume"
                  >
                    <FaTrash size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;
