import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { FaBell, FaFire, FaCode, FaCalendarAlt, FaBuilding, FaLayerGroup } from "react-icons/fa";
import { ServerUrl } from "../config";

const ICONS = {
  schedule: <FaCalendarAlt />,
  streak: <FaFire />,
  daily: <FaCode />,
  rounds: <FaBuilding />,
  dsa: <FaLayerGroup />,
};

// Reminders worked out from your activity: upcoming interview, streak at risk,
// daily challenge not done, unfinished company rounds. They disappear once you act on them.
function NotificationBell() {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.user);
  const alertsOn = Boolean(userData?.settings?.browserAlerts);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await axios.get(ServerUrl + "/api/notifications", { withCredentials: true });
      setItems(res.data);

      // optional pop-up alerts (turned on in Settings). Each reminder is shown once per day.
      if (alertsOn && typeof Notification !== "undefined" && Notification.permission === "granted") {
        const day = new Date().toISOString().slice(0, 10);
        res.data.forEach((n) => {
          try {
            const key = `alert-${n.id}-${day}`;
            if (localStorage.getItem(key)) return;
            localStorage.setItem(key, "1");
            new Notification(n.title, { body: n.text });
          } catch {
            // notifications or storage are not available: skip quietly
          }
        });
      }
    } catch {
      // a failed reminder check should never get in the way
    }
  }, [alertsOn]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  // close when clicking outside
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const toggle = () => {
    if (!open) load();
    setOpen(!open);
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        onClick={toggle}
        className="relative w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
        aria-label="Notifications"
      >
        <FaBell size={15} />
        {items.length > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
            {items.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-80 max-w-[85vw] bg-white shadow-xl border border-gray-200 rounded-2xl z-50 overflow-hidden">
          <p className="px-4 py-3 text-sm font-semibold text-gray-700 border-b border-gray-100">Reminders</p>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-400 text-center">You are all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto divide-y divide-gray-100">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate(n.link);
                    }}
                    className="w-full text-left px-4 py-3 flex gap-3 hover:bg-gray-50 cursor-pointer"
                  >
                    <span className="mt-0.5 text-emerald-600 shrink-0">{ICONS[n.type]}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-800">{n.title}</span>
                      <span className="block text-xs text-gray-500">
                        {n.text}
                        {n.at && ` · ${new Date(n.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
