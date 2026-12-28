import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import Navbar from "../components/Navbar";
import GithubCard from "../components/GithubCard";
import { ServerUrl } from "../config";
import { setUserData } from "../redux/userSlice";
import femaleVideo from "../assets/Videos/female-ai.mp4";
import maleVideo from "../assets/Videos/male-ai.mp4";

const field =
  "w-full py-2.5 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white";

function Settings() {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [info, setInfo] = useState(null); // { name, email }
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/settings", { withCredentials: true });
        setInfo({ name: res.data.name, email: res.data.email });
        setSettings(res.data.settings);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load your settings.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const save = async (patch) => {
    setSaving(true);
    setError("");
    try {
      const res = await axios.put(ServerUrl + "/api/settings", patch, { withCredentials: true });
      setSettings(res.data.settings);
      // keep the rest of the app (interview screen, reminders) in step with the new settings
      if (userData) dispatch(setUserData({ ...userData, settings: res.data.settings }));
      setSaved("Saved");
      setTimeout(() => setSaved(""), 1500);
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Could not save.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleAlerts = async () => {
    setAlertMsg("");
    if (settings.browserAlerts) {
      await save({ browserAlerts: false });
      return;
    }
    if (typeof Notification === "undefined") {
      setAlertMsg("This browser does not support notifications.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setAlertMsg("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");
      return;
    }
    await save({ browserAlerts: true });
  };

  const exportData = async () => {
    try {
      const res = await axios.get(ServerUrl + "/api/settings/export", { withCredentials: true, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "interviewiq-my-data.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || "Could not export your data.");
    }
  };

  const deleteAccount = async () => {
    if (confirmText !== "DELETE" || deleting) return;
    setDeleting(true);
    try {
      await axios.delete(ServerUrl + "/api/settings/account", { withCredentials: true, data: { confirm: "DELETE" } });
      dispatch(setUserData(null));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete your account.");
      setDeleting(false);
    }
  };

  const card = "bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-4";

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Settings</h1>
            {info && <p className="text-gray-500 mt-1">{info.name} · {info.email}</p>}
          </div>
          <span className="text-sm text-emerald-600">{saved}</span>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {loading && <p className="text-gray-400">Loading...</p>}

        {settings && (
          <>
            <div className={card}>
              <h3 className="font-semibold text-gray-800">AI interviewer</h3>
              <p className="text-sm text-gray-500">Choose who interviews you. The voice changes too.</p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: "female", label: "Female interviewer", src: femaleVideo },
                  { id: "male", label: "Male interviewer", src: maleVideo },
                ].map((o) => (
                  <button
                    key={o.id}
                    onClick={() => save({ interviewer: o.id })}
                    disabled={saving}
                    className={`rounded-2xl border-2 overflow-hidden text-left cursor-pointer ${
                      settings.interviewer === o.id ? "border-emerald-500" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <video src={o.src} muted playsInline preload="metadata" className="w-full h-36 object-cover bg-gray-100" />
                    <p className={`px-4 py-3 text-sm font-medium ${settings.interviewer === o.id ? "text-emerald-700" : "text-gray-700"}`}>
                      {o.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className={card}>
              <h3 className="font-semibold text-gray-800">Interview defaults</h3>
              <p className="text-sm text-gray-500">These are filled in for you when you start an interview.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  className={field}
                  placeholder="Default role (e.g. Full Stack Developer)"
                  value={settings.defaultRole}
                  onChange={(e) => setSettings({ ...settings, defaultRole: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Default experience (e.g. Fresher)"
                  value={settings.defaultExperience}
                  onChange={(e) => setSettings({ ...settings, defaultExperience: e.target.value })}
                />
              </div>
              <button
                onClick={() => save({ defaultRole: settings.defaultRole, defaultExperience: settings.defaultExperience })}
                disabled={saving}
                className="bg-black text-white px-6 py-2.5 rounded-full text-sm cursor-pointer disabled:opacity-60"
              >
                Save defaults
              </button>
            </div>

            <div className={card}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-gray-800">Browser alerts</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Show a notification for scheduled interviews, your streak, DSA plan targets and revisions. Alerts appear only while this site is open in a browser tab.
                  </p>
                </div>
                <button
                  onClick={toggleAlerts}
                  role="switch"
                  aria-checked={settings.browserAlerts}
                  aria-label="Browser alerts"
                  className={`w-12 h-7 rounded-full p-1 shrink-0 transition cursor-pointer ${settings.browserAlerts ? "bg-emerald-500" : "bg-gray-300"}`}
                >
                  <span className={`block w-5 h-5 bg-white rounded-full transition-transform ${settings.browserAlerts ? "translate-x-5" : ""}`} />
                </button>
              </div>
              {alertMsg && <p className="text-amber-600 text-sm">{alertMsg}</p>}
            </div>

            <GithubCard />

            <div className={card}>
              <h3 className="font-semibold text-gray-800">Your data</h3>
              <p className="text-sm text-gray-500">Download everything the app has stored about you, including interviews, answers, plans, notes and resumes.</p>
              <button onClick={exportData} className="border border-gray-300 text-gray-700 px-6 py-2.5 rounded-full text-sm hover:bg-gray-50 cursor-pointer">
                Export my data
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-red-200 shadow-sm p-6 space-y-3">
              <h3 className="font-semibold text-red-600">Delete my account</h3>
              <p className="text-sm text-gray-500">
                This permanently deletes your account and all your interviews, plans, notes, resumes and progress. It cannot be undone.
              </p>
              <div className="flex flex-wrap gap-3">
                <input className={`${field} max-w-xs`} placeholder='Type DELETE to confirm' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
                <button
                  onClick={deleteAccount}
                  disabled={confirmText !== "DELETE" || deleting}
                  className="bg-red-600 text-white px-6 py-2.5 rounded-full text-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {deleting ? "Deleting..." : "Delete everything"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Settings;
