import { useState } from "react";
import { motion } from "motion/react";
import {
  FaUserTie,
  FaBriefcase,
  FaFileUpload,
  FaMicrophoneAlt,
  FaChartLine,
} from "react-icons/fa";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { ServerUrl, CREDITS_ENABLED } from "../config";

const DOMAINS = [
  "Machine Learning",
  "Agentic AI",
  "Generative AI & LLMs",
  "Data Science",
  "Web Development",
  "System Design",
  "Databases & SQL",
  "Operating Systems & Networks",
  "Cloud & DevOps",
];

function Step1Setup({ onStart, initial }) {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const [role, setRole] = useState(initial?.role || userData?.settings?.defaultRole || "");
  const [experience, setExperience] = useState(initial?.experience || userData?.settings?.defaultExperience || "");
  const [mode, setMode] = useState(initial?.mode || "Technical");
  const [domain, setDomain] = useState(initial?.domain || DOMAINS[0]);
  const [fullInterview, setFullInterview] = useState(Boolean(initial?.fullInterview));
  const [resumeFile, setResumeFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [resumeText, setResumeText] = useState("");
  const [analysisDone, setAnalysisDone] = useState(false);
  const [githubAdded, setGithubAdded] = useState([]);
  const [githubBusy, setGithubBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;
    setAnalyzing(true);
    setError("");

    const formData = new FormData();
    formData.append("resume", resumeFile);

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/resume",
        formData,
        { withCredentials: true }
      );

      setRole(result.data.role || "");
      setExperience(result.data.experience || "");
      setProjects(result.data.projects || []);
      setSkills(result.data.skills || []);
      setResumeText(result.data.resumeText || "");
      setAnalysisDone(true);
    } catch (error) {
      console.error(error);
      setError(error.response?.data?.message || "Resume analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const importGithubProjects = async () => {
    if (githubBusy) return;
    setGithubBusy(true);
    setError("");
    try {
      const res = await axios.get(ServerUrl + "/api/github", { withCredentials: true });
      if (!res.data.username) {
        setError("Connect your GitHub account on the dashboard first.");
        return;
      }
      const items = res.data.repos
        .slice(0, 6)
        .map((r) => (r.description ? `${r.name}: ${r.description}` : r.name));
      setGithubAdded(items);
      setProjects((prev) => [...new Set([...prev, ...items])]);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your GitHub projects.");
    } finally {
      setGithubBusy(false);
    }
  };

  const handleStart = async () => {
    if (!role || !experience) return;
    setLoading(true);
    setError("");
    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/generate-questions",
        { role, experience, mode, domain, fullInterview, scheduleId: initial?.scheduleId, runId: initial?.runId, roundKey: initial?.roundKey, resumeText, projects, skills },
        { withCredentials: true }
      );
      if (userData && result.data.creditsLeft !== undefined) {
        dispatch(setUserData({ ...userData, credits: result.data.creditsLeft }));
      }
      if (onStart) {
        onStart(result.data);
      }
    } catch (error) {
      console.error(error);
      setError(error.response?.data?.message || "Could not start the interview. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 px-4"
    >
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl grid md:grid-cols-2 overflow-hidden">
        {/* Left Column */}
        <motion.div
          initial={{ x: -80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className="relative bg-gradient-to-br from-green-50 to-green-100 p-12 flex flex-col justify-center"
        >
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            Start Your AI Interview
          </h2>

          <p className="text-gray-600 mb-10">
            Practice real interview scenarios powered by AI. Improve
            communication, technical skills, and confidence.
          </p>

          <div className="space-y-5">
            {[
              {
                icon: <FaUserTie className="text-green-600 text-xl" />,
                text: "Choose Role & Experience",
              },
              {
                icon: <FaMicrophoneAlt className="text-green-600 text-xl" />,
                text: "Smart Voice Interview",
              },
              {
                icon: <FaChartLine className="text-green-600 text-xl" />,
                text: "Performance Analytics",
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + index * 0.15 }}
                whileHover={{ scale: 1.03 }}
                className="flex items-center space-x-4 bg-white p-4 rounded-xl shadow-sm cursor-pointer"
              >
                {item.icon}
                <span className="font-medium text-gray-700">{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Right Column (Interview SetUp Form) */}
        <motion.div
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className="p-12 bg-white"
        >
          <h2 className="text-3xl font-bold text-gray-800 mb-8">
            Interview SetUp
          </h2>

          <div className="space-y-6">
            {/* Role Input */}
            <div className="relative">
              <FaUserTie className="absolute top-4 left-4 text-gray-400" />
              <input
                type="text"
                placeholder="Enter role (e.g. Full Stack Developer)"
                className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
                onChange={(e) => setRole(e.target.value)}
                value={role}
              />
            </div>

            {/* Experience Input */}
            <div className="relative">
              <FaBriefcase className="absolute top-4 left-4 text-gray-400" />
              <input
                type="text"
                placeholder="Experience (e.g. 2 years)"
                className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition"
                onChange={(e) => setExperience(e.target.value)}
                value={experience}
              />
            </div>

            {initial?.runId ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-emerald-700">{initial.company} Rounds</p>
                <p className="text-gray-800 font-medium">{initial.roundTitle}</p>
                <p className="text-xs text-gray-500 mt-1">The round sets the interview type and topics. You only need to confirm your role and experience.</p>
              </div>
            ) : (
              <>
            {/* Interview Mode Select */}
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition bg-white text-gray-700"
            >
              <option value="Technical">Technical Interview</option>
              <option value="HR">HR Interview</option>
              <option value="DSA">DSA Mock Test (explain + code)</option>
              <option value="Domain">Domain Interview (ML, Agentic AI...)</option>
            </select>

            {mode === "Domain" && (
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition bg-white text-gray-700"
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            {/* Interview length */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFullInterview(false)}
                className={`py-3 px-3 rounded-xl border text-sm transition cursor-pointer ${
                  !fullInterview ? "border-green-500 bg-green-50 text-green-700" : "border-gray-200 text-gray-600"
                }`}
              >
                Quick
                <span className="block text-xs text-gray-400">
                  {mode === "DSA" ? "2 problems" : "5 questions"}{CREDITS_ENABLED ? " · 50 credits" : ""}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFullInterview(true)}
                className={`py-3 px-3 rounded-xl border text-sm transition cursor-pointer ${
                  fullInterview ? "border-green-500 bg-green-50 text-green-700" : "border-gray-200 text-gray-600"
                }`}
              >
                Full 1 hour
                <span className="block text-xs text-gray-400">
                  {mode === "DSA" ? "3 problems" : mode === "Domain" ? "10 questions" : "12 questions"}{CREDITS_ENABLED ? " · 100 credits" : ""}
                </span>
              </button>
            </div>

              </>
            )}

            {/* Resume Upload Box (shown before analysis completes) */}
            {!analysisDone && (
              <motion.div
                whileHover={{ scale: 1.01 }}
                onClick={() => document.getElementById("resumeUpload").click()}
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-green-500 hover:bg-green-50/50 transition"
              >
                <FaFileUpload className="text-4xl text-green-600 mx-auto mb-3" />
                <input
                  type="file"
                  accept="application/pdf"
                  id="resumeUpload"
                  className="hidden"
                  onChange={(e) => setResumeFile(e.target.files[0])}
                />
                <p className="text-gray-600 font-medium">
                  {resumeFile
                    ? resumeFile.name
                    : "Click to upload resume (Optional)"}
                </p>

                {resumeFile && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUploadResume();
                    }}
                    className="mt-4 bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition"
                  >
                    {analyzing ? "Analyzing Resume..." : "Analyze Resume"}
                  </motion.button>
                )}
              </motion.div>
            )}

            {/* Resume Analysis Result Card (matches the UI screenshot) */}
            {analysisDone && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-4"
              >
                <h3 className="text-lg font-semibold text-gray-800">
                  Resume Analysis Result
                </h3>

                {projects.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      Projects:
                    </p>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      {projects.map((proj, idx) => (
                        <li key={idx}>{proj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {skills.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Skills:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* GitHub projects */}
            <div className="border border-gray-200 rounded-xl p-4">
              {githubAdded.length === 0 ? (
                <button
                  type="button"
                  onClick={importGithubProjects}
                  disabled={githubBusy}
                  className="text-sm text-gray-700 hover:text-black disabled:opacity-60 cursor-pointer"
                >
                  {githubBusy ? "Loading..." : "+ Add my GitHub projects to the questions"}
                </button>
              ) : (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Projects from GitHub:</p>
                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    {githubAdded.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            {/* Start Interview Button */}
            <motion.button
              type="button"
              disabled={!role || !experience || loading}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStart}
              className="w-full disabled:bg-gray-600 bg-green-600 hover:bg-green-700 text-white py-3 rounded-full text-lg font-semibold transition duration-300 shadow-md cursor-pointer"
            >
              {loading ? "Starting..." : "Start Interview"}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default Step1Setup;