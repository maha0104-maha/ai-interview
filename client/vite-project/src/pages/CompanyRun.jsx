import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { FaLock, FaCheckCircle, FaRedo } from "react-icons/fa";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";

const statusStyle = {
  locked: "bg-gray-100 text-gray-400",
  available: "bg-emerald-50 text-emerald-700",
  passed: "bg-emerald-100 text-emerald-700",
  failed: "bg-red-50 text-red-600",
};

function CompanyRun() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [run, setRun] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + `/api/rounds/runs/${id}`, { withCredentials: true });
        setRun(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this run.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const startRound = (round) => {
    if (round.type === "aptitude") {
      navigate(`/company-rounds/${id}/aptitude/${round.key}`);
      return;
    }
    navigate("/interview", {
      state: {
        runId: id,
        roundKey: round.key,
        mode: round.mode,
        roundTitle: round.title,
        company: run.companyName,
        role: "Software Development Engineer",
        experience: "Fresher",
      },
    });
  };

  const passed = run ? run.rounds.filter((r) => r.status === "passed").length : 0;

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <button onClick={() => navigate("/company-rounds")} className="text-sm text-gray-500 hover:text-black cursor-pointer">
          &larr; All companies
        </button>

        {loading && <p className="text-gray-400">Loading...</p>}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        {run && (
          <>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">{run.companyName} Rounds</h1>
              <p className="text-gray-500 mt-1">
                {run.status === "completed"
                  ? "You passed every round. Well done!"
                  : `${passed} of ${run.rounds.length} rounds passed · pass mark ${run.passScore}/10`}
              </p>
              <div className="h-2 bg-gray-200 rounded-full mt-4 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${(passed / run.rounds.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="space-y-4">
              {run.rounds.map((round, i) => (
                <div
                  key={round.key}
                  className={`bg-white rounded-3xl border shadow-sm p-5 sm:p-6 flex gap-4 ${
                    round.status === "locked" ? "border-gray-200 opacity-70" : "border-gray-200"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-semibold ${statusStyle[round.status]}`}
                  >
                    {round.status === "locked" ? <FaLock size={14} /> : round.status === "passed" ? <FaCheckCircle /> : i + 1}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-800">{round.title}</h3>
                      {round.status === "passed" && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                          Passed · {round.score}/10
                        </span>
                      )}
                      {round.status === "failed" && (
                        <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full">
                          Not passed · {round.score}/10
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{round.description}</p>

                    {(round.status === "available" || round.status === "failed") && (
                      <button
                        onClick={() => startRound(round)}
                        className="mt-4 bg-black text-white px-6 py-2.5 rounded-full text-sm hover:opacity-90 flex items-center gap-2 cursor-pointer"
                      >
                        {round.status === "failed" && <FaRedo size={12} />}
                        {round.status === "failed" ? "Retry round" : "Start round"}
                      </button>
                    )}
                    {round.status === "locked" && (
                      <p className="text-xs text-gray-400 mt-3">Pass the previous round to unlock.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-400">
              Practice rounds modelled on the typical process. Questions are AI-generated, not real company questions.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default CompanyRun;
