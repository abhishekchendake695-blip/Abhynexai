import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth, useToast } from "../contexts/AppContext";
import { api, patch, post, supabase, useLoad } from "../services/api";
import { Badge, Button, EmptyState, ErrorBox, Field, Seo, Skeleton, StatusBadge, cx, fmtDate, inr } from "../components/ui";
import type { ClientRow, Doc, Message, Payment, Project } from "../types";

interface Overview { client: ClientRow; projects: Project[]; quotations: Doc[]; invoices: Doc[]; payments: Payment[] }
const TABS = ["Projects", "Quotations", "Invoices", "Payments", "Messages", "Settings"] as const;
type Tab = (typeof TABS)[number];

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void } } }
const loadCheckout = () => new Promise<boolean>((ok) => {
  if (window.Razorpay) return ok(true);
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => ok(true); s.onerror = () => ok(false);
  document.body.appendChild(s);
});

export default function ClientDashboard() {
  const { user, signOut } = useAuth();
  const { data, loading, error, reload } = useLoad(() => api<Overview>("/client/overview"));
  const [tab, setTab] = useState<Tab>("Projects");
  return (
    <div className="container-x py-10"><Seo title="Client dashboard" description="Your projects, invoices and messages." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Hello, {data?.client.full_name ?? user?.email}</h1><p className="text-sm muted">Your projects, quotations, invoices and messages.</p></div><Button onClick={signOut}>Sign out</Button></div>
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium", tab === t ? "border-indigo-600 text-indigo-700 dark:text-indigo-300" : "border-transparent muted")}>{t}</button>)}</div>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && <div className="space-y-3"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>}
      {data && (<>
        {tab === "Projects" && <Projects list={data.projects} />}
        {tab === "Quotations" && <Docs list={data.quotations} kind="quotation" />}
        {tab === "Invoices" && <Invoices list={data.invoices} reload={reload} />}
        {tab === "Payments" && <PaymentList list={data.payments} />}
        {tab === "Messages" && <Messages projects={data.projects} />}
        {tab === "Settings" && <Settings client={data.client} reload={reload} />}
      </>)}
    </div>
  );
}

function Projects({ list }: { list: Project[] }) {
  if (!list.length) return <EmptyState title="No projects yet" hint="When we start your project it appears here with milestones, files and updates." />;
  return <div className="space-y-5">{list.map((p) => (
    <div key={p.id} className="card"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-mono text-xs muted">{p.reference}</p><h2 className="text-lg font-semibold">{p.title}</h2></div><StatusBadge status={p.status} /></div>
      <div className="mt-3 flex justify-between text-xs muted"><span>Deadline: {fmtDate(p.deadline)}</span><b>{p.progress}%</b></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500" style={{ width: `${p.progress}%` }} /></div>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <div><h3 className="mb-2 text-sm font-semibold">Milestones</h3>{p.project_milestones.length ? <ul className="space-y-1.5 text-sm">{p.project_milestones.map((m) => <li key={m.id} className="flex justify-between gap-2"><span>{m.title}</span><StatusBadge status={m.status} /></li>)}</ul> : <p className="text-sm muted">None yet.</p>}</div>
        <div><h3 className="mb-2 text-sm font-semibold">Latest updates</h3>{p.project_updates.length ? <ul className="space-y-2 text-sm">{[...p.project_updates].reverse().slice(0, 4).map((u) => <li key={u.id}><span className="text-xs muted">{fmtDate(u.created_at)}</span><p>{u.body}</p></li>)}</ul> : <p className="text-sm muted">No updates yet.</p>}</div>
        <div><h3 className="mb-2 text-sm font-semibold">Files</h3>{p.project_files.length ? <ul className="space-y-1.5 text-sm">{p.project_files.map((f) => <li key={f.id}>{f.url ? <a className="text-indigo-600 underline" href={f.url} target="_blank" rel="noreferrer">{f.file_name}</a> : f.file_name}</li>)}</ul> : <p className="text-sm muted">No files yet.</p>}</div>
      </div></div>))}</div>;
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[560px]"><thead className="border-b border-slate-200 dark:border-slate-800"><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{children}</tbody></table></div>;
}

function Docs({ list, kind }: { list: Doc[]; kind: string }) {
  if (!list.length) return <EmptyState title={`No ${kind}s yet`} />;
  return <Table head={["Reference", "Date", "Total", "Status"]}>{list.map((d) => <tr key={d.id}><td className="td font-mono">{d.reference ?? d.number}</td><td className="td">{fmtDate(d.created_at)}</td><td className="td">{inr(d.total)}</td><td className="td"><StatusBadge status={d.status} /></td></tr>)}</Table>;
}

function Invoices({ list, reload }: { list: Doc[]; reload: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  async function pay(inv: Doc) {
    setBusy(inv.id);
    try {
      const o = await post<{ orderId: string; amount: number; currency: string; keyId: string; invoiceNumber: string }>(`/client/invoices/${inv.id}/pay`, {});
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Could not load the payment window. Check your connection.");
      new window.Razorpay({
        key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.orderId, name: "Abhynex", description: `Invoice ${o.invoiceNumber}`,
        handler: async (r: Record<string, string>) => {
          try { const v = await post<{ status: string; message?: string }>("/client/payments/verify", r); toast(v.status === "paid" ? "Payment received. Thank you!" : v.message ?? "Payment is being confirmed.", "success"); }
          catch (e) { toast((e as Error).message, "error"); } finally { reload(); }
        },
        modal: { ondismiss: () => setBusy("") },
      }).open();
    } catch (e) { toast((e as Error).message, "error"); setBusy(""); }
  }
  if (!list.length) return <EmptyState title="No invoices yet" />;
  return <Table head={["Invoice", "Due", "Total", "Status", ""]}>{list.map((d) => <tr key={d.id}><td className="td font-mono">{d.number}</td><td className="td">{fmtDate(d.due_date)}</td><td className="td">{inr(d.total)}</td><td className="td"><StatusBadge status={d.status} /></td>
    <td className="td text-right">{["sent", "overdue"].includes(d.status) && <Button size="sm" variant="primary" loading={busy === d.id} onClick={() => pay(d)}>Pay online</Button>}</td></tr>)}</Table>;
}

const PaymentList = ({ list }: { list: Payment[] }) => !list.length ? <EmptyState title="No payments yet" /> :
  <Table head={["Date", "Invoice", "Amount", "Method", "Status"]}>{list.map((p) => <tr key={p.id}><td className="td">{fmtDate(p.created_at)}</td><td className="td font-mono">{p.invoices?.number}</td><td className="td">{inr(p.amount)}</td><td className="td">{p.provider.replace("_", " ")}</td><td className="td"><StatusBadge status={p.status} /></td></tr>)}</Table>;

function Messages({ projects }: { projects: Project[] }) {
  const { user } = useAuth();
  const toast = useToast();
  const [pid, setPid] = useState("");
  const { data, loading, reload } = useLoad(() => api<{ messages: Message[] }>(`/client/messages${pid ? `?projectId=${pid}` : ""}`), [pid]);
  const [body, setBody] = useState(""), [busy, setBusy] = useState(false);
  async function send(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { await post("/client/messages", { projectId: pid || null, body }); setBody(""); reload(); } catch (x) { toast((x as Error).message, "error"); } finally { setBusy(false); }
  }
  return (
    <div className="card max-w-2xl"><Field label="Conversation"><select className="input" value={pid} onChange={(e) => setPid(e.target.value)}><option value="">General support request</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.reference} · {p.title}</option>)}</select></Field>
      <div className="my-4 max-h-96 space-y-2 overflow-y-auto" aria-live="polite">{loading ? <Skeleton className="h-16" /> : data?.messages.length ? data.messages.map((m) => <div key={m.id} className={cx("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", m.sender_id === user?.id ? "ml-auto bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800")}>{m.body}<span className="mt-1 block text-[10px] opacity-70">{fmtDate(m.created_at)}</span></div>) : <p className="text-sm muted">No messages yet. Write the first one below.</p>}</div>
      <form onSubmit={send} className="flex gap-2"><input className="input !mt-0" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message…" required maxLength={4000} aria-label="Message" /><Button type="submit" variant="primary" loading={busy}>Send</Button></form></div>
  );
}

function Settings({ client, reload }: { client: ClientRow; reload: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ full_name: client.full_name, phone: client.phone ?? "", country: client.country ?? "", company: client.company ?? "" });
  const [pw, setPw] = useState("");
  useEffect(() => setF({ full_name: client.full_name, phone: client.phone ?? "", country: client.country ?? "", company: client.company ?? "" }), [client]);
  async function save(e: FormEvent) { e.preventDefault(); try { await patch("/client/profile", f); toast("Profile saved.", "success"); reload(); } catch (x) { toast((x as Error).message, "error"); } }
  async function changePw(e: FormEvent) { e.preventDefault(); const { error } = await supabase.auth.updateUser({ password: pw }); setPw(""); toast(error ? error.message : "Password updated.", error ? "error" : "success"); }
  return (
    <div className="grid max-w-3xl gap-6 md:grid-cols-2">
      <form onSubmit={save} className="card space-y-4"><h2 className="font-semibold">Profile</h2><Field label="Full name" required><input className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required minLength={2} /></Field>
        <Field label="Email" hint="Email cannot be changed here."><input className="input" value={client.email} disabled /></Field>
        <Field label="Mobile"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Country"><input className="input" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
        <Field label="Company"><input className="input" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field><Button type="submit" variant="primary">Save profile</Button></form>
      <form onSubmit={changePw} className="card space-y-4 self-start"><h2 className="font-semibold">Password</h2><Field label="New password" required hint="At least 8 characters."><input className="input" type="password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="new-password" /></Field><Button type="submit">Update password</Button>
        <p className="text-xs muted">Need something else? <Link className="underline" to="/contact">Contact us</Link>. <Badge tone="slate">Support</Badge></p></form>
    </div>
  );
}
