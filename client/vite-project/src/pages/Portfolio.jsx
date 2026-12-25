import { useMemo, useState } from "react";
import axios from "axios";
import { motion } from "motion/react";
import { FaFileUpload } from "react-icons/fa";
import Navbar from "../components/Navbar";
import GithubCard from "../components/GithubCard";
import { ServerUrl } from "../config";
import { TEMPLATES, buildPortfolioHtml } from "../utils/portfolioTemplates";

const slugify = (text) =>
  (text || "portfolio")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "portfolio";

function Portfolio() {
  const [resumeFile, setResumeFile] = useState(null);
  const [github, setGithub] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Generated content that the user can edit
  const [data, setData] = useState(null);
  const [templateId, setTemplateId] = useState("minimal");
  const [included, setIncluded] = useState([]); // which projects to show

  const canGenerate = (resumeFile || github) && !loading;

  const generate = async () => {
    if (!canGenerate) return;
    setLoading(true);
    setError("");

    const formData = new FormData();
    if (resumeFile) formData.append("resume", resumeFile);

    try {
      const res = await axios.post(ServerUrl + "/api/portfolio/generate", formData, {
        withCredentials: true,
        timeout: 90000,
      });
      setData(res.data);
      setIncluded(res.data.projects.map(() => true));
    } catch (err) {
      setError(err.response?.data?.message || "Could not build your portfolio. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const finalData = useMemo(
    () => (data ? { ...data, projects: data.projects.filter((_, i) => included[i]) } : null),
    [data, included]
  );
  const html = useMemo(() => (finalData ? buildPortfolioHtml(finalData, templateId) : ""), [finalData, templateId]);

  const download = () => {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugify(data.name)}-portfolio.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const field =
    "w-full py-2.5 px-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white";

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-10 pb-16 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Portfolio Builder</h1>
          <p className="text-gray-500 mt-1">
            Turn your resume and GitHub projects into a portfolio website you can download and host anywhere.
          </p>
        </div>

        {!data ? (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 flex flex-col">
              <h3 className="font-semibold text-gray-800 mb-4">Your resume (optional)</h3>
              <label className="flex-1 min-h-44 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition text-center px-4">
                <FaFileUpload className="text-3xl text-emerald-600 mb-2" />
                <span className="text-sm text-gray-600">{resumeFile ? resumeFile.name : "Click to upload your PDF resume"}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <GithubCard onChange={setGithub} />

            <div className="md:col-span-2">
              {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
              {!resumeFile && !github && (
                <p className="text-sm text-gray-400 mb-3">Upload your resume or connect GitHub to continue. Using both gives the best result.</p>
              )}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={generate}
                disabled={!canGenerate}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-2xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? "Building your portfolio..." : "Build My Portfolio"}
              </motion.button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
            {/* Editor */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 space-y-5">
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Template</p>
                <div className="grid grid-cols-3 gap-2">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTemplateId(t.id)}
                      className={`py-2 rounded-xl border text-sm cursor-pointer ${
                        templateId === t.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600"
                      }`}
                      title={t.description}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <input value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} className={field} placeholder="Your name" />
                <input value={data.headline} onChange={(e) => setData({ ...data, headline: e.target.value })} className={field} placeholder="Headline" />
                <textarea
                  value={data.about}
                  onChange={(e) => setData({ ...data, about: e.target.value })}
                  rows={5}
                  className={`${field} resize-none`}
                  placeholder="About you"
                />
              </div>

              {data.projects.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">Projects to show</p>
                  <div className="space-y-2">
                    {data.projects.map((p, i) => (
                      <label key={i} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={included[i]}
                          onChange={() => setIncluded(included.map((v, j) => (j === i ? !v : v)))}
                        />
                        <span className="truncate">{p.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={download} className="flex-1 bg-black text-white py-3 rounded-full hover:opacity-90 cursor-pointer">
                  Download .html
                </button>
                <button
                  onClick={() => setData(null)}
                  className="px-5 border border-gray-300 text-gray-600 rounded-full hover:bg-gray-50 cursor-pointer"
                >
                  Start over
                </button>
              </div>
              <p className="text-xs text-gray-400">
                The file works on its own. Host it free on GitHub Pages, Netlify or Vercel. Check the text is accurate before you share it.
              </p>
            </div>

            {/* Live preview */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 text-sm text-gray-500">Live preview</div>
              <iframe
                title="Portfolio preview"
                srcDoc={html}
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                className="w-full h-[80vh] bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Portfolio;
