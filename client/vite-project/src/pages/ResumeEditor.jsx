import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { FaPlus, FaTimes } from "react-icons/fa";
import Navbar from "../components/Navbar";
import { ServerUrl } from "../config";
import { RESUME_TEMPLATES, buildResumeHtml, printHtml } from "../utils/resumeTemplates";

const input =
  "w-full py-2 px-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white";

// Items get a client-side key so removing one in the middle does not mix up the inputs
let keyCounter = 0;
const withKeys = (items = []) => items.map((it) => ({ ...it, _k: ++keyCounter }));
const blank = {
  links: () => ({ label: "", url: "", _k: ++keyCounter }),
  experience: () => ({ title: "", company: "", location: "", period: "", bullets: [""], _k: ++keyCounter }),
  projects: () => ({ name: "", tech: [], url: "", bullets: [""], _k: ++keyCounter }),
  education: () => ({ degree: "", school: "", period: "", details: "", _k: ++keyCounter }),
};
const stripKeys = (items = []) => items.map(({ _k, ...rest }) => rest); // eslint-disable-line no-unused-vars
const slugify = (t) => (t || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "resume";

// A text box for a comma separated list. It keeps what you type as text and only
// turns it into a list for the resume, so commas and spaces are not eaten while typing.
function CommaInput({ value, onChange, placeholder }) {
  const [text, setText] = useState((value || []).join(", "));
  return (
    <input
      className={input}
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean));
      }}
    />
  );
}

function Card({ title, onAdd, children }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-800 text-sm">{title}</h3>
        {onAdd && (
          <button onClick={onAdd} className="text-xs text-emerald-600 flex items-center gap-1 cursor-pointer">
            <FaPlus size={10} /> Add
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function ItemBox({ onRemove, children }) {
  return (
    <div className="border border-gray-100 rounded-2xl p-3 space-y-2 relative bg-gray-50/50">
      <button onClick={onRemove} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 cursor-pointer" aria-label="Remove">
        <FaTimes size={12} />
      </button>
      {children}
    </div>
  );
}

function ResumeEditor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null); // { title, template, gaps }
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(ServerUrl + `/api/resumes/${id}`, { withCredentials: true });
        const d = res.data.data;
        setMeta({ title: res.data.title, template: res.data.template, gaps: res.data.gaps || [] });
        setData({
          ...d,
          links: withKeys(d.links),
          experience: withKeys(d.experience),
          projects: withKeys(d.projects),
          education: withKeys(d.education),
        });
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this resume.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const clean = useMemo(
    () =>
      data && {
        ...data,
        links: stripKeys(data.links),
        experience: stripKeys(data.experience),
        projects: stripKeys(data.projects),
        education: stripKeys(data.education),
      },
    [data]
  );
  const html = useMemo(() => (clean ? buildResumeHtml(clean, meta.template) : ""), [clean, meta]);

  const change = (updater) => {
    setData(updater);
    setDirty(true);
    setSavedMsg("");
  };
  const setField = (key, value) => change((d) => ({ ...d, [key]: value }));
  const setItem = (section, index, patch) =>
    change((d) => ({ ...d, [section]: d[section].map((it, i) => (i === index ? { ...it, ...patch } : it)) }));
  const addItem = (section) => change((d) => ({ ...d, [section]: [...d[section], blank[section]()] }));
  const removeItem = (section, index) => change((d) => ({ ...d, [section]: d[section].filter((_, i) => i !== index) }));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await axios.put(
        ServerUrl + `/api/resumes/${id}`,
        { title: meta.title, template: meta.template, data: clean },
        { withCredentials: true }
      );
      // the server cleans the data (e.g. drops invalid emails); show exactly what was saved
      const d = res.data.data;
      setData({ ...d, links: withKeys(d.links), experience: withKeys(d.experience), projects: withKeys(d.projects), education: withKeys(d.education) });
      setDirty(false);
      setSavedMsg("Saved");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const downloadHtml = () => {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugify(data.name)}-resume.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f3f3]">
        <Navbar />
        <p className="text-gray-400 text-center mt-16">Loading...</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="min-h-screen bg-[#f3f3f3]">
        <Navbar />
        <div className="text-center mt-16 space-y-3">
          <p className="text-red-500">{error || "Resume not found."}</p>
          <button onClick={() => navigate("/resume-builder")} className="underline text-gray-600 cursor-pointer">
            Back to resumes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f3f3]">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 pt-8 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => navigate("/resume-builder")} className="text-sm text-gray-500 hover:text-black cursor-pointer">
              &larr; Resumes
            </button>
            <input
              value={meta.title}
              onChange={(e) => {
                setMeta({ ...meta, title: e.target.value });
                setDirty(true);
              }}
              className="text-xl font-bold text-gray-800 bg-transparent outline-none border-b border-transparent focus:border-gray-300 min-w-0"
            />
          </div>
          <div className="flex items-center gap-2">
            {savedMsg && <span className="text-sm text-emerald-600">{savedMsg}</span>}
            <button onClick={save} disabled={saving || !dirty} className="bg-black text-white px-5 py-2 rounded-full text-sm disabled:opacity-40 cursor-pointer">
              {saving ? "Saving..." : "Save"}
            </button>
            <button onClick={() => printHtml(html)} className="border border-gray-300 text-gray-700 px-5 py-2 rounded-full text-sm hover:bg-white cursor-pointer">
              Download PDF
            </button>
            <button onClick={downloadHtml} className="border border-gray-300 text-gray-700 px-5 py-2 rounded-full text-sm hover:bg-white cursor-pointer">
              .html
            </button>
          </div>
        </div>
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <div className="grid lg:grid-cols-[480px_1fr] gap-6 items-start">
          {/* Editor */}
          <div className="space-y-4">
            <Card title="Template">
              <div className="grid grid-cols-3 gap-2">
                {RESUME_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    title={t.description}
                    onClick={() => {
                      setMeta({ ...meta, template: t.id });
                      setDirty(true);
                    }}
                    className={`py-2 rounded-xl border text-sm cursor-pointer ${
                      meta.template === t.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400">Download PDF opens your browser's print window. Choose "Save as PDF" as the destination.</p>
            </Card>

            {meta.gaps.length > 0 && (
              <Card title="Skills this role asks for that your data does not show">
                <div className="space-y-3">
                  {meta.gaps.map((g, i) => (
                    <div key={i} className="bg-amber-50 border border-amber-100 rounded-2xl p-3">
                      <p className="text-sm font-semibold text-amber-800">{g.skill}</p>
                      {g.why && <p className="text-xs text-gray-600 mt-1">{g.why}</p>}
                      {g.howToLearn && <p className="text-xs text-gray-700 mt-1">Try: {g.howToLearn}</p>}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-400">These are not on your resume. Only add a skill after you have really learned it.</p>
              </Card>
            )}

            <Card title="Basics">
              <input className={input} placeholder="Full name" value={data.name} onChange={(e) => setField("name", e.target.value)} />
              <input className={input} placeholder="Headline (e.g. Full Stack Developer)" value={data.headline} onChange={(e) => setField("headline", e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <input className={input} placeholder="Email" value={data.email} onChange={(e) => setField("email", e.target.value)} />
                <input className={input} placeholder="Phone" value={data.phone} onChange={(e) => setField("phone", e.target.value)} />
              </div>
              <input className={input} placeholder="Location" value={data.location} onChange={(e) => setField("location", e.target.value)} />
            </Card>

            <Card title="Links" onAdd={() => addItem("links")}>
              {data.links.map((l, i) => (
                <ItemBox key={l._k} onRemove={() => removeItem("links", i)}>
                  <div className="grid grid-cols-[110px_1fr] gap-2 pr-5">
                    <input className={input} placeholder="Label" value={l.label} onChange={(e) => setItem("links", i, { label: e.target.value })} />
                    <input className={input} placeholder="https://..." value={l.url} onChange={(e) => setItem("links", i, { url: e.target.value })} />
                  </div>
                </ItemBox>
              ))}
              {data.links.length === 0 && <p className="text-xs text-gray-400">GitHub, LinkedIn, portfolio. Links must start with https://</p>}
            </Card>

            <Card title="Summary">
              <textarea className={`${input} resize-none`} rows={4} value={data.summary} onChange={(e) => setField("summary", e.target.value)} placeholder="2 to 3 sentences about you for this role" />
            </Card>

            <Card title="Skills">
              <CommaInput value={data.skills} onChange={(v) => setField("skills", v)} placeholder="React, Node.js, MongoDB (separate with commas)" />
            </Card>

            <Card title="Experience" onAdd={() => addItem("experience")}>
              {data.experience.map((e, i) => (
                <ItemBox key={e._k} onRemove={() => removeItem("experience", i)}>
                  <div className="grid grid-cols-2 gap-2 pr-5">
                    <input className={input} placeholder="Job title" value={e.title} onChange={(ev) => setItem("experience", i, { title: ev.target.value })} />
                    <input className={input} placeholder="Company" value={e.company} onChange={(ev) => setItem("experience", i, { company: ev.target.value })} />
                    <input className={input} placeholder="Location" value={e.location} onChange={(ev) => setItem("experience", i, { location: ev.target.value })} />
                    <input className={input} placeholder="Period (e.g. Jun 2026 - Aug 2026)" value={e.period} onChange={(ev) => setItem("experience", i, { period: ev.target.value })} />
                  </div>
                  <textarea
                    className={`${input} resize-none`}
                    rows={3}
                    placeholder="One bullet per line"
                    value={e.bullets.join("\n")}
                    onChange={(ev) => setItem("experience", i, { bullets: ev.target.value.split("\n") })}
                  />
                </ItemBox>
              ))}
              {data.experience.length === 0 && <p className="text-xs text-gray-400">Internships and jobs. Leave empty if you have none yet.</p>}
            </Card>

            <Card title="Projects" onAdd={() => addItem("projects")}>
              {data.projects.map((p, i) => (
                <ItemBox key={p._k} onRemove={() => removeItem("projects", i)}>
                  <div className="space-y-2 pr-5">
                    <input className={input} placeholder="Project name" value={p.name} onChange={(ev) => setItem("projects", i, { name: ev.target.value })} />
                    <CommaInput value={p.tech} onChange={(v) => setItem("projects", i, { tech: v })} placeholder="Tech used (commas)" />
                    <input className={input} placeholder="Link (https://...)" value={p.url} onChange={(ev) => setItem("projects", i, { url: ev.target.value })} />
                  </div>
                  <textarea
                    className={`${input} resize-none`}
                    rows={3}
                    placeholder="One bullet per line"
                    value={p.bullets.join("\n")}
                    onChange={(ev) => setItem("projects", i, { bullets: ev.target.value.split("\n") })}
                  />
                </ItemBox>
              ))}
            </Card>

            <Card title="Education" onAdd={() => addItem("education")}>
              {data.education.map((e, i) => (
                <ItemBox key={e._k} onRemove={() => removeItem("education", i)}>
                  <div className="grid grid-cols-2 gap-2 pr-5">
                    <input className={input} placeholder="Degree" value={e.degree} onChange={(ev) => setItem("education", i, { degree: ev.target.value })} />
                    <input className={input} placeholder="School" value={e.school} onChange={(ev) => setItem("education", i, { school: ev.target.value })} />
                    <input className={input} placeholder="Period" value={e.period} onChange={(ev) => setItem("education", i, { period: ev.target.value })} />
                    <input className={input} placeholder="Details (e.g. CGPA)" value={e.details} onChange={(ev) => setItem("education", i, { details: ev.target.value })} />
                  </div>
                </ItemBox>
              ))}
            </Card>

            <Card title="Certifications">
              <textarea
                className={`${input} resize-none`}
                rows={3}
                placeholder="One certification per line"
                value={data.certifications.join("\n")}
                onChange={(e) => setField("certifications", e.target.value.split("\n"))}
              />
            </Card>
          </div>

          {/* Live preview */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden lg:sticky lg:top-4">
            <div className="px-5 py-3 border-b border-gray-100 text-sm text-gray-500">Live preview</div>
            <iframe title="Resume preview" srcDoc={html} sandbox="" className="w-full h-[85vh] bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeEditor;
