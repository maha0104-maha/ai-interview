import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { motion } from "motion/react";
import {
  FaCode,
  FaBrain,
  FaUserTie,
  FaClock,
  FaFileAlt,
  FaIdBadge,
  FaCalendarPlus,
  FaTrophy,
  FaChartLine,
  FaCheckCircle,
  FaFire,
  FaLaptopCode,
  FaBuilding,
  FaLayerGroup,
} from "react-icons/fa";
import Navbar from "../components/Navbar";
import WeekStrip from "../components/WeekStrip";
import GithubCard from "../components/GithubCard";
import { ServerUrl } from "../config";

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

const modeLabel = (mode, domain) =>
  mode === "DSA" ? "DSA Mock Test" : mode === "Domain" ? domain || "Domain Interview" : `${mode} Interview`;

const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const scoreColor = (score) =>
  score >= 7 ? "text-emerald-600" : score >= 5 ? "text-amber-500" : "text-red-500";

const timeUntil = (value, now) => {
  const diff = new Date(value).getTime() - now;
  if (diff <= 0) return "Starting now";
  const minutes = Math.floor(diff / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${mins}m`;
  return `in ${Math.max(mins, 1)}m`;
};

// value for <input type="datetime-local"> in the user's own timezone
const toLocalInput = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/* ------------------------------ small pieces ------------------------------ */
function StatCard({ icon, label, value, hint }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5">
      <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
        {icon}
        {label}
      </div>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

function ScheduleModal({ onClose, onCreated }) {
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [minWhen] = useState(() => toLocalInput(new Date()));
  const [mode, setMode] = useState("Technical");
  const [domain, setDomain] = useState(DOMAINS[0]);
  const [fullInterview, setFullInterview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await axios.post(
        ServerUrl + "/api/schedule",
        { scheduledAt: new Date(when).toISOString(), mode, domain, fullInterview },
        { withCredentials: true }
      );
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || "Could not schedule. Please try again.");
      setSaving(false);
    }
  };

  const field =
    "w-full py-3 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-gray-700";

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 space-y-4"
      >
        <h3 className="text-xl font-bold text-gray-800">Schedule an interview</h3>

        <div>
          <label className="text-sm text-gray-500 mb-1 block">Date and time</label>
          <input type="datetime-local" min={minWhen} value={when} onChange={(e) => setWhen(e.target.value)} className={field} />
        </div>

        <div>
          <label className="text-sm text-gray-500 mb-1 block">Type</label>
          <select value={mode} onChange={(e) => setMode(e.target.value)} className={field}>
            <option value="Technical">Technical Interview</option>
            <option value="HR">HR Interview</option>
            <option value="DSA">DSA Mock Test</option>
            <option value="Domain">Domain Interview</option>
          </select>
        </div>

        {mode === "Domain" && (
          <select value={domain} onChange={(e) => setDomain(e.target.value)} className={field}>
            {DOMAINS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        )}

        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input type="checkbox" checked={fullInterview} onChange={(e) => setFullInterview(e.target.checked)} />
          Full 1-hour interview
        </label>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 border border-gray-300 py-3 rounded-full text-gray-600 cursor-pointer">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 bg-black text-white py-3 rounded-full disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Schedule"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* --------------------------------- page ----------------------------------- */
function Dashboard() {
  const { userData } = useSelector((state) => state.user);
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/dashboard", { withCredentials: true });
        setData(res.data);
        setError("");
      } catch (err) {
        setError(err.response?.data?.message || "Could not load your dashboard.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [reloadKey]);

  // keep the "in 2h 15m" countdown fresh
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const cancelUpcoming = async () => {
    if (!data?.upcoming) return;
    try {
      await axios.delete(ServerUrl + `/api/schedule/${data.upcoming._id}`, { withCredentials: true });
      reload();
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel.");
    }
  };

  const startUpcoming = () => {
    const u = data.upcoming;
    navigate("/interview", {
      state: { mode: u.mode, domain: u.domain, fullInterview: u.fullInterview, scheduleId: u._id },
    });
  };

  const firstName = userData?.name?.split(" ")[0] || "there";
  const stats = data?.stats;
  const latest = data?.latest;
  const diff = latest && data.previousScore !== null ? Math.round((latest.finalScore - data.previousScore) * 10) / 10 : null;

  const quickActions = [
    { icon: <FaUserTie />, title: "Technical Interview", text: "5 questions on your role", state: { mode: "Technical" } },
    { icon: <FaCode />, title: "DSA Mock Test", text: "Explain, code, and defend", state: { mode: "DSA" } },
    { icon: <FaBrain />, title: "Domain Interview", text: "ML, Agentic AI and more", state: { mode: "Domain" } },
    { icon: <FaClock />, title: "Full 1-Hour Interview", text: "The real interview length", state: { mode: "Technical", fullInterview: true } },
  ];

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 pt-10 pb-16 space-y-8">
        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Welcome back, {firstName}</h1>
            <p className="text-gray-500 mt-1">
              {stats && stats.completed > 0
                ? "Here is how your practice is going."
                : "Take your first mock interview to see your progress here."}
            </p>
          </div>
          {data && (
            <div
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold shrink-0 ${
                data.streak.current > 0 ? "bg-orange-50 text-orange-600" : "bg-gray-100 text-gray-400"
              }`}
            >
              <FaFire /> {data.streak.current} day streak
            </div>
          )}
        </motion.div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        {loading ? (
          <p className="text-gray-400">Loading your dashboard...</p>
        ) : (
          data && (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon={<FaCheckCircle />} label="Interviews done" value={stats.completed} />
                <StatCard
                  icon={<FaChartLine />}
                  label="Average score"
                  value={stats.completed ? `${stats.averageScore}/10` : "-"}
                />
                <StatCard icon={<FaTrophy />} label="Best score" value={stats.completed ? `${stats.bestScore}/10` : "-"} />
                <StatCard
                  icon={<FaFire />}
                  label="Day streak"
                  value={data.streak.current}
                  hint={`longest ${data.streak.longest} · ${stats.thisWeek} interviews this week`}
                />
              </div>

              {/* Company rounds */}
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FaBuilding />
                  </div>
                  {data.activeRun ? (
                    <div>
                      <p className="text-xs font-semibold text-emerald-600">Continue your {data.activeRun.companyName} rounds</p>
                      <p className="font-semibold text-gray-800 text-lg">{data.activeRun.currentTitle || "All rounds done"}</p>
                      <p className="text-sm text-gray-500">
                        {data.activeRun.passed} of {data.activeRun.total} rounds passed
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-gray-800 text-lg">Company Rounds</p>
                      <p className="text-sm text-gray-500">
                        Practise a full hiring process for Amazon, Google, Microsoft or service companies. Pass each round to unlock the next.
                      </p>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate(data.activeRun ? `/company-rounds/${data.activeRun.id}` : "/company-rounds")}
                  className="bg-black text-white px-6 py-2.5 rounded-full hover:opacity-90 shrink-0 cursor-pointer"
                >
                  {data.activeRun ? "Continue" : "Choose a company"}
                </button>
              </div>

              {/* DSA practice plan */}
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FaLayerGroup />
                  </div>
                  {data.dsaPlan ? (
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-emerald-600">
                        DSA plan · Day {data.dsaPlan.day} of {data.dsaPlan.days}
                      </p>
                      <p className="font-semibold text-gray-800 text-lg">
                        {data.dsaPlan.completed
                          ? "Plan complete"
                          : data.dsaPlan.target > 0
                          ? `${data.dsaPlan.target} problem${data.dsaPlan.target > 1 ? "s" : ""} to solve today`
                          : "You are on track today"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {data.dsaPlan.done} of {data.dsaPlan.total} solved
                        {data.dsaPlan.behind > 0 ? ` · ${data.dsaPlan.behind} behind` : ""}
                        {data.dsaPlan.revisionsDue > 0 ? ` · ${data.dsaPlan.revisionsDue} to revise` : ""}
                      </p>
                      <div className="h-2 bg-gray-200 rounded-full mt-3 overflow-hidden max-w-xs">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(data.dsaPlan.done / data.dsaPlan.total) * 100}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-gray-800 text-lg">DSA Practice Plan</p>
                      <p className="text-sm text-gray-500">
                        Pick a sheet and a 30, 100, 365 or custom day plan, or focus on patterns. We pace it and remind you when to solve and revise.
                      </p>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => navigate("/dsa")}
                  className="bg-black text-white px-6 py-2.5 rounded-full hover:opacity-90 shrink-0 cursor-pointer"
                >
                  {data.dsaPlan ? "Open plan" : "Create a plan"}
                </button>
              </div>

              {/* Daily challenge + weekly activity */}
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 grid md:grid-cols-[1fr_1.2fr] gap-6 items-center">
                <div>
                  <div className="flex items-center gap-2 text-emerald-600 text-sm font-semibold mb-2">
                    <FaCode /> Daily DSA Challenge
                  </div>
                  <p className="text-xl font-bold text-gray-800">
                    {data.dailyDone ? "You solved today's problem" : "Today's problem is waiting"}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {data.dailyDone
                      ? "Nice work. Come back tomorrow to keep your streak."
                      : "One problem a day. Explain your approach, write the code, get scored."}
                  </p>
                  <button
                    onClick={() => navigate("/daily")}
                    className="mt-4 bg-black text-white px-6 py-2.5 rounded-full hover:opacity-90 cursor-pointer"
                  >
                    {data.dailyDone ? "View result" : "Solve now"}
                  </button>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-3">Your week</p>
                  <WeekStrip week={data.week} />
                </div>
              </div>

              {/* Recent score + next interview */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                  <h3 className="font-semibold text-gray-800 mb-4">Recent score</h3>
                  {latest ? (
                    <>
                      <div className="flex items-end gap-3 mb-5">
                        <span className={`text-5xl font-bold ${scoreColor(latest.finalScore)}`}>{latest.finalScore}</span>
                        <span className="text-gray-400 mb-1">/ 10</span>
                        {diff !== null && diff !== 0 && (
                          <span className={`text-sm mb-1 ml-2 ${diff > 0 ? "text-emerald-600" : "text-red-500"}`}>
                            {diff > 0 ? "▲" : "▼"} {Math.abs(diff)} vs previous
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mb-4">
                        {modeLabel(latest.mode, latest.domain)} · {formatDate(latest.createdAt)}
                      </p>

                      <div className="flex items-end gap-2 h-28">
                        {data.trend.map((t, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full" title={`${t.score}/10`}>
                            <span className="text-[10px] text-gray-400 mb-1">{t.score}</span>
                            <div
                              className="w-full bg-emerald-500/80 rounded-t-md"
                              style={{ height: `${Math.max(t.score, 0.3) * 10}%` }}
                            />
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-400 mt-2">Your last {data.trend.length} interviews, oldest to newest</p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-400">No completed interviews yet.</p>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-800">Next interview</h3>
                    <button
                      onClick={() => setShowSchedule(true)}
                      className="text-sm text-emerald-600 flex items-center gap-1 cursor-pointer"
                    >
                      <FaCalendarPlus /> Schedule
                    </button>
                  </div>

                  {data.upcoming ? (
                    <div className="flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <p className="text-2xl font-bold text-gray-800">
                          {modeLabel(data.upcoming.mode, data.upcoming.domain)}
                        </p>
                        <p className="text-gray-500 mt-1">{formatDate(data.upcoming.scheduledAt)}</p>
                        <span className="inline-block mt-3 bg-emerald-50 text-emerald-700 text-sm px-3 py-1 rounded-full">
                          {timeUntil(data.upcoming.scheduledAt, now)}
                        </span>
                        {data.upcoming.fullInterview && (
                          <span className="inline-block mt-3 ml-2 bg-gray-100 text-gray-600 text-sm px-3 py-1 rounded-full">
                            1 hour
                          </span>
                        )}
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={startUpcoming}
                          className="flex-1 bg-black text-white py-3 rounded-full hover:opacity-90 cursor-pointer"
                        >
                          Start now
                        </button>
                        <button
                          onClick={cancelUpcoming}
                          className="px-6 border border-gray-300 text-gray-600 rounded-full hover:bg-gray-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-6">
                      <p className="text-gray-400 text-sm">Nothing scheduled. Pick a time and practise on a routine.</p>
                      <button
                        onClick={() => setShowSchedule(true)}
                        className="bg-black text-white px-8 py-3 rounded-full hover:opacity-90 cursor-pointer"
                      >
                        Schedule an interview
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Insights: strengths and what to work on */}
              {data.insights && (
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-800">Your insights</h3>
                    <span className="text-xs text-gray-400">Based on your last {data.insights.basedOn} interview{data.insights.basedOn > 1 ? "s" : ""}</span>
                  </div>
                  <div className="grid md:grid-cols-2 gap-8">
                    <div>
                      {data.insights.skills ? (
                        <>
                          <div className="space-y-3">
                            {[
                              ["Confidence", data.insights.skills.confidence],
                              ["Communication", data.insights.skills.communication],
                              ["Correctness", data.insights.skills.correctness],
                            ].map(([label, value]) => (
                              <div key={label}>
                                <div className="flex justify-between text-sm text-gray-600 mb-1">
                                  <span>{label}</span>
                                  <span className="font-semibold">{value}/10</span>
                                </div>
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${value * 10}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                          {data.insights.skills.weakest && (
                            <p className="mt-4 text-sm bg-amber-50 border border-amber-100 text-amber-900 rounded-2xl p-3">
                              <span className="font-semibold">Work on {data.insights.skills.weakest.label.toLowerCase()}.</span> {data.insights.skills.weakest.tip}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-gray-400">Answer a few more questions to see your confidence, communication and correctness.</p>
                      )}
                    </div>
                    <div className="space-y-5">
                      {data.insights.modes.length > 0 && (
                        <div>
                          <p className="text-sm font-semibold text-gray-700 mb-2">Average by interview type</p>
                          <div className="space-y-1.5">
                            {data.insights.modes.map((m) => (
                              <div key={m.mode} className="flex justify-between text-sm text-gray-600">
                                <span>{modeLabel(m.mode)} <span className="text-gray-400">· {m.count}</span></span>
                                <span className="font-semibold">{m.average}/10</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {data.insights.weakPatterns.length > 0 && (
                        <div>
                          <p className="text-sm font-semibold text-gray-700 mb-2">DSA patterns to practise</p>
                          <div className="flex flex-wrap gap-2">
                            {data.insights.weakPatterns.map((p) => (
                              <button
                                key={p.pattern}
                                onClick={() => navigate("/dsa")}
                                className="text-xs bg-amber-50 text-amber-800 px-3 py-1.5 rounded-full cursor-pointer"
                                title={`${p.attempts} attempts, average ${p.average}/10`}
                              >
                                {p.pattern} · {p.average}/10
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* GitHub + portfolio */}
              <div className="grid lg:grid-cols-2 gap-6">
                <GithubCard />
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between gap-5">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                      <FaLaptopCode />
                    </div>
                    <h3 className="font-semibold text-gray-800 text-lg">Portfolio Builder</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Turn your resume and GitHub projects into a portfolio website. Pick a template, edit it, and download it.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("/portfolio")}
                    className="bg-black text-white px-6 py-2.5 rounded-full hover:opacity-90 self-start cursor-pointer"
                  >
                    Build my portfolio
                  </button>
                </div>
              </div>

              {/* Start practising */}
              <div>
                <h3 className="font-semibold text-gray-800 mb-4">Start practising</h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {quickActions.map((a) => (
                    <motion.button
                      key={a.title}
                      whileHover={{ y: -4 }}
                      onClick={() => navigate("/interview", { state: a.state })}
                      className="text-left bg-white rounded-3xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                        {a.icon}
                      </div>
                      <p className="font-semibold text-gray-800">{a.title}</p>
                      <p className="text-sm text-gray-500 mt-1">{a.text}</p>
                    </motion.button>
                  ))}
                </div>
                <div className="mt-4 grid sm:grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ y: -2 }}
                    onClick={() => navigate("/resume-builder")}
                    className="text-left bg-white rounded-3xl border border-gray-200 shadow-sm p-5 flex items-center gap-4 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <FaIdBadge />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">Resume Builder</p>
                      <p className="text-sm text-gray-500">Build a resume for the role you want</p>
                    </div>
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -2 }}
                    onClick={() => navigate("/resume-tailor")}
                    className="text-left bg-white rounded-3xl border border-gray-200 shadow-sm p-5 flex items-center gap-4 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <FaFileAlt />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">Resume Tailor</p>
                      <p className="text-sm text-gray-500">Match your resume to a job description</p>
                    </div>
                  </motion.button>
                </div>
              </div>

              {/* Recent interviews */}
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-800">Recent interviews</h3>
                  <button onClick={() => navigate("/history")} className="text-sm text-emerald-600 cursor-pointer">
                    View all
                  </button>
                </div>
                {data.recent.length === 0 ? (
                  <p className="text-sm text-gray-400">Your finished interviews will show up here.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {data.recent.map((i) => (
                      <div
                        key={i.id}
                        onClick={() => navigate(`/history/${i.id}`)}
                        className="py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 -mx-2 px-2 rounded-xl"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-gray-800 truncate">{modeLabel(i.mode, i.domain)}</p>
                          <p className="text-xs text-gray-400">
                            {i.role} · {formatDate(i.createdAt)}
                          </p>
                        </div>
                        <span className={`font-semibold ${scoreColor(i.finalScore)}`}>{i.finalScore}/10</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )
        )}
      </div>

      {showSchedule && (
        <ScheduleModal
          onClose={() => setShowSchedule(false)}
          onCreated={() => {
            setShowSchedule(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

export default Dashboard;
