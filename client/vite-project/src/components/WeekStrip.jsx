// Seven small circles, one per day, filled when you practised that day
function WeekStrip({ week = [] }) {
  return (
    <div className="flex items-center justify-between gap-2">
      {week.map((day, i) => {
        const label = new Date(day.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" });
        const isToday = i === week.length - 1;
        return (
          <div key={day.date} className="flex flex-col items-center gap-1 flex-1" title={`${day.date}: ${day.count} session(s)`}>
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold border-2 ${
                day.count > 0
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : isToday
                  ? "border-emerald-400 text-emerald-500"
                  : "border-gray-200 text-gray-300"
              }`}
            >
              {day.count > 0 ? "✓" : ""}
            </div>
            <span className={`text-[11px] ${isToday ? "text-gray-700 font-semibold" : "text-gray-400"}`}>{label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default WeekStrip;
