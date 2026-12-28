import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { printHtml } from "../utils/resumeTemplates";
import { buildReportHtml, reportTitle } from "../utils/reportHtml";

function Bar({ label, value }) {
  return (
    <div>
      <div className="flex justify-between text-sm text-gray-600 mb-1">
        <span>{label}</span>
        <span className="font-semibold">{value}/10</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(value / 10) * 100}%` }} />
      </div>
    </div>
  );
}

// embedded = shown inside a normal page (History), not as the full screen at the end of an interview
function Step3Report({ report, backTo = "/", backLabel = "Back to Home", embedded = false }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState({});

  if (!report) {
    return <div className="p-10 text-center text-gray-500">No report available.</div>;
  }

  const { finalScore, confidence, communication, correctness, questionWiseScore = [] } = report;
  const title = reportTitle(report);
  const date = report.createdAt
    ? new Date(report.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })
    : "";

  return (
    <div
      className={
        embedded
          ? "flex justify-center px-4 py-8"
          : "min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 flex justify-center px-4 py-10"
      }
    >
      <div className="w-full max-w-3xl space-y-6">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-1">{title}</h2>
          <p className="text-gray-500 text-sm mb-6">
            {report.role || date ? [report.role, date].filter(Boolean).join(" · ") : "Here is how you performed."}
          </p>

          <div className="flex items-center gap-6 mb-8">
            <div className="w-28 h-28 rounded-full border-8 border-emerald-500 flex flex-col items-center justify-center shrink-0">
              <span className="text-3xl font-bold text-emerald-600">{finalScore}</span>
              <span className="text-xs text-gray-400">out of 10</span>
            </div>
            <div className="flex-1 space-y-4">
              <Bar label="Confidence" value={confidence} />
              <Bar label="Communication" value={communication} />
              <Bar label="Correctness" value={correctness} />
            </div>
          </div>

          {report.round && (
            <div
              className={`mb-6 rounded-2xl p-4 text-sm ${
                report.round.passed ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
              }`}
            >
              {report.round.passed
                ? report.round.runCompleted
                  ? `You passed the final round of ${report.company}. You completed every round!`
                  : `You passed this round${report.round.nextTitle ? `. ${report.round.nextTitle} is now unlocked.` : "."}`
                : `You scored ${report.round.score}/10 and need ${report.round.passScore}/10 to pass. Read the feedback below, then retry the round.`}
              <button
                onClick={() => navigate(`/company-rounds/${report.round.runId}`)}
                className="block mt-3 bg-black text-white px-5 py-2 rounded-full text-sm cursor-pointer"
              >
                Back to {report.company || "company"} rounds
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate(backTo)}
              className="bg-black text-white px-8 py-3 rounded-full hover:opacity-90 transition cursor-pointer"
            >
              {backLabel}
            </button>
            <button
              onClick={() => printHtml(buildReportHtml(report))}
              className="border border-gray-300 text-gray-700 px-6 py-3 rounded-full hover:bg-gray-50 transition cursor-pointer"
            >
              Download PDF
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-gray-200 p-8 space-y-6">
          <h3 className="text-lg font-semibold text-gray-800">Question-wise Score</h3>
          {questionWiseScore.some((q) => q.followUp) && (
            <p className="text-xs text-gray-400 -mt-4">Each score is the average of your answer and your follow-up answer.</p>
          )}
          {questionWiseScore.map((q, i) => (
            <div key={i} className="border-b border-gray-100 pb-5 last:border-0 last:pb-0">
              <div className="flex justify-between gap-4">
                <p className="font-medium text-gray-800">
                  {i + 1}. {q.question}
                </p>
                <span className="shrink-0 bg-emerald-50 text-emerald-600 font-semibold text-sm px-3 py-1 rounded-full h-fit">
                  {q.score}/10
                </span>
              </div>
              {q.feedback && <p className="text-sm text-gray-500 mt-2">{q.feedback}</p>}
              {q.followUp && (
                <div className="mt-3 bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs font-semibold text-emerald-700">Follow-up asked</p>
                  <p className="text-sm text-gray-700 mt-1">{q.followUp}</p>
                  {q.followUpFeedback && <p className="text-sm text-gray-500 mt-1">{q.followUpFeedback}</p>}
                </div>
              )}
              {(q.answer || q.followUpAnswer) && (
                <>
                  <button
                    onClick={() => setOpen({ ...open, [i]: !open[i] })}
                    className="text-xs text-emerald-600 mt-3 cursor-pointer"
                  >
                    {open[i] ? "Hide my answer" : "Show my answer"}
                  </button>
                  {open[i] && (
                    <div className="mt-2 bg-gray-50 rounded-xl p-3 text-sm text-gray-700 space-y-2">
                      {q.answer && <p className="whitespace-pre-wrap">{q.answer}</p>}
                      {q.followUpAnswer && (
                        <p className="whitespace-pre-wrap border-t border-gray-200 pt-2">
                          <span className="text-xs text-gray-400">Follow-up answer: </span>
                          {q.followUpAnswer}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Step3Report;
