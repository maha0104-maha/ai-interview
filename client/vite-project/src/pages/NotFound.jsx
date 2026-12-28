import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-md mx-auto text-center px-4 pt-24">
        <p className="text-6xl font-bold text-emerald-600">404</p>
        <h1 className="text-2xl font-semibold text-gray-800 mt-4">We could not find that page</h1>
        <p className="text-gray-500 mt-2">The link may be old or mistyped.</p>
        <button onClick={() => navigate("/")} className="mt-8 bg-black text-white px-8 py-3 rounded-full hover:opacity-90 cursor-pointer">
          Go to home
        </button>
      </div>
    </div>
  );
}

export default NotFound;
