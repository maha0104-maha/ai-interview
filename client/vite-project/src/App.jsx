import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "./redux/userSlice";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import InterviewPage from "./pages/InterviewPage";
import ResumeTailor from "./pages/ResumeTailor";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import DailyChallenge from "./pages/DailyChallenge";
import Portfolio from "./pages/Portfolio";
import CompanyRounds from "./pages/CompanyRounds";
import CompanyRun from "./pages/CompanyRun";
import AptitudeTest from "./pages/AptitudeTest";
import ResumeBuilder from "./pages/ResumeBuilder";
import ResumeEditor from "./pages/ResumeEditor";
import DsaPractice from "./pages/DsaPractice";
import DsaProblem from "./pages/DsaProblem";
import InterviewReportPage from "./pages/InterviewReportPage";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import { ServerUrl } from "./config";
import "./App.css";

function App() {
  const { userData } = useSelector((state) => state.user);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  // Restore the session from the httpOnly cookie on page load
  useEffect(() => {
    const getUser = async () => {
      try {
        const result = await axios.get(ServerUrl + "/api/user/current-user", {
          withCredentials: true,
        });
        dispatch(setUserData(result.data));
      } catch {
        dispatch(setUserData(null));
      } finally {
        setLoading(false);
      }
    };
    getUser();
  }, [dispatch]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={userData ? <Dashboard /> : <Home />} />
      <Route path="/auth" element={userData ? <Navigate to="/" replace /> : <Auth />} />
      <Route path="/interview" element={userData ? <InterviewPage /> : <Navigate to="/auth" replace />} />
      <Route path="/resume-tailor" element={userData ? <ResumeTailor /> : <Navigate to="/auth" replace />} />
      <Route path="/history" element={userData ? <History /> : <Navigate to="/auth" replace />} />
      <Route path="/daily" element={userData ? <DailyChallenge /> : <Navigate to="/auth" replace />} />
      <Route path="/portfolio" element={userData ? <Portfolio /> : <Navigate to="/auth" replace />} />
      <Route path="/company-rounds" element={userData ? <CompanyRounds /> : <Navigate to="/auth" replace />} />
      <Route path="/company-rounds/:id" element={userData ? <CompanyRun /> : <Navigate to="/auth" replace />} />
      <Route path="/company-rounds/:id/aptitude/:key" element={userData ? <AptitudeTest /> : <Navigate to="/auth" replace />} />
      <Route path="/resume-builder" element={userData ? <ResumeBuilder /> : <Navigate to="/auth" replace />} />
      <Route path="/resume-builder/:id" element={userData ? <ResumeEditor /> : <Navigate to="/auth" replace />} />
      <Route path="/dsa" element={userData ? <DsaPractice /> : <Navigate to="/auth" replace />} />
      <Route path="/dsa/problem/:id" element={userData ? <DsaProblem /> : <Navigate to="/auth" replace />} />
      <Route path="/history/:id" element={userData ? <InterviewReportPage /> : <Navigate to="/auth" replace />} />
      <Route path="/settings" element={userData ? <Settings /> : <Navigate to="/auth" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
