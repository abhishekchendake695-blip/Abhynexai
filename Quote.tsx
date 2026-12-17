import { CheckCircle2, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useToast } from "../contexts/AppContext";
import { api } from "../services/api";
import { Button, Field, Seo, cx } from "../components/ui";

const CATEGORIES = ["Website", "AI / ML", "Android application", "Business software", "Education software", "Other"];
const SERVICE_TO_CATEGORY: Record<string, string> = { "website-development": "Website", "ai-machine-learning": "AI / ML", "android-app-development": "Android application", "business-software": "Business software", "education-software": "Education software", "ecommerce-development": "Website" };
const BUDGETS = ["Under ₹1,00,000", "₹1,00,000 – ₹3,00,000", "₹3,00,000 – ₹10,00,000", "Above ₹10,00,000", "Not sure yet"];
const STEPS = ["Your details", "Project type", "Requirements", "Budget & timeline", "Review"];
const MAX = 10 * 1024 * 1024, ALLOWED = /\.(pdf|png|jpe?g|docx?|xlsx?|pptx?|txt|zip)$/i;
const DRAFT = "abhynex-quote-draft";

const empty = { full_name: "", email: "", phone: "", country: "India", company: "", category: "", title: "", description: "", features: "", technologies: "", reference_url: "", budget: "", deadline: "", priority: "normal", consent: false };
type Form = typeof empty;
const LABELS: Record<string, string> = { full_name: "Full name", email: "Email", phone: "Mobile", country: "Country", company: "Company", category: "Category", title: "Project title", description: "Description", features: "Features", technologies: "Technologies", reference_url: "Reference URL", budget: "Budget", deadline: "Deadline", priority: "Priority" };

function validate(step: number, f: Form, files: File[]): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0) {
    if (f.full_name.trim().length < 2) e.full_name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address";
    if (!/^[+\d][\d\s-]{6,19}$/.test(f.phone.trim())) e.phone = "Enter a valid mobile number";
    if (f.country.trim().length < 2) e.country = "Enter your country";
  }
  if (step === 1 && !f.category) e.category = "Choose a project type";
  if (step === 2) {
    if (f.title.trim().length < 3) e.title = "Give the project a title";
    if (f.description.trim().length < 30) e.description = "Describe the project in at least 30 characters";
    if (f.reference_url && !/^https?:\/\/\S+$/.test(f.reference_url)) e.reference_url = "Enter a full URL starting with https://";
    for (const x of files) { if (!ALLOWED.test(x.name)) e.files = `${x.name}: file type not allowed`; else if (x.size > MAX) e.files = `${x.name} is larger than 10 MB`; }
    if (files.length > 5) e.files = "Attach at most 5 files";
  }
  if (step === 3 && !f.budget) e.budget = "Choose a budget range";
  if (step === 4 && !f.consent) e.consent = "Please accept the privacy policy to continue";
  return e;
}

export default function Quote() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [form, setForm] = useState<Form>(() => {
    try { return { ...empty, ...JSON.parse(localStorage.getItem(DRAFT) ?? "{}"), consent: false } as Form; } catch { return empty; }
  });
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ reference: string; warnings: string[] } | null>(null);

  useEffect(() => { // pre-select the category when arriving from a service page
    const c = SERVICE_TO_CATEGORY[params.get("service") ?? ""];
    if (c) setForm((f) => (f.category ? f : { ...f, category: c }));
  }, [params]);
  useEffect(() => { if (!done) localStorage.setItem(DRAFT, JSON.stringify({ ...form, consent: false })); }, [form, done]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (k: string) => errors[k];
  const inp = (k: keyof Form, type = "text") => ({ className: "input", type, value: form[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as never), "aria-invalid": Boolean(err(k)) });
  const bar = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);

  async function next(e: FormEvent) {
    e.preventDefault();
    const found = validate(step, form, files);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (step < 4) { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    // Re-validate every step before submitting
    for (let i = 0; i < 4; i++) { const x = validate(i, form, files); if (Object.keys(x).length) { setErrors(x); setStep(i); return; } }
    setBusy(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, String(v)));
      files.forEach((f) => body.append("attachments", f));
      const r = await api<{ reference: string; warnings: string[] }>("/inquiries", { method: "POST", body });
      localStorage.removeItem(DRAFT); setDone(r);
    } catch (x) { toast((x as Error).message, "error"); } finally { setBusy(false); }
  }

  if (done) return (
    <div className="container-x max-w-xl py-20 text-center"><Seo title="Request received" description="Your project request was received." />
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" aria-hidden /><h1 className="mt-4 text-3xl font-bold">Request received</h1>
      <p className="mt-3 muted">Your reference number is</p><p className="my-2 font-mono text-2xl font-bold text-indigo-600 dark:text-indigo-400">{done.reference}</p>
      <p className="muted">You will get a written scope with a fixed price band within 2–4 working days. A confirmation email is sent when email delivery is configured.</p>
      {done.warnings.map((w) => <p key={w} className="mt-2 text-sm text-amber-600">{w}</p>)}
      <div className="mt-6 flex justify-center gap-3"><Link className="btn btn-primary" to="/register">Create a client account</Link><Link className="btn" to="/">Back to home</Link></div></div>);

  return (
    <div className="container-x py-12"><Seo title="Get a free quote" description="Five short steps. Get a reference number immediately and a written scope within 2–4 working days." />
      <h1 className="text-3xl font-bold sm:text-4xl">Tell us what you need built</h1>
      <p className="mt-2 max-w-2xl muted">Five short steps. You get a reference number immediately and a written scope with a fixed price band within 2–4 working days. No payment, no obligation.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <form onSubmit={next} className="card" noValidate>
          <ol className="mb-6 flex flex-wrap gap-2 text-xs">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={cx("rounded-full border px-3 py-1", i === step ? "border-indigo-500 bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "border-slate-200 muted dark:border-slate-700")}>{i + 1}. {s}</li>)}</ol>
          <input name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          {step === 0 && <div className="grid gap-4 sm:grid-cols-2"><h2 className="text-lg font-semibold sm:col-span-2">Who are we quoting for?</h2>
            <Field label="Full name" required error={err("full_name")}><input {...inp("full_name")} autoComplete="name" /></Field>
            <Field label="Email" required error={err("email")} hint="We reply to this email with the written estimate."><input {...inp("email", "email")} autoComplete="email" /></Field>
            <Field label="Mobile number" required error={err("phone")}><input {...inp("phone", "tel")} placeholder="+91 98765 43210" autoComplete="tel" /></Field>
            <Field label="Country" required error={err("country")}><input {...inp("country")} autoComplete="country-name" /></Field>
            <Field label="Company name (optional)" className="sm:col-span-2"><input {...inp("company")} autoComplete="organization" /></Field></div>}
          {step === 1 && <fieldset><legend className="mb-3 text-lg font-semibold">What are we building?</legend>
            <div className="grid gap-3 sm:grid-cols-2">{CATEGORIES.map((c) => <label key={c} className={cx("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm", form.category === c ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950" : "border-slate-200 dark:border-slate-700")}><input type="radio" name="category" checked={form.category === c} onChange={() => set("category", c)} />{c}</label>)}</div>
            {err("category") && <p className="mt-2 text-xs text-red-600" role="alert">{err("category")}</p>}</fieldset>}
          {step === 2 && <div className="space-y-4"><h2 className="text-lg font-semibold">Project requirements</h2>
            <Field label="Project title" required error={err("title")}><input {...inp("title")} maxLength={160} /></Field>
            <Field label="Detailed description" required error={err("description")} hint="What problem does it solve and who will use it?"><textarea className="input" rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} /></Field>
            <Field label="Required features"><textarea className="input" rows={3} value={form.features} onChange={(e) => set("features", e.target.value)} maxLength={2000} /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Preferred technologies"><input {...inp("technologies")} /></Field><Field label="Reference website URL" error={err("reference_url")}><input {...inp("reference_url", "url")} placeholder="https://" /></Field></div>
            <div><span className="label">Attachments (up to 5 files, 10 MB each)</span>
              <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-sm dark:border-slate-700"><Upload className="h-4 w-4" aria-hidden />Choose files (PDF, images, Office, ZIP)
                <input type="file" multiple className="sr-only" onChange={(e) => { setFiles((f) => [...f, ...Array.from(e.target.files ?? [])].slice(0, 6)); e.target.value = ""; }} /></label>
              {err("files") && <p className="mt-1 text-xs text-red-600" role="alert">{err("files")}</p>}
              <ul className="mt-2 space-y-1 text-sm">{files.map((f, i) => <li key={i} className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-1.5 dark:bg-slate-800">{f.name}<button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button></li>)}</ul></div></div>}
          {step === 3 && <div className="grid gap-4 sm:grid-cols-2"><h2 className="text-lg font-semibold sm:col-span-2">Budget and timeline</h2>
            <Field label="Estimated budget" required error={err("budget")}><select className="input" value={form.budget} onChange={(e) => set("budget", e.target.value)}><option value="">Select…</option>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></Field>
            <Field label="Preferred deadline"><input {...inp("deadline", "date")} min={new Date().toISOString().slice(0, 10)} /></Field>
            <Field label="Project priority"><select className="input" value={form.priority} onChange={(e) => set("priority", e.target.value)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></Field></div>}
          {step === 4 && <div><h2 className="mb-3 text-lg font-semibold">Review your brief</h2>
            <dl className="divide-y divide-slate-200 text-sm dark:divide-slate-800">{(Object.keys(LABELS) as (keyof Form)[]).filter((k) => form[k]).map((k) => <div key={k} className="grid gap-1 py-2 sm:grid-cols-[150px_1fr_auto]"><dt className="muted">{LABELS[k]}</dt><dd className="whitespace-pre-wrap break-words">{String(form[k])}</dd>
              <button type="button" className="text-left text-xs font-semibold text-indigo-600" onClick={() => setStep(k === "category" ? 1 : ["title", "description", "features", "technologies", "reference_url"].includes(k) ? 2 : ["budget", "deadline", "priority"].includes(k) ? 3 : 0)}>Edit</button></div>)}
              {files.length > 0 && <div className="grid gap-1 py-2 sm:grid-cols-[150px_1fr_auto]"><dt className="muted">Attachments</dt><dd>{files.map((f) => f.name).join(", ")}</dd><button type="button" className="text-left text-xs font-semibold text-indigo-600" onClick={() => setStep(2)}>Edit</button></div>}</dl>
            <label className="mt-4 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
              <span>I agree to the <Link to="/privacy" target="_blank" className="font-semibold underline">privacy policy</Link> and consent to being contacted about this request.</span></label>
            {err("consent") && <p className="mt-1 text-xs text-red-600" role="alert">{err("consent")}</p>}</div>}
          <div className="mt-8 flex justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            <Button type="button" variant="ghost" disabled={step === 0 || busy} onClick={() => { setErrors({}); setStep(step - 1); }}>← Back</Button>
            <Button type="submit" variant="primary" loading={busy}>{step === 4 ? "Submit request" : "Continue →"}</Button></div>
        </form>
        <aside className="space-y-4"><div className="card"><p className="text-xs muted">STEP {step + 1} OF 5</p><p className="font-semibold">{STEPS[step]}</p>
          <div className="my-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={bar} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all" style={{ width: `${bar}%` }} /></div>
          <ul className="space-y-1 text-xs muted"><li>✓ Draft saved in this browser</li><li>✓ No payment required to enquire</li><li>✓ Replies within one business day</li></ul></div>
          <div className="card text-xs muted"><b className="text-slate-900 dark:text-slate-100">Tip:</b> attach an existing spreadsheet, a competitor link or a rough wireframe. It usually saves a full round of questions.</div></aside>
      </div>
    </div>
  );
}
