import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import { FaFire, FaRedo, FaCheckCircle } from "react-icons/fa";
import Navbar from "../components/Navbar";
import ProblemRow from "../components/ProblemRow";
import { ServerUrl } from "../config";

const DURATIONS = [30, 100, 180, 365];

/* ------------------------------- plan setup ------------------------------- */
function PlanSetup({ sheets, onCreated }) {
  const [sheetId, setSheetId] = useState("core");
  const [duration, setDuration] = useState(100);
  const [custom, setCustom] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [patternMode, setPatternMode] = useState("all");
  const [picked, setPicked] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sheet = sheets.find((s) => s.id === sheetId);
  const days = useCustom ? Number(custom) : duration;
  const validDays = Number.isInteger(days) && days >= 7 && days <= 730;

  const problemCount = useMemo(() => {
    if (!sheet) return 0;
    if (patternMode === "all") return sheet.count;
    return sheet.patterns.filter((p) => picked.includes(p.name)).reduce((n, p) => n + p.count, 0);
  }, [sheet, patternMode, picked]);

  const pace = validDays && problemCount ? problemCount / days : 0;
  const paceText = !pace
    ? ""
    : pace >= 1
    ? `About ${Math.round(pace * 7 * 10) / 10} problems a week (${Math.round(pace * 10) / 10} a day).`
    : `About 1 problem every ${Math.round((1 / pace) * 10) / 10} days, with revision in between.`;

  const toggle = (name) => setPicked((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

  const create = async () => {
    setSaving(true);
    setError("");
    try {
      await axios.post(
        ServerUrl + "/api/dsa/plan",
        { sheet: sheetId, days, patterns: patternMode === "all" ? [] : picked },
        { withCredentials: true }
      );
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create the plan.");
      setSaving(false);
    }
  };

  const chip = (active) =>
    `px-4 py-2 rounded-full border text-sm cursor-pointer ${active ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`;

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-7">
      <div>
        <h2 className="text-xl font-bold text-gray-800">Create your DSA plan</h2>
        <p className="text-sm text-gray-500 mt-1">Choose a sheet, how long you want to take, and what to focus on. We pace the problems across your days.</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-3">1. Pick a sheet</p>
        <div className="grid md:grid-cols-3 gap-3">
          {sheets.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSheetId(s.id);
                setPicked([]);
              }}
              className={`text-left rounded-2xl border p-4 cursor-pointer ${sheetId === s.id ? "border-emerald-500 bg-emerald-50" : "border-gray-200 hover:bg-gray-50"}`}
            >
              <p className="font-semibold text-gray-800">
                {s.name} <span className="text-gray-400 font-normal">· {s.count} problems</span>
              </p>
              <p className="text-xs text-gray-500 mt-1">{s.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-3">2. How many days?</p>
        <div className="flex flex-wrap items-center gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              onClick={() => {
                setDuration(d);
                setUseCustom(false);
              }}
              className={chip(!useCustom && duration === d)}
            >
              {d} days
            </button>
          ))}
          <button onClick={() => setUseCustom(true)} className={chip(useCustom)}>
            Custom
          </button>
          {useCustom && (
            <input
              type="number"
              min={7}
              max={730}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="7 to 730"
              className="w-28 py-2 px-3 border border-gray-200 rounded-full text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            />
          )}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-3">3. What to focus on?</p>
        <div className="flex gap-2 mb-3">
          <button onClick={() => setPatternMode("all")} className={chip(patternMode === "all")}>
            All patterns
          </button>
          <button onClick={() => setPatternMode("pick")} className={chip(patternMode === "pick")}>
            Pick patterns
          </button>
        </div>
        {patternMode === "pick" && sheet && (
          <div className="flex flex-wrap gap-2">
            {sheet.patterns.map((p) => (
              <button key={p.name} onClick={() => toggle(p.name)} className={chip(picked.includes(p.name))}>
                {p.name} <span className="text-gray-400">{p.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-gray-50 rounded-2xl p-4 text-sm text-gray-600">
        <p>
          <span className="font-semibold text-gray-800">{problemCount} problems</span> over{" "}
          <span className="font-semibold text-gray-800">{validDays ? days : "?"} days</span>.
        </p>
        {paceText && <p className="mt-1">{paceText}</p>}
        <p className="mt-1 text-xs text-gray-400">
          Problems count as solved only after you explain your approach and it is checked. Solved problems come back for revision after 3, 7 and 21 days.
        </p>
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button
        onClick={create}
        disabled={saving || !validDays || problemCount < 5}
        className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {saving ? "Creating..." : "Start my plan"}
      </button>
    </div>
  );
}

/* -------------------------------- plan view -------------------------------- */
function PlanView({ data, onChangePlan }) {
  const { plan, state, today, optional, revisions, patternProgress, problems } = data;
  const [pattern, setPattern] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const shown = problems.filter(
    (p) =>
      (pattern === "all" || p.pattern === pattern) &&
      (status === "all" ||
        (status === "todo" && p.status !== "solved") ||
        (status === "solved" && p.status === "solved") ||
        (status === "revise" && p.revisionDue)) &&
      p.title.toLowerCase().includes(query.toLowerCase())
  );

  const pct = state.total ? Math.round((state.done / state.total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-gray-400">Your plan</p>
            <h2 className="text-xl font-bold text-gray-800">{plan.name}</h2>
            <p className="text-sm text-gray-500 mt-1">
              Day {state.day} of {state.days} · {state.done} of {state.total} solved
            </p>
          </div>
          <button onClick={onChangePlan} className="text-sm text-gray-400 hover:text-red-500 cursor-pointer">
            Change plan
          </button>
        </div>
        <div className="h-2.5 bg-gray-200 rounded-full mt-4 overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex flex-wrap gap-2 mt-4 text-sm">
          <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-600">Solved today: {state.solvedToday}</span>
          {state.completed ? (
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">Plan complete</span>
          ) : state.behind > 0 ? (
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700">{state.behind} behind plan</span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">On track</span>
          )}
          {state.revisionsDue > 0 && <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700">{state.revisionsDue} to revise</span>}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-semibold text-gray-800">Today</h3>
          {state.completed ? (
            <p className="text-sm text-gray-500 mt-3 flex items-center gap-2">
              <FaCheckCircle className="text-emerald-500" /> You solved everything in this plan. Keep revising, or start a new plan.
            </p>
          ) : today.length > 0 ? (
            <>
              <p className="text-xs text-gray-400 mt-1">
                {state.target} to solve today{state.behind > 0 ? ` (includes ${state.behind} from earlier)` : ""}
                {state.target > today.length ? `. Showing the first ${today.length}.` : "."}
              </p>
              <div className="divide-y divide-gray-100 mt-2">
                {today.map((p) => (
                  <ProblemRow key={p.id} problem={p} />
                ))}
              </div>
            </>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-emerald-600 flex items-center gap-2">
                <FaCheckCircle /> You are on track for today.
              </p>
              {optional.length > 0 && (
                <>
                  <p className="text-xs text-gray-400 mt-3">Want to get ahead? Optional next problem:</p>
                  <div className="mt-1">
                    {optional.map((p) => (
                      <ProblemRow key={p.id} problem={p} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <FaRedo size={13} className="text-blue-500" /> Revision queue
          </h3>
          {revisions.length === 0 ? (
            <p className="text-sm text-gray-400 mt-3">Nothing to revise today. Solved problems return after 3, 7 and 21 days.</p>
          ) : (
            <>
              <p className="text-xs text-gray-400 mt-1">Explain these again from memory to lock in the pattern.</p>
              <div className="divide-y divide-gray-100 mt-2">
                {revisions.map((p) => (
                  <ProblemRow key={p.id} problem={p} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Progress by pattern</h3>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
          {patternProgress.map((p) => (
            <button key={p.pattern} onClick={() => setPattern(p.pattern)} className="text-left cursor-pointer">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>{p.pattern}</span>
                <span className="text-gray-400">
                  {p.solved}/{p.total}
                </span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(p.solved / p.total) * 100}%` }} />
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <h3 className="font-semibold text-gray-800">All problems in your plan</h3>
          <div className="flex flex-wrap gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="py-1.5 px-3 border border-gray-200 rounded-full text-sm outline-none focus:ring-2 focus:ring-emerald-500 w-32"
            />
            <select value={pattern} onChange={(e) => setPattern(e.target.value)} className="py-1.5 px-3 border border-gray-200 rounded-full text-sm bg-white">
              <option value="all">All patterns</option>
              {patternProgress.map((p) => (
                <option key={p.pattern}>{p.pattern}</option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="py-1.5 px-3 border border-gray-200 rounded-full text-sm bg-white">
              <option value="all">Any status</option>
              <option value="todo">Not solved</option>
              <option value="solved">Solved</option>
              <option value="revise">Revise now</option>
            </select>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {shown.map((p) => (
            <ProblemRow key={p.id} problem={p} extra={<span>Day {p.plannedDay}</span>} />
          ))}
          {shown.length === 0 && <p className="text-sm text-gray-400 py-4">No problems match.</p>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- browse sheets ------------------------------- */
function BrowseSheets({ sheets }) {
  const [sheetId, setSheetId] = useState("master");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pattern, setPattern] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + `/api/dsa/problems?sheet=${sheetId}`, { withCredentials: true });
        setList(res.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sheetId]);

  const sheet = sheets.find((s) => s.id === sheetId);
  const shown = list.filter(
    (p) =>
      (pattern === "all" || p.pattern === pattern) &&
      (difficulty === "all" || p.difficulty === difficulty) &&
      (status === "all" || (status === "todo" ? p.status !== "solved" : p.status === status)) &&
      p.title.toLowerCase().includes(query.toLowerCase())
  );
  const solved = list.filter((p) => p.status === "solved").length;

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {sheets.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setLoading(true);
              setSheetId(s.id);
              setPattern("all");
            }}
            className={`px-4 py-2 rounded-full border text-sm cursor-pointer ${sheetId === s.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600"}`}
          >
            {s.name} · {s.count}
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-500">
        {solved} of {list.length} solved
      </p>
      <div className="flex flex-wrap gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="py-1.5 px-3 border border-gray-200 rounded-full text-sm outline-none focus:ring-2 focus:ring-emerald-500 w-36" />
        <select value={pattern} onChange={(e) => setPattern(e.target.value)} className="py-1.5 px-3 border border-gray-200 rounded-full text-sm bg-white">
          <option value="all">All patterns</option>
          {sheet?.patterns.map((p) => (
            <option key={p.name}>{p.name}</option>
          ))}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="py-1.5 px-3 border border-gray-200 rounded-full text-sm bg-white">
          <option value="all">Any difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="py-1.5 px-3 border border-gray-200 rounded-full text-sm bg-white">
          <option value="all">Any status</option>
          <option value="todo">Not solved</option>
          <option value="solved">Solved</option>
          <option value="attempted">Attempted</option>
        </select>
      </div>
      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {shown.map((p) => (
            <ProblemRow key={p.id} problem={p} />
          ))}
          {shown.length === 0 && <p className="text-sm text-gray-400 py-4">No problems match.</p>}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- page ----------------------------------- */
function DsaPractice() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("plan");
  const [sheets, setSheets] = useState([]);
  const [data, setData] = useState(null); // plan data, or { plan: null }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, p] = await Promise.all([
          axios.get(ServerUrl + "/api/dsa/sheets", { withCredentials: true }),
          axios.get(ServerUrl + "/api/dsa/plan", { withCredentials: true }),
        ]);
        setSheets(s.data.sheets);
        setData(p.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load DSA practice.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [reloadKey]);

  const changePlan = async () => {
    if (!window.confirm("Replace this plan? Your solved problems and notes are kept.")) return;
    try {
      await axios.delete(ServerUrl + "/api/dsa/plan", { withCredentials: true });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not change the plan.");
    }
  };

  const tabBtn = (id, label) => (
    <button
      onClick={() => setTab(id)}
      className={`px-5 py-2 rounded-full text-sm cursor-pointer ${tab === id ? "bg-black text-white" : "bg-white text-gray-600 border border-gray-200"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">DSA Practice</h1>
            <p className="text-gray-500 mt-1">A paced plan, verified progress, and revision that brings problems back before you forget them.</p>
          </div>
          <button onClick={() => navigate("/daily")} className="text-sm text-gray-500 hover:text-black flex items-center gap-2 cursor-pointer">
            <FaFire className="text-orange-500" /> Daily challenge
          </button>
        </div>

        <div className="flex gap-2">
          {tabBtn("plan", "My plan")}
          {tabBtn("browse", "Browse sheets")}
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {loading && <p className="text-gray-400">Loading...</p>}

        {!loading && tab === "plan" && data && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {data.plan ? (
              <PlanView data={data} onChangePlan={changePlan} />
            ) : (
              <PlanSetup sheets={sheets} onCreated={() => setReloadKey((k) => k + 1)} />
            )}
          </motion.div>
        )}
        {!loading && tab === "browse" && <BrowseSheets sheets={sheets} />}
      </div>
    </div>
  );
}

export default DsaPractice;
