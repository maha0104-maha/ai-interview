import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "motion/react";
import { FaBuilding } from "react-icons/fa";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";

function CompanyRounds() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [c, r] = await Promise.all([
          axios.get(ServerUrl + "/api/rounds/companies", { withCredentials: true }),
          axios.get(ServerUrl + "/api/rounds/runs", { withCredentials: true }),
        ]);
        setCompanies(c.data);
        setRuns(r.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load company rounds.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const startRun = async (company) => {
    if (busy) return;
    setBusy(company.key);
    setError("");
    try {
      const res = await axios.post(ServerUrl + "/api/rounds/runs", { company: company.key }, { withCredentials: true });
      navigate(`/company-rounds/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not start. Please try again.");
      setBusy("");
    }
  };

  const activeFor = (key) => runs.find((r) => r.company === key && r.status === "active");

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-10 pb-16 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Company Rounds</h1>
          <p className="text-gray-500 mt-1">
            Practise a full hiring process, one round at a time. Score 6 out of 10 or more to unlock the next round.
          </p>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {loading && <p className="text-gray-400">Loading...</p>}

        <div className="grid md:grid-cols-2 gap-6">
          {companies.map((c) => {
            const active = activeFor(c.key);
            return (
              <motion.div
                key={c.key}
                whileHover={{ y: -3 }}
                className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FaBuilding />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800">{c.name}</h3>
                    <p className="text-sm text-gray-500">{c.tagline}</p>
                  </div>
                </div>

                <ol className="space-y-1.5">
                  {c.rounds.map((r, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      {r.title.replace(/^Round \d+: /, "")}
                    </li>
                  ))}
                </ol>

                <button
                  onClick={() => startRun(c)}
                  disabled={busy === c.key}
                  className="mt-auto bg-black text-white py-3 rounded-full hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {busy === c.key
                    ? "Starting..."
                    : active
                    ? `Continue (${active.passed} of ${active.total} passed)`
                    : "Start these rounds"}
                </button>
              </motion.div>
            );
          })}
        </div>

        <p className="text-xs text-gray-400">
          These rounds follow the typical shape of each hiring process and are for practice. Questions are written by AI and are not real
          company questions.
        </p>
      </div>
    </div>
  );
}

export default CompanyRounds;
