import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../contexts/AppContext";
import { api, supabase, supabaseConfigured } from "../services/api";
import { Button, Field, SITE_EMAIL, Seo } from "../components/ui";
import type { Role } from "../types";

function Shell({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-x grid place-items-center py-16"><Seo title={title} description={intro} />
      <div className="w-full max-w-md"><div className="card"><h1 className="text-2xl font-bold">{title}</h1><p className="mb-5 mt-1 text-sm muted">{intro}</p>
        {!supabaseConfigured && <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">Supabase is not configured. Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.</p>}
        {children}</div>
        <div className="mt-4 text-center text-sm muted">{footer}<p className="mt-2">Need help? <a className="font-semibold text-indigo-600" href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a></p></div></div></div>
  );
}

const Password = ({ value, onChange, label = "Password", auto = "current-password" }: { value: string; onChange: (v: string) => void; label?: string; auto?: string }) => {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} required><div className="relative"><input className="input pr-10" type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} required minLength={8} autoComplete={auto} />
      <button type="button" className="absolute right-3 top-1/2 mt-0.5 -translate-y-1/2" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></Field>
  );
};

function useSignIn(admin: boolean) {
  const nav = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return {
    busy,
    async submit(e: FormEvent, email: string, password: string) {
      e.preventDefault(); setBusy(true);
      try {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw new Error(error.message === "Invalid login credentials" ? "Incorrect email or password." : error.message);
        const me = await api<{ role: Role }>("/me");
        if (admin && me.role !== "admin") { await supabase.auth.signOut(); throw new Error("This account is not an administrator."); }
        nav(me.role === "admin" ? "/admin" : "/client", { replace: true });
      } catch (x) { toast((x as Error).message, "error"); } finally { setBusy(false); }
    },
  };
}

export function Login() {
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const toast = useToast();
  const { busy, submit } = useSignIn(false);
  async function reset() {
    if (!email) return toast("Enter your email first, then choose “Forgot password”.", "info");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/login` });
    toast(error ? error.message : "If that email has an account, a reset link is on its way.", error ? "error" : "success");
  }
  return (
    <Shell title="Client login" intro="Track projects, milestones, quotations and invoices in one place." footer={<p>New here? <Link className="font-semibold text-indigo-600" to="/register">Create an account</Link></p>}>
      <form className="space-y-4" onSubmit={(e) => submit(e, email, pw)}>
        <Field label="Email" required><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Field>
        <Password value={pw} onChange={setPw} />
        <div className="flex justify-between text-sm"><button type="button" className="font-semibold text-indigo-600" onClick={reset}>Forgot password?</button><Link className="muted" to="/admin/login">Admin sign-in</Link></div>
        <Button type="submit" variant="primary" className="w-full" loading={busy} disabled={!supabaseConfigured}>Sign in</Button></form>
    </Shell>
  );
}

export function AdminLogin() {
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const { busy, submit } = useSignIn(true);
  return (
    <Shell title="Admin sign-in" intro="Administrator access only." footer={<Link className="font-semibold text-indigo-600" to="/login">← Client login</Link>}>
      <form className="space-y-4" onSubmit={(e) => submit(e, email, pw)}>
        <Field label="Email" required><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Field>
        <Password value={pw} onChange={setPw} />
        <Button type="submit" variant="primary" className="w-full" loading={busy} disabled={!supabaseConfigured}>Sign in</Button></form>
    </Shell>
  );
}

export function Register() {
  const [f, setF] = useState({ full_name: "", email: "", phone: "", pw: "" }), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  const nav = useNavigate();
  const toast = useToast();
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.pw, options: { data: { full_name: f.full_name.trim(), phone: f.phone.trim() }, emailRedirectTo: `${location.origin}/login` } });
    setBusy(false);
    if (error) return toast(error.message, "error");
    if (data.session) nav("/client", { replace: true }); else setSent(true);
  }
  if (sent) return <Shell title="Check your email" intro="We sent a confirmation link. Open it, then sign in." footer={<Link className="font-semibold text-indigo-600" to="/login">Go to login</Link>}><p className="text-sm muted">Didn’t get it? Check spam, or try again in a few minutes.</p></Shell>;
  return (
    <Shell title="Create your account" intro="Use the same email you used for your quote request to see it in your dashboard." footer={<p>Already registered? <Link className="font-semibold text-indigo-600" to="/login">Sign in</Link></p>}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Full name" required><input className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required minLength={2} autoComplete="name" /></Field>
        <Field label="Email" required><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoComplete="email" /></Field>
        <Field label="Mobile number"><input className="input" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></Field>
        <Password label="Password (8+ characters)" value={f.pw} onChange={(v) => setF({ ...f, pw: v })} auto="new-password" />
        <Button type="submit" variant="primary" className="w-full" loading={busy} disabled={!supabaseConfigured}>Create account</Button></form>
    </Shell>
  );
}
