import { useEffect, useState } from "react";
import axios from "axios";
import { FaGithub, FaStar } from "react-icons/fa";
import { ServerUrl } from "../config";

// Connect a public GitHub username. No login needed: only public repositories are read.
function GithubCard({ onChange, showRepos = 3 }) {
  const [data, setData] = useState(null); // { username, profile, repos } once connected
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/github", { withCredentials: true });
        const connected = res.data.username ? res.data : null;
        setData(connected);
        onChange?.(connected);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load GitHub.");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    if (!input.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await axios.put(ServerUrl + "/api/github", { username: input.trim() }, { withCredentials: true });
      setData(res.data);
      onChange?.(res.data);
      setInput("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not connect to GitHub.");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await axios.delete(ServerUrl + "/api/github", { withCredentials: true });
      setData(null);
      onChange?.(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not disconnect.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-800 flex items-center gap-2">
          <FaGithub /> GitHub
        </h3>
        {data && (
          <button onClick={disconnect} disabled={busy} className="text-xs text-gray-400 hover:text-red-500 cursor-pointer">
            Disconnect
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : data ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img src={data.profile.avatar} alt="" className="w-12 h-12 rounded-full border border-gray-200" />
            <div className="min-w-0">
              <a href={data.profile.url} target="_blank" rel="noreferrer" className="font-medium text-gray-800 hover:underline">
                {data.profile.name}
              </a>
              <p className="text-xs text-gray-400">
                @{data.username} · {data.profile.publicRepos} repos · {data.profile.followers} followers
              </p>
            </div>
          </div>

          {data.repos.length > 0 ? (
            <ul className="space-y-2">
              {data.repos.slice(0, showRepos).map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-3 text-sm">
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-gray-700 hover:underline truncate">
                    {r.name}
                  </a>
                  <span className="flex items-center gap-3 text-xs text-gray-400 shrink-0">
                    {r.language && <span>{r.language}</span>}
                    <span className="flex items-center gap-1">
                      <FaStar /> {r.stars}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">No public projects found.</p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-500">
            Connect your GitHub to use your projects in interviews and your portfolio. Only public repositories are read.
          </p>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && connect()}
              placeholder="GitHub username"
              className="flex-1 min-w-0 py-2.5 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
            />
            <button
              onClick={connect}
              disabled={busy || !input.trim()}
              className="bg-black text-white px-5 rounded-xl text-sm disabled:opacity-50 cursor-pointer"
            >
              {busy ? "..." : "Connect"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-red-500 text-xs mt-3">{error}</p>}
    </div>
  );
}

export default GithubCard;
