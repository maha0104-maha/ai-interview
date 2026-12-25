// Circular countdown. Ring drains as timeLeft goes from totalTime to 0.
function Timer({ timeLeft, totalTime }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const progress = totalTime > 0 ? Math.max(0, timeLeft) / totalTime : 0;
  const low = timeLeft <= 10;

  return (
    <div className="relative w-20 h-20">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={radius} stroke="#e5e7eb" strokeWidth="6" fill="none" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          stroke={low ? "#ef4444" : "#10b981"}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          style={{ transition: "stroke-dashoffset 1s linear, stroke 0.3s" }}
        />
      </svg>
      <div
        className={`absolute inset-0 flex items-center justify-center font-semibold ${
          low ? "text-red-500" : "text-gray-700"
        }`}
      >
        {Math.max(0, timeLeft)}s
      </div>
    </div>
  );
}

export default Timer;
