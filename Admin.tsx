import { useState, type FormEvent, type ReactNode } from "react";
import { useAuth, useToast } from "../contexts/AppContext";
import { api, del, patch, post, put, supabase, useLoad } from "../services/api";
import { Badge, Button, EmptyState, ErrorBox, Field, Seo, Skeleton, StatusBadge, cx, fmtDate, inr } from "../components/ui";
import type { ClientRow, Doc, Inquiry, LineItem, Message, Payment, Project, Stats } from "../types";

const TABS = ["Overview", "Inquiries", "Clients", "Projects", "Finance", "Messages", "Content", "Settings"] as const;
type Tab = (typeof TABS)[number];
const list = <T,>(table: string) => api<T[]>(`/admin/list/${table}`);

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>("Overview");
  return (
    <div className="container-x py-10"><Seo title="Admin dashboard" description="Manage inquiries, clients, projects and finances." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Admin dashboard</h1><p className="text-sm muted">{user?.email}</p></div><Button onClick={signOut}>Sign out</Button></div>
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium", tab === t ? "border-indigo-600 text-indigo-700 dark:text-indigo-300" : "border-transparent muted")}>{t}</button>)}</div>
      {tab === "Overview" && <Overview />}{tab === "Inquiries" && <Inquiries />}{tab === "Clients" && <Clients />}{tab === "Projects" && <Projects />}
      {tab === "Finance" && <Finance />}{tab === "Messages" && <Conversations />}{tab === "Content" && <Content />}{tab === "Settings" && <Settings />}
    </div>
  );
}

const Table = ({ head, children }: { head: string[]; children: ReactNode }) => <div className="card overflow-x-auto !p-0"><table className="w-full min-w-[640px]"><thead className="border-b border-slate-200 dark:border-slate-800"><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{children}</tbody></table></div>;
const Loading = ({ error, reload }: { error: string; reload: () => void }) => error ? <ErrorBox message={error} onRetry={reload} /> : <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>;
const Panel = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => <div className="card mt-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{title}</h2><Button size="sm" variant="ghost" onClick={onClose}>Close</Button></div>{children}</div>;
const Select = ({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: string[]; label: string }) => <Field label={label}><select className="input" value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}</select></Field>;

/* ---------- overview ---------- */
function Overview() {
  const { data, error, reload } = useLoad(() => api<Stats>("/admin/stats"));
  if (!data) return <Loading error={error} reload={reload} />;
  const cards: [string, string | number][] = [["Total clients", data.clients], ["Total inquiries", data.inquiries], ["New requests", data.newRequests], ["Active projects", data.active], ["Completed projects", data.completed], ["Pending payments", inr(data.pendingPayments)], ["Revenue (6 months)", inr(data.revenueTotal)]];
  const max = Math.max(1, ...data.revenueByMonth.map((m) => m.amount));
  return (
    <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([a, b]) => <div key={a} className="card !p-4"><p className="text-xs muted">{a}</p><p className="mt-1 font-display text-2xl font-bold">{b}</p></div>)}</div>
      <div className="card"><h2 className="mb-4 font-semibold">Revenue by month</h2><div className="flex h-40 items-end gap-3">{data.revenueByMonth.map((m) => <div key={m.month} className="flex flex-1 flex-col items-center gap-1"><span className="text-[10px] muted">{m.amount ? inr(m.amount) : ""}</span><div className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-sky-500" style={{ height: `${(m.amount / max) * 100}%`, minHeight: 4 }} /><span className="text-xs muted">{m.month.slice(5)}/{m.month.slice(2, 4)}</span></div>)}</div></div>
      <div className="card flex flex-wrap gap-3 text-sm"><span>Email:</span><Badge tone={data.integrations.email ? "green" : "amber"}>{data.integrations.email ? "configured" : "not configured"}</Badge><span>Online payments:</span><Badge tone={data.integrations.payments ? "green" : "amber"}>{data.integrations.payments ? "configured" : "not configured"}</Badge></div></div>
  );
}

/* ---------- inquiries ---------- */
function Inquiries() {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => list<Inquiry>("project_inquiries"));
  const [open, setOpen] = useState<Inquiry | null>(null), [q, setQ] = useState(""), [st, setSt] = useState("");
  if (!data) return <Loading error={error} reload={reload} />;
  const rows = data.filter((i) => (!st || i.status === st) && `${i.reference} ${i.full_name} ${i.email} ${i.title}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div><div className="mb-4 flex flex-wrap gap-3"><input className="input !mt-0 max-w-xs" placeholder="Search inquiries…" aria-label="Search inquiries" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="input !mt-0 max-w-[180px]" aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{["new", "reviewing", "accepted", "rejected", "converted"].map((s) => <option key={s}>{s}</option>)}</select></div>
      {!rows.length ? <EmptyState title="No inquiries found" /> : <Table head={["Reference", "Client", "Project", "Budget", "Status", "Date"]}>{rows.map((i) => <tr key={i.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => setOpen(i)}><td className="td font-mono text-xs">{i.reference}</td><td className="td">{i.full_name}<br /><span className="text-xs muted">{i.email}</span></td><td className="td">{i.title}</td><td className="td">{i.budget}</td><td className="td"><StatusBadge status={i.status} /></td><td className="td">{fmtDate(i.created_at)}</td></tr>)}</Table>}
      {open && <InquiryPanel key={open.id} id={open.id} onClose={() => setOpen(null)} onChanged={() => { reload(); toast("Saved.", "success"); }} />}</div>
  );
}
function InquiryPanel({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api<Inquiry>(`/admin/inquiries/${id}`), [id]);
  const [status, setStatus] = useState(""), [notes, setNotes] = useState<string | null>(null);
  if (!data) return <Panel title="Inquiry" onClose={onClose}><Loading error={error} reload={reload} /></Panel>;
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); onChanged(); reload(); } catch (e) { toast((e as Error).message, "error"); } };
  const rows: [string, string | null][] = [["Phone", data.phone], ["Country", data.country], ["Company", data.company], ["Category", data.category], ["Budget", data.budget], ["Deadline", data.deadline], ["Priority", data.priority], ["Features", data.features], ["Technologies", data.technologies], ["Reference URL", data.reference_url]];
  return (
    <Panel title={`${data.reference} · ${data.title}`} onClose={onClose}>
      <p className="whitespace-pre-wrap text-sm">{data.description}</p>
      <dl className="my-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-28 shrink-0 muted">{k}</dt><dd className="break-words">{v}</dd></div>)}</dl>
      {!!data.inquiry_attachments?.length && <p className="mb-4 text-sm">Attachments: {data.inquiry_attachments.map((a) => <a key={a.id} className="mr-3 text-indigo-600 underline" href={a.url} target="_blank" rel="noreferrer">{a.file_name}</a>)}</p>}
      <div className="grid gap-4 md:grid-cols-2"><Select label="Status" value={status || data.status} onChange={setStatus} options={["new", "reviewing", "accepted", "rejected", "converted"]} />
        <Field label="Internal notes (never shown to the client)"><textarea className="input" rows={3} value={notes ?? data.internal_notes ?? ""} onChange={(e) => setNotes(e.target.value)} /></Field></div>
      <div className="mt-4 flex flex-wrap gap-2"><Button variant="primary" onClick={() => run(() => patch(`/admin/inquiries/${id}`, { status: status || data.status, internal_notes: notes ?? data.internal_notes ?? "" }))}>Save changes</Button>
        {data.status !== "converted" && <Button onClick={() => run(() => post(`/admin/inquiries/${id}/convert`, {}))}>Convert to project</Button>}
        <a className="btn" href={`mailto:${data.email}?subject=${encodeURIComponent(`Re: ${data.reference}`)}`}>Email client</a></div>
    </Panel>
  );
}

/* ---------- clients ---------- */
function Clients() {
  const { data, error, reload } = useLoad(() => list<ClientRow>("clients"));
  const [q, setQ] = useState(""), [open, setOpen] = useState("");
  if (!data) return <Loading error={error} reload={reload} />;
  const rows = data.filter((c) => `${c.full_name} ${c.email} ${c.company ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return <div><input className="input !mt-0 mb-4 max-w-xs" placeholder="Search clients…" aria-label="Search clients" value={q} onChange={(e) => setQ(e.target.value)} />
    {!rows.length ? <EmptyState title="No clients found" /> : <Table head={["Name", "Email", "Phone", "Country", "Company", "Joined"]}>{rows.map((c) => <tr key={c.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => setOpen(c.id)}><td className="td font-medium">{c.full_name}</td><td className="td">{c.email}</td><td className="td">{c.phone}</td><td className="td">{c.country}</td><td className="td">{c.company}</td><td className="td">{fmtDate(c.created_at)}</td></tr>)}</Table>}
    {open && <ClientPanel key={open} id={open} onClose={() => setOpen("")} onSaved={reload} />}</div>;
}
function ClientPanel({ id, onClose, onSaved }: { id: string; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api<{ client: ClientRow; inquiries: Inquiry[]; projects: Project[]; invoices: Doc[] }>(`/admin/clients/${id}`), [id]);
  const [f, setF] = useState<Partial<ClientRow> | null>(null);
  if (!data) return <Panel title="Client" onClose={onClose}><Loading error={error} reload={reload} /></Panel>;
  const v = { full_name: data.client.full_name, phone: data.client.phone ?? "", country: data.client.country ?? "", company: data.client.company ?? "", ...f };
  async function save(e: FormEvent) { e.preventDefault(); try { await patch(`/admin/clients/${id}`, v); toast("Client saved.", "success"); onSaved(); reload(); } catch (x) { toast((x as Error).message, "error"); } }
  return <Panel title={data.client.email} onClose={onClose}>
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">{(["full_name", "phone", "country", "company"] as const).map((k) => <Field key={k} label={k.replace("_", " ")}><input className="input" value={v[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}<div><Button type="submit" variant="primary">Save</Button></div></form>
    <div className="mt-5 grid gap-4 text-sm md:grid-cols-3">
      <div><h3 className="mb-1 font-semibold">Inquiries</h3>{data.inquiries.map((i) => <p key={i.id}>{i.reference} <StatusBadge status={i.status} /></p>)}{!data.inquiries.length && <p className="muted">None</p>}</div>
      <div><h3 className="mb-1 font-semibold">Projects</h3>{data.projects.map((p) => <p key={p.id}>{p.title} <StatusBadge status={p.status} /></p>)}{!data.projects.length && <p className="muted">None</p>}</div>
      <div><h3 className="mb-1 font-semibold">Invoices</h3>{data.invoices.map((i) => <p key={i.id}>{i.number} · {inr(i.total)} <StatusBadge status={i.status} /></p>)}{!data.invoices.length && <p className="muted">None</p>}</div></div></Panel>;
}

/* ---------- projects ---------- */
function Projects() {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => list<Project>("projects"));
  const clients = useLoad(() => list<ClientRow>("clients"));
  const [open, setOpen] = useState(""), [nf, setNf] = useState({ client_id: "", title: "", deadline: "" });
  if (!data) return <Loading error={error} reload={reload} />;
  async function create(e: FormEvent) { e.preventDefault(); try { const p = await post<Project>("/admin/projects", nf); setNf({ client_id: "", title: "", deadline: "" }); reload(); setOpen(p.id); } catch (x) { toast((x as Error).message, "error"); } }
  return <div>
    <form onSubmit={create} className="card mb-5 grid items-end gap-3 md:grid-cols-4"><Field label="Client" required><select className="input" required value={nf.client_id} onChange={(e) => setNf({ ...nf, client_id: e.target.value })}><option value="">Select…</option>{clients.data?.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>)}</select></Field>
      <Field label="Project title" required><input className="input" required minLength={3} value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} /></Field><Field label="Deadline"><input className="input" type="date" value={nf.deadline} onChange={(e) => setNf({ ...nf, deadline: e.target.value })} /></Field><Button type="submit" variant="primary">Create project</Button></form>
    {!data.length ? <EmptyState title="No projects yet" hint="Convert an inquiry or create one above." /> : <Table head={["Reference", "Title", "Status", "Progress", "Deadline"]}>{data.map((p) => <tr key={p.id} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => setOpen(p.id)}><td className="td font-mono text-xs">{p.reference}</td><td className="td">{p.title}</td><td className="td"><StatusBadge status={p.status} /></td><td className="td">{p.progress}%</td><td className="td">{fmtDate(p.deadline)}</td></tr>)}</Table>}
    {open && <ProjectPanel key={open} id={open} onClose={() => setOpen("")} onChanged={reload} />}</div>;
}
function ProjectPanel({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data: p, error, reload } = useLoad(() => api<Project>(`/admin/projects/${id}`), [id]);
  const [st, setSt] = useState(""), [pr, setPr] = useState<number | null>(null), [ms, setMs] = useState({ title: "", due_date: "", amount: "" }), [upd, setUpd] = useState("");
  if (!p) return <Panel title="Project" onClose={onClose}><Loading error={error} reload={reload} /></Panel>;
  const run = async (fn: () => Promise<unknown>, ok = "Saved.") => { try { await fn(); toast(ok, "success"); reload(); onChanged(); } catch (e) { toast((e as Error).message, "error"); } };
  return <Panel title={`${p.reference} · ${p.title}`} onClose={onClose}>
    <div className="grid items-end gap-4 md:grid-cols-3"><Select label="Status" value={st || p.status} onChange={setSt} options={["planning", "in_progress", "review", "completed", "on_hold"]} />
      <Field label={`Progress: ${pr ?? p.progress}%`}><input type="range" min={0} max={100} className="mt-3 w-full" value={pr ?? p.progress} onChange={(e) => setPr(Number(e.target.value))} /></Field>
      <Button variant="primary" onClick={() => run(() => patch(`/admin/projects/${id}`, { status: st || p.status, progress: pr ?? p.progress }))}>Save & notify client</Button></div>
    <div className="mt-6 grid gap-6 md:grid-cols-2"><div><h3 className="mb-2 font-semibold">Milestones</h3>
      <ul className="space-y-2 text-sm">{p.project_milestones.map((m) => <li key={m.id} className="flex items-center justify-between gap-2"><span>{m.title} <span className="muted">{fmtDate(m.due_date)}</span></span>
        <select aria-label={`Status of ${m.title}`} className="input !mt-0 !w-auto !py-1" value={m.status} onChange={(e) => run(() => patch(`/admin/milestones/${m.id}`, { status: e.target.value }))}>{["pending", "in_progress", "done"].map((s) => <option key={s}>{s}</option>)}</select></li>)}</ul>
      <form className="mt-3 grid grid-cols-[1fr_auto] gap-2" onSubmit={(e) => { e.preventDefault(); run(() => post(`/admin/projects/${id}/milestones`, { title: ms.title, due_date: ms.due_date, amount: ms.amount || undefined }).then(() => setMs({ title: "", due_date: "", amount: "" }))); }}>
        <input className="input !mt-0" placeholder="New milestone" aria-label="Milestone title" required value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} /><Button type="submit">Add</Button>
        <input className="input !mt-0" type="date" aria-label="Due date" value={ms.due_date} onChange={(e) => setMs({ ...ms, due_date: e.target.value })} /><input className="input !mt-0" type="number" min={0} placeholder="₹ amount" aria-label="Amount" value={ms.amount} onChange={(e) => setMs({ ...ms, amount: e.target.value })} /></form></div>
      <div><h3 className="mb-2 font-semibold">Post an update (emails the client)</h3>
        <form onSubmit={(e) => { e.preventDefault(); run(() => post(`/admin/projects/${id}/updates`, { body: upd }).then(() => setUpd("")), "Update sent."); }}><textarea className="input !mt-0" rows={3} required value={upd} onChange={(e) => setUpd(e.target.value)} aria-label="Update" /><Button className="mt-2" type="submit">Post update</Button></form>
        <h3 className="mb-2 mt-5 font-semibold">Deliverables</h3>
        <ul className="mb-2 space-y-1 text-sm">{p.project_files.map((f) => <li key={f.id}><a className="text-indigo-600 underline" href={f.url} target="_blank" rel="noreferrer">{f.file_name}</a></li>)}</ul>
        <input type="file" aria-label="Upload deliverable" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; const fd = new FormData(); fd.append("file", file); run(() => api(`/admin/projects/${id}/files`, { method: "POST", body: fd }), "File uploaded."); e.target.value = ""; }} /></div></div>
  </Panel>;
}

/* ---------- finance ---------- */
function Finance() {
  const toast = useToast();
  const clients = useLoad(() => list<ClientRow>("clients"));
  const quotes = useLoad(() => list<Doc>("quotations"));
  const invoices = useLoad(() => list<Doc>("invoices"));
  const payments = useLoad(() => list<Payment>("payments"));
  const [kind, setKind] = useState<"invoice" | "quotation">("invoice");
  const [f, setF] = useState({ client_id: "", tax_percent: "18", due_date: "", send: true });
  const [items, setItems] = useState<LineItem[]>([{ description: "", qty: 1, unit_price: 0 }]);
  const total = items.reduce((s, i) => s + i.qty * i.unit_price, 0) * (1 + Number(f.tax_percent || 0) / 100);
  const name = (id: string) => clients.data?.find((c) => c.id === id)?.full_name ?? "—";
  const refresh = () => { quotes.reload(); invoices.reload(); payments.reload(); };
  async function create(e: FormEvent) {
    e.preventDefault();
    try { await post(`/admin/${kind}s`, { ...f, items }); toast(`${kind} created.`, "success"); setItems([{ description: "", qty: 1, unit_price: 0 }]); refresh(); } catch (x) { toast((x as Error).message, "error"); }
  }
  const setItem = (i: number, k: keyof LineItem, v: string) => setItems(items.map((it, j) => (j === i ? { ...it, [k]: k === "description" ? v : Number(v) } : it)));
  async function record(inv: Doc) {
    const amount = prompt(`Amount received for ${inv.number} (total ${inr(inv.total)})`, String(inv.total));
    if (!amount) return;
    try { const r = await post<{ settled: boolean; balance: number }>(`/admin/invoices/${inv.id}/payments`, { amount: Number(amount), provider: "bank_transfer" }); toast(r.settled ? "Invoice paid." : `Recorded. Balance ${inr(r.balance)}.`, "success"); refresh(); } catch (x) { toast((x as Error).message, "error"); }
  }
  const setStatus = (path: string, status: string) => patch(path, { status }).then(refresh).catch((x: Error) => toast(x.message, "error"));
  return <div className="space-y-8">
    <form onSubmit={create} className="card space-y-4"><div className="flex flex-wrap gap-3"><h2 className="font-semibold">Create</h2>{(["invoice", "quotation"] as const).map((k) => <label key={k} className="flex items-center gap-1.5 text-sm"><input type="radio" checked={kind === k} onChange={() => setKind(k)} />{k}</label>)}</div>
      <div className="grid gap-3 md:grid-cols-4"><Field label="Client" required><select className="input" required value={f.client_id} onChange={(e) => setF({ ...f, client_id: e.target.value })}><option value="">Select…</option>{clients.data?.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></Field>
        <Field label="Tax %"><input className="input" type="number" min={0} max={40} value={f.tax_percent} onChange={(e) => setF({ ...f, tax_percent: e.target.value })} /></Field><Field label={kind === "invoice" ? "Due date" : "Valid until"}><input className="input" type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /></Field>
        <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={f.send} onChange={(e) => setF({ ...f, send: e.target.checked })} />Send to client now</label></div>
      {items.map((it, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_90px_130px_auto]"><input className="input !mt-0" placeholder="Description" aria-label="Description" required value={it.description} onChange={(e) => setItem(i, "description", e.target.value)} /><input className="input !mt-0" type="number" min={1} aria-label="Quantity" value={it.qty} onChange={(e) => setItem(i, "qty", e.target.value)} /><input className="input !mt-0" type="number" min={0} aria-label="Unit price" value={it.unit_price} onChange={(e) => setItem(i, "unit_price", e.target.value)} /><Button type="button" variant="ghost" disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove</Button></div>)}
      <div className="flex flex-wrap items-center justify-between gap-3"><Button type="button" onClick={() => setItems([...items, { description: "", qty: 1, unit_price: 0 }])}>Add line</Button><p className="text-sm">Total incl. tax: <b>{inr(Math.round(total * 100) / 100)}</b></p><Button type="submit" variant="primary">Create {kind}</Button></div></form>
    <section><h2 className="mb-3 font-semibold">Invoices</h2>{invoices.data?.length ? <Table head={["Number", "Client", "Total", "Status", ""]}>{invoices.data.map((d) => <tr key={d.id}><td className="td font-mono text-xs">{d.number}</td><td className="td">{name(d.client_id)}</td><td className="td">{inr(d.total)}</td><td className="td"><StatusBadge status={d.status} /></td>
      <td className="td space-x-2 text-right">{d.status === "draft" && <Button size="sm" onClick={() => setStatus(`/admin/invoices/${d.id}`, "sent")}>Send</Button>}{["sent", "overdue"].includes(d.status) && <><Button size="sm" onClick={() => record(d)}>Record payment</Button><Button size="sm" variant="ghost" onClick={() => setStatus(`/admin/invoices/${d.id}`, "overdue")}>Mark overdue</Button></>}{d.status !== "paid" && d.status !== "void" && <Button size="sm" variant="ghost" onClick={() => setStatus(`/admin/invoices/${d.id}`, "void")}>Void</Button>}</td></tr>)}</Table> : <EmptyState title="No invoices yet" />}</section>
    <section><h2 className="mb-3 font-semibold">Quotations</h2>{quotes.data?.length ? <Table head={["Reference", "Client", "Total", "Status", ""]}>{quotes.data.map((d) => <tr key={d.id}><td className="td font-mono text-xs">{d.reference}</td><td className="td">{name(d.client_id)}</td><td className="td">{inr(d.total)}</td><td className="td"><StatusBadge status={d.status} /></td>
      <td className="td"><select aria-label="Quotation status" className="input !mt-0 !w-auto !py-1" value={d.status} onChange={(e) => setStatus(`/admin/quotations/${d.id}`, e.target.value)}>{["draft", "sent", "accepted", "rejected"].map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</Table> : <EmptyState title="No quotations yet" />}</section>
    <section><h2 className="mb-3 font-semibold">Transactions</h2>{payments.data?.length ? <Table head={["Date", "Amount", "Method", "Status", "Razorpay payment"]}>{payments.data.map((p: Payment & { razorpay_payment_id?: string }) => <tr key={p.id}><td className="td">{fmtDate(p.created_at)}</td><td className="td">{inr(p.amount)}</td><td className="td">{p.provider.replace("_", " ")}</td><td className="td"><StatusBadge status={p.status} /></td><td className="td font-mono text-xs">{p.razorpay_payment_id ?? "—"}</td></tr>)}</Table> : <EmptyState title="No transactions yet" />}</section></div>;
}

/* ---------- messages ---------- */
interface Conv { id: string; subject: string; clients: { full_name: string } | null; projects: { title: string } | null }
function Conversations() {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api<Conv[]>("/admin/conversations"));
  const [open, setOpen] = useState(""), [body, setBody] = useState("");
  const msgs = useLoad(() => (open ? api<Message[]>(`/admin/conversations/${open}/messages`) : Promise.resolve([])), [open]);
  if (!data) return <Loading error={error} reload={reload} />;
  async function send(e: FormEvent) { e.preventDefault(); try { await post(`/admin/conversations/${open}/messages`, { body }); setBody(""); msgs.reload(); } catch (x) { toast((x as Error).message, "error"); } }
  if (!data.length) return <EmptyState title="No conversations yet" hint="Client messages appear here." />;
  return <div className="grid gap-5 md:grid-cols-[280px_1fr]"><ul className="card space-y-1 !p-2">{data.map((c) => <li key={c.id}><button onClick={() => setOpen(c.id)} className={cx("w-full rounded-lg px-3 py-2 text-left text-sm", open === c.id ? "bg-indigo-50 dark:bg-indigo-950" : "hover:bg-slate-100 dark:hover:bg-slate-800")}><b>{c.clients?.full_name}</b><br /><span className="text-xs muted">{c.projects?.title ?? c.subject}</span></button></li>)}</ul>
    <div className="card">{!open ? <p className="text-sm muted">Select a conversation.</p> : <><div className="mb-4 max-h-96 space-y-2 overflow-y-auto">{msgs.data?.map((m) => <div key={m.id} className="rounded-xl bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">{m.body}<span className="block text-[10px] muted">{fmtDate(m.created_at)}</span></div>)}</div>
      <form onSubmit={send} className="flex gap-2"><input className="input !mt-0" required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Reply…" aria-label="Reply" /><Button type="submit" variant="primary">Send</Button></form></>}</div></div>;
}

/* ---------- website content ---------- */
type FieldDef = [key: string, label: string, kind?: "text" | "area" | "number" | "bool" | "lines" | "csv"];
const CONTENT: Record<string, { label: string; fields: FieldDef[] }> = {
  services: { label: "Services", fields: [["slug", "Slug"], ["name", "Name"], ["summary", "Summary"], ["description", "Description", "area"], ["icon", "Icon (Globe, Brain, Smartphone, Building2, GraduationCap, ShoppingCart)"], ["starting_price", "Starting price", "number"], ["features", "Features (one per line)", "lines"], ["sort_order", "Sort order", "number"], ["is_active", "Active", "bool"]] },
  portfolio_projects: { label: "Portfolio", fields: [["slug", "Slug"], ["title", "Title"], ["category", "Category"], ["summary", "Summary"], ["description", "Description", "area"], ["tech", "Technologies (comma separated)", "csv"], ["year", "Year", "number"], ["live_url", "Live URL"], ["github_url", "GitHub URL"], ["is_published", "Published", "bool"]] },
  testimonials: { label: "Testimonials", fields: [["author", "Author"], ["role", "Role"], ["body", "Testimonial", "area"], ["rating", "Rating (1-5)", "number"], ["is_published", "Published", "bool"]] },
};
type Row = Record<string, unknown> & { id?: string };
function Content() {
  const toast = useToast();
  const [t, setT] = useState("services"), [edit, setEdit] = useState<Row | null>(null);
  const { data, error, reload } = useLoad(() => list<Row>(t), [t]);
  const def = CONTENT[t];
  const toForm = (r: Row) => Object.fromEntries(def.fields.map(([k, , kind]) => [k, kind === "lines" ? ((r[k] as string[]) ?? []).join("\n") : kind === "csv" ? ((r[k] as string[]) ?? []).join(", ") : r[k] ?? (kind === "bool" ? false : "")]));
  async function save(e: FormEvent) {
    e.preventDefault();
    const body: Row = { id: edit?.id };
    for (const [k, , kind] of def.fields) {
      const v = (edit as Row)[k];
      body[k] = kind === "lines" ? String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean) : kind === "csv" ? String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean) : kind === "number" ? (v === "" || v == null ? null : Number(v)) : v === "" ? null : v;
    }
    try { await put(`/admin/content/${t}`, body); toast("Saved.", "success"); setEdit(null); reload(); } catch (x) { toast((x as Error).message, "error"); }
  }
  async function remove(r: Row) { if (!confirm("Delete this item permanently?")) return; try { await del(`/admin/content/${t}/${r.id}`); reload(); } catch (x) { toast((x as Error).message, "error"); } }
  return <div><div className="mb-4 flex flex-wrap gap-2">{Object.entries(CONTENT).map(([k, v]) => <Button key={k} variant={t === k ? "primary" : "secondary"} onClick={() => { setT(k); setEdit(null); }}>{v.label}</Button>)}<Button onClick={() => setEdit(toForm({}))}>+ New</Button></div>
    {!data ? <Loading error={error} reload={reload} /> : !data.length ? <EmptyState title="Nothing here yet" /> : <Table head={["Title", "Visible", ""]}>{data.map((r) => <tr key={String(r.id)}><td className="td">{String(r.name ?? r.title ?? r.author)}</td><td className="td"><Badge tone={(r.is_active ?? r.is_published) ? "green" : "slate"}>{(r.is_active ?? r.is_published) ? "yes" : "no"}</Badge></td><td className="td space-x-2 text-right"><Button size="sm" onClick={() => setEdit({ ...toForm(r), id: r.id })}>Edit</Button><Button size="sm" variant="ghost" onClick={() => remove(r)}>Delete</Button></td></tr>)}</Table>}
    {edit && <form onSubmit={save} className="card mt-5 grid gap-3 md:grid-cols-2">{def.fields.map(([k, label, kind]) => kind === "bool" ? <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(edit[k])} onChange={(e) => setEdit({ ...edit, [k]: e.target.checked })} />{label}</label> :
      <Field key={k} label={label} className={kind === "area" || kind === "lines" ? "md:col-span-2" : ""}>{kind === "area" || kind === "lines" ? <textarea className="input" rows={kind === "lines" ? 5 : 3} value={String(edit[k] ?? "")} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /> : <input className="input" type={kind === "number" ? "number" : "text"} value={String(edit[k] ?? "")} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />}</Field>)}
      <div className="flex gap-2 md:col-span-2"><Button type="submit" variant="primary">Save</Button><Button type="button" variant="ghost" onClick={() => setEdit(null)}>Cancel</Button></div></form>}</div>;
}

/* ---------- settings ---------- */
function Settings() {
  const { user } = useAuth();
  const toast = useToast();
  const [pw, setPw] = useState("");
  const stats = useLoad(() => api<Stats>("/admin/stats"));
  const audit = useLoad(() => list<{ id: number; action: string; entity: string; created_at: string }>("audit_logs"));
  return <div className="grid gap-6 lg:grid-cols-2"><div className="space-y-6">
    <form className="card space-y-4" onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.auth.updateUser({ password: pw }); setPw(""); toast(error ? error.message : "Password updated.", error ? "error" : "success"); }}>
      <h2 className="font-semibold">Admin security</h2><p className="text-sm muted">Signed in as {user?.email}</p><Field label="New password" required hint="At least 8 characters."><input className="input" type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></Field><Button type="submit">Update password</Button></form>
    <div className="card text-sm"><h2 className="mb-2 font-semibold">Notification settings</h2><p className="muted">Email and payment providers are configured with server environment variables (see README).</p>
      <p className="mt-2">Email: <Badge tone={stats.data?.integrations.email ? "green" : "amber"}>{stats.data?.integrations.email ? "configured" : "not configured"}</Badge> Payments: <Badge tone={stats.data?.integrations.payments ? "green" : "amber"}>{stats.data?.integrations.payments ? "configured" : "not configured"}</Badge></p></div></div>
    <div className="card"><h2 className="mb-3 font-semibold">Audit log</h2><ul className="max-h-96 space-y-1.5 overflow-y-auto text-sm">{audit.data?.slice(0, 60).map((a) => <li key={a.id} className="flex justify-between gap-2"><span>{a.action} <span className="muted">({a.entity})</span></span><span className="text-xs muted">{fmtDate(a.created_at)}</span></li>)}{audit.data && !audit.data.length && <li className="muted">No activity yet.</li>}</ul></div></div>;
}
