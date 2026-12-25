import { useNavigate } from "react-router-dom";

const DIFFICULTY_STYLE = {
  easy: "text-emerald-600 bg-emerald-50",
  medium: "text-amber-600 bg-amber-50",
  hard: "text-red-600 bg-red-50",
};

// Progress is never a tick box: a problem only becomes "Solved" after the user's explanation is checked.
export function StatusPill({ problem }) {
  if (problem.mastered) return <span className="text-xs px-2.5 py-1 rounded-full bg-purple-50 text-purple-700">Mastered</span>;
  if (problem.status === "solved") {
    return problem.revisionDue ? (
      <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">Revise now</span>
    ) : (
      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">Solved · {problem.bestScore}</span>
    );
  }
  if (problem.status === "attempted")
    return <span className="text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">Attempted · {problem.bestScore}</span>;
  return <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">Not started</span>;
}

function ProblemRow({ problem, extra, action }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <button onClick={() => navigate(`/dsa/problem/${problem.id}`)} className="text-left min-w-0 flex-1 cursor-pointer">
        <p className="font-medium text-gray-800 truncate hover:underline">{problem.title}</p>
        <p className="text-xs text-gray-400 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{problem.pattern}</span>
          <span className={`px-2 py-0.5 rounded-full capitalize ${DIFFICULTY_STYLE[problem.difficulty]}`}>{problem.difficulty}</span>
          {extra}
        </p>
      </button>
      <div className="flex items-center gap-3 shrink-0">
        <StatusPill problem={problem} />
        {action}
      </div>
    </div>
  );
}

export default ProblemRow;
