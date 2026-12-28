// A printable version of an interview report ("Download PDF" opens the print window)

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const reportTitle = (report) =>
  report.mode === "DSA"
    ? "DSA Mock Test Report"
    : report.mode === "Domain"
    ? `${report.domain} Interview Report`
    : report.company
    ? `${report.company} Interview Report`
    : "Interview Report";

export const buildReportHtml = (report) => {
  const rows = (report.questionWiseScore || [])
    .map(
      (q, i) => `<div class="q">
  <div class="qhead"><strong>${i + 1}. ${esc(q.question)}</strong><span class="score">${esc(q.score)}/10</span></div>
  ${q.answer ? `<p class="label">Your answer</p><p class="answer">${esc(q.answer)}</p>` : `<p class="muted">No answer submitted.</p>`}
  ${q.feedback ? `<p class="feedback">${esc(q.feedback)}</p>` : ""}
  ${
    q.followUp
      ? `<div class="follow"><p class="label">Follow-up: ${esc(q.followUp)}</p>${q.followUpAnswer ? `<p class="answer">${esc(q.followUpAnswer)}</p>` : ""}${q.followUpFeedback ? `<p class="feedback">${esc(q.followUpFeedback)}</p>` : ""}</div>`
      : ""
  }
</div>`
    )
    .join("");

  const date = report.createdAt ? new Date(report.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" }) : "";

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(reportTitle(report))}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#111827;line-height:1.5;font-size:11pt;max-width:794px;margin:0 auto;padding:32px 40px}
h1{font-size:1.7em}
.meta{color:#6b7280;margin-top:4px}
.scores{display:flex;gap:16px;margin:20px 0;flex-wrap:wrap}
.box{border:1px solid #e5e7eb;border-radius:12px;padding:12px 18px;min-width:130px}
.box .n{font-size:1.6em;font-weight:700;color:#059669}
.box .l{font-size:.85em;color:#6b7280}
.q{border-top:1px solid #e5e7eb;padding:14px 0;break-inside:avoid}
.qhead{display:flex;justify-content:space-between;gap:16px}
.score{font-weight:700;color:#059669;white-space:nowrap}
.label{font-size:.8em;color:#6b7280;margin-top:8px}
.answer{margin-top:2px;white-space:pre-wrap}
.feedback{margin-top:6px;color:#374151;font-style:italic}
.muted{color:#9ca3af;margin-top:6px}
.follow{margin-top:10px;padding:10px 12px;background:#ecfdf5;border-radius:10px}
@media print{body{padding:0;max-width:none}}
</style></head><body>
<h1>${esc(reportTitle(report))}</h1>
<p class="meta">${esc(report.role || "")}${report.role && date ? " · " : ""}${esc(date)}</p>
<div class="scores">
  <div class="box"><div class="n">${esc(report.finalScore)}</div><div class="l">Overall (out of 10)</div></div>
  <div class="box"><div class="n">${esc(report.confidence)}</div><div class="l">Confidence</div></div>
  <div class="box"><div class="n">${esc(report.communication)}</div><div class="l">Communication</div></div>
  <div class="box"><div class="n">${esc(report.correctness)}</div><div class="l">Correctness</div></div>
</div>
${rows}
</body></html>`;
};
