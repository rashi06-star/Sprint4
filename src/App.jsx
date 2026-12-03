import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

const initialForm = {
  name: "",
  role: "",
  company: "",
  skills: "",
  tone: "Professional"
};

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [resume, setResume] = useState(null);
  const [letter, setLetter] = useState("");
  const [mode, setMode] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => response.json())
      .then((data) => setAiConfigured(Boolean(data.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLetter("");
    setCopied(false);
    setLoading(true);

    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      if (resume) payload.append("resume", resume);

      const response = await fetch("/api/generate", {
        method: "POST",
        body: payload
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      setLetter(data.letter);
      setMode(data.mode);
      setNotice(data.message || "Your cover letter is ready. Review it before sending.");
    } catch (err) {
      setError(err.message || "Unable to generate your cover letter.");
    } finally {
      setLoading(false);
    }
  }

  async function copyLetter() {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked. Select the letter and copy it manually.");
    }
  }

  function resetForm() {
    setForm(initialForm);
    setResume(null);
    setLetter("");
    setNotice("");
    setError("");
    setMode("");
    const fileInput = document.getElementById("resume");
    if (fileInput) fileInput.value = "";
  }

  return (
    <main className="page-shell">
      <nav className="topbar">
        <a className="brand" href="#" aria-label="LetterCraft home">
          <span className="brand-mark">L</span>
          <span>lettercraft</span>
        </a>
        <span className={`status-pill ${aiConfigured ? "live" : "demo"}`}>
          <span className="status-dot" />
          {aiConfigured ? "Gemini AI connected" : "Demo mode"}
        </span>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span /> YOUR NEXT OPPORTUNITY STARTS HERE</div>
        <h1>Make your first<br /><em>impression</em> count.</h1>
        <p className="hero-copy">Create a thoughtful, role-specific cover letter in minutes. Add your details, choose a tone, and let LetterCraft shape your story.</p>
      </section>

      <section className="workspace">
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="section-heading">
            <div>
              <span className="step-label">STEP 01</span>
              <h2>Your details</h2>
              <p>Tell us a little about the opportunity.</p>
            </div>
            <span className="heading-icon">✳</span>
          </div>

          <div className="field-grid">
            <label className="field full">
              <span>Candidate name <b>*</b></span>
              <input name="name" value={form.name} onChange={updateField} placeholder="e.g. Rashi Khandelwal" maxLength="100" required />
            </label>
            <label className="field">
              <span>Job role <b>*</b></span>
              <input name="role" value={form.role} onChange={updateField} placeholder="e.g. Frontend Developer" maxLength="120" required />
            </label>
            <label className="field">
              <span>Target company <b>*</b></span>
              <input name="company" value={form.company} onChange={updateField} placeholder="e.g. Acme Technologies" maxLength="120" required />
            </label>
            <label className="field full">
              <span>Key skills <b>*</b></span>
              <textarea name="skills" value={form.skills} onChange={updateField} placeholder="e.g. React, JavaScript, UI design, problem-solving..." rows="3" maxLength="1000" required />
              <small>Separate skills with commas. Add only skills you can confidently discuss.</small>
            </label>
            <label className="field full">
              <span>Writing tone</span>
              <select name="tone" value={form.tone} onChange={updateField}>
                <option>Professional</option>
                <option>Confident</option>
                <option>Warm and personable</option>
                <option>Concise</option>
              </select>
            </label>
            <div className="field full">
              <span>Resume <small className="optional">OPTIONAL · PDF ONLY · MAX 5 MB</small></span>
              <label className="upload-box" htmlFor="resume">
                <span className="upload-icon">↑</span>
                <span className="upload-text">
                  <strong>{resume ? resume.name : "Choose a resume PDF"}</strong>
                  <small>{resume ? `${(resume.size / 1024 / 1024).toFixed(2)} MB · Ready to upload` : "We'll use its relevant details to personalize your letter."}</small>
                </span>
                <span className="browse-link">{resume ? "Change" : "Browse"}</span>
              </label>
              <input id="resume" className="visually-hidden" type="file" accept="application/pdf,.pdf" onChange={(event) => {
                const file = event.target.files?.[0];
                if (file && file.size > 5 * 1024 * 1024) {
                  setError("Resume must be 5 MB or smaller.");
                  event.target.value = "";
                  setResume(null);
                } else {
                  setError("");
                  setResume(file || null);
                }
              }} />
            </div>
          </div>

          {error && <div className="alert error" role="alert">{error}</div>}
          <button className="generate-button" type="submit" disabled={loading}>
            {loading ? <><span className="spinner" /> Crafting your letter...</> : <>Generate cover letter <span>↗</span></>}
          </button>
          <p className="privacy-note">Your resume is processed for this request and is not saved by this app.</p>
        </form>

        <section className="output-card" aria-live="polite">
          <div className="section-heading output-heading">
            <div>
              <span className="step-label">STEP 02</span>
              <h2>Your cover letter</h2>
              <p>A first draft, ready for your personal review.</p>
            </div>
            {letter && <span className={`mode-tag ${mode}`}>{mode === "gemini" ? "✦ AI GENERATED" : "DEMO TEMPLATE"}</span>}
          </div>

          {!letter && !loading && (
            <div className="empty-state">
              <div className="paper-illustration"><span>✧</span><i /><i /><i /><i /></div>
              <h3>Your draft will appear here</h3>
              <p>Fill in your details and generate a tailored cover letter. You can copy it once it’s ready.</p>
              <div className="empty-tip"><span>✦</span> Tip: Upload your resume for more relevant details.</div>
            </div>
          )}

          {loading && (
            <div className="loading-state">
              <div className="loading-orbit"><span>✦</span></div>
              <h3>Putting your story into words</h3>
              <p>Reviewing your details and crafting a focused first draft...</p>
            </div>
          )}

          {letter && (
            <>
              {notice && <div className="alert success">{notice}</div>}
              <article className="letter-preview">
                <ReactMarkdown>{letter}</ReactMarkdown>
              </article>
              <div className="output-actions">
                <button className="copy-button" onClick={copyLetter} type="button">{copied ? "✓ Copied!" : "▢ Copy letter"}</button>
                <button className="reset-button" onClick={resetForm} type="button">Start again</button>
              </div>
              <p className="review-note">Please verify every detail and personalize the draft before submitting it to an employer.</p>
            </>
          )}

          <div className="output-footer"><span>LETTERCRAFT STUDIO</span><span>WRITE WITH INTENTION · APPLY WITH CONFIDENCE</span></div>
        </section>
      </section>

      <footer className="site-footer">
        <span>© 2026 LetterCraft</span>
        <span>Thoughtful words. Better beginnings.</span>
      </footer>
    </main>
  );
}
