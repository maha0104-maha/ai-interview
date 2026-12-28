import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import Navbar from "../components/Navbar";
import Step3Report from "../components/Step3Report";
import { ServerUrl } from "../config";

// Reopens the report of a past interview (from History or the dashboard)
function InterviewReportPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + `/api/interview/${id}/report`, { withCredentials: true });
        setReport(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this report.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      {loading && <p className="text-gray-400 text-center mt-16">Loading...</p>}
      {error && <p className="text-red-500 text-center mt-16">{error}</p>}
      {report && (
        <>
          {!report.completed && (
            <p className="text-center text-sm text-amber-600 mt-6">This interview was not finished, so the scores may be incomplete.</p>
          )}
          <Step3Report report={report} backTo="/history" backLabel="Back to History" embedded />
        </>
      )}
    </div>
  );
}

export default InterviewReportPage;
