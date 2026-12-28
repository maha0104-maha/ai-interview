import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";

const modeLabel = (mode, domain) =>
  mode === "DSA" ? "DSA Mock Test" : mode === "Domain" ? domain || "Domain Interview" : `${mode} Interview`;

const scoreColor = (score) =>
  score >= 7 ? "text-emerald-600" : score >= 5 ? "text-amber-500" : "text-red-500";

function History() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/dashboard/history", { withCredentials: true });
        setItems(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load your history.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 pt-10 pb-16">
        <h1 className="text-3xl font-bold text-gray-800">Interview History</h1>
        <p className="text-gray-500 mt-1 mb-6">Your last 100 interviews. Click one to reopen its report.</p>

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
        {loading && <p className="text-gray-400">Loading...</p>}

        {!loading && items.length === 0 && !error && (
          <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center">
            <p className="text-gray-500 mb-4">No interviews yet.</p>
            <button
              onClick={() => navigate("/interview")}
              className="bg-black text-white px-8 py-3 rounded-full hover:opacity-90 cursor-pointer"
            >
              Start your first interview
            </button>
          </div>
        )}

        {items.length > 0 && (
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {items.map((i) => (
              <div
                key={i.id}
                onClick={() => i.status === "completed" && navigate(`/history/${i.id}`)}
                className={`p-5 flex items-center justify-between gap-4 ${i.status === "completed" ? "cursor-pointer hover:bg-gray-50" : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 truncate">{modeLabel(i.mode, i.domain)}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {i.role} · {i.questionCount} questions
                    {i.durationMinutes ? " · 1 hour" : ""} ·{" "}
                    {new Date(i.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                {i.status === "completed" ? (
                  <span className={`font-semibold ${scoreColor(i.finalScore)}`}>{i.finalScore}/10</span>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-500 px-3 py-1 rounded-full">Not finished</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default History;
