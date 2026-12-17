import crypto from "node:crypto";
import multer from "multer";
import type { Request } from "express";
import { db, emailEnabled, env, razorpayEnabled } from "../config/env";
import { ah, HttpError, must } from "../middleware/auth";
import * as v from "../validators/schemas";
import { audit, esc, money, notifyClient, ref, sendMail } from "../services/integrations";

const uid = (req: Request) => req.user!.id;
const param = (req: Request, k: string) => String(req.params[k]);
const round = (n: number) => Math.round(n * 100) / 100;
export const fileUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 1 } }).single("file");

const LISTABLE = new Set(["clients", "project_inquiries", "projects", "quotations", "invoices", "payments", "services", "portfolio_projects", "testimonials", "audit_logs"]);
const CONTENT: Record<string, string[]> = {
  services: ["slug", "name", "summary", "description", "icon", "starting_price", "features", "is_active", "sort_order"],
  portfolio_projects: ["slug", "title", "category", "summary", "description", "tech", "year", "live_url", "github_url", "is_published"],
  testimonials: ["author", "role", "body", "rating", "is_published"],
};

export const list = ah(async (req, res) => {
  const t = param(req, "table");
  if (!LISTABLE.has(t)) throw new HttpError(404, "Unknown resource.");
  res.json(must(await db.from(t).select("*").order("created_at", { ascending: false }).limit(500)));
});

export const stats = ah(async (_req, res) => {
  const count = async (t: string, f?: (q: any) => any) => {
    let q: any = db.from(t).select("id", { count: "exact", head: true });
    if (f) q = f(q);
    const { count: c, error } = await q;
    if (error) throw new HttpError(500, "Could not load statistics.");
    return (c as number) ?? 0;
  };
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1);
  const [clients, inquiries, newRequests, active, completed] = await Promise.all([
    count("clients"), count("project_inquiries"), count("project_inquiries", (q) => q.eq("status", "new")),
    count("projects", (q) => q.in("status", ["planning", "in_progress", "review"])), count("projects", (q) => q.eq("status", "completed")),
  ]);
  const pending = must(await db.from("invoices").select("total").in("status", ["sent", "overdue"]));
  const paid = must(await db.from("payments").select("amount,created_at").eq("status", "captured").gte("created_at", since.toISOString()));
  const byMonth: Record<string, number> = {};
  for (let i = 0; i < 6; i++) { const d = new Date(since); d.setMonth(since.getMonth() + i); byMonth[d.toISOString().slice(0, 7)] = 0; }
  for (const p of paid) { const k = String(p.created_at).slice(0, 7); if (k in byMonth) byMonth[k] += Number(p.amount); }
  res.json({
    clients, inquiries, newRequests, active, completed,
    pendingPayments: round(pending.reduce((s: number, i: any) => s + Number(i.total), 0)),
    revenueTotal: round(paid.reduce((s: number, p: any) => s + Number(p.amount), 0)),
    revenueByMonth: Object.entries(byMonth).map(([month, amount]) => ({ month, amount: round(amount) })),
    integrations: { email: emailEnabled, payments: razorpayEnabled },
  });
});

/* ---------- inquiries ---------- */
export const getInquiry = ah(async (req, res) => {
  const inq = must(await db.from("project_inquiries").select("*, inquiry_attachments(*)").eq("id", param(req, "id")).maybeSingle());
  if (!inq) throw new HttpError(404, "Inquiry not found.");
  for (const a of inq.inquiry_attachments) a.url = (await db.storage.from("inquiry-attachments").createSignedUrl(a.storage_path, 600)).data?.signedUrl;
  res.json(inq);
});

export const patchInquiry = ah(async (req, res) => {
  const body = v.inquiryPatch.parse(req.body), id = param(req, "id");
  const before = must(await db.from("project_inquiries").select("status,client_id,reference,title").eq("id", id).maybeSingle());
  if (!before) throw new HttpError(404, "Inquiry not found.");
  const row = must(await db.from("project_inquiries").update(body).eq("id", id).select().single());
  await audit(uid(req), "inquiry.update", "project_inquiries", id, body);
  if (body.status && body.status !== before.status && before.client_id)
    await notifyClient(before.client_id, "inquiry", `Update on your request ${before.reference}`, `The status of "${before.title}" is now: ${body.status}.`);
  res.json(row);
});

export const convertInquiry = ah(async (req, res) => {
  const id = param(req, "id");
  const inq = must(await db.from("project_inquiries").select("*").eq("id", id).maybeSingle());
  if (!inq) throw new HttpError(404, "Inquiry not found.");
  if (inq.status === "converted") throw new HttpError(409, "This inquiry is already a project.");
  const project = must(await db.from("projects").insert({
    reference: ref("PRJ"), inquiry_id: id, client_id: inq.client_id, title: inq.title, description: inq.description, deadline: inq.deadline, status: "planning",
  }).select().single());
  await db.from("project_inquiries").update({ status: "converted" }).eq("id", id);
  await audit(uid(req), "inquiry.convert", "projects", project.id, { inquiry: id });
  await notifyClient(inq.client_id, "project", `Your project ${project.reference} has started`, `"${inq.title}" is now a project. Track progress in your dashboard.`);
  res.status(201).json(project);
});

/* ---------- clients ---------- */
export const getClient = ah(async (req, res) => {
  const id = param(req, "id");
  const client = must(await db.from("clients").select("*").eq("id", id).maybeSingle());
  if (!client) throw new HttpError(404, "Client not found.");
  const [inquiries, projects, invoices] = await Promise.all([
    db.from("project_inquiries").select("id,reference,title,status,created_at").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("projects").select("id,reference,title,status,progress").eq("client_id", id).order("created_at", { ascending: false }),
    db.from("invoices").select("id,number,total,status").eq("client_id", id).order("created_at", { ascending: false }),
  ]);
  res.json({ client, inquiries: inquiries.data ?? [], projects: projects.data ?? [], invoices: invoices.data ?? [] });
});

export const patchClient = ah(async (req, res) => {
  const body = v.clientPatch.parse(req.body), id = param(req, "id");
  const row = must(await db.from("clients").update({ ...body, company: body.company || null }).eq("id", id).select().single());
  await audit(uid(req), "client.update", "clients", id, body);
  res.json(row);
});

/* ---------- projects ---------- */
export const createProject = ah(async (req, res) => {
  const b = v.projectCreate.parse(req.body);
  const row = must(await db.from("projects").insert({ reference: ref("PRJ"), client_id: b.client_id, title: b.title, description: b.description ?? null, deadline: b.deadline || null }).select().single());
  await audit(uid(req), "project.create", "projects", row.id);
  await notifyClient(b.client_id, "project", `New project: ${b.title}`, `Project ${row.reference} has been created for you.`);
  res.status(201).json(row);
});

export const getProject = ah(async (req, res) => {
  const p = must(await db.from("projects").select("*, clients(full_name,email), project_milestones(*), project_updates(*), project_files(*)").eq("id", param(req, "id")).maybeSingle());
  if (!p) throw new HttpError(404, "Project not found.");
  for (const f of p.project_files) f.url = (await db.storage.from("project-files").createSignedUrl(f.storage_path, 600)).data?.signedUrl;
  res.json(p);
});

export const patchProject = ah(async (req, res) => {
  const b = v.projectPatch.parse(req.body), id = param(req, "id");
  const extra: Record<string, unknown> = {};
  if (b.status === "in_progress") extra.started_at = new Date().toISOString();
  if (b.status === "completed") { extra.completed_at = new Date().toISOString(); extra.progress = 100; }
  const row = must(await db.from("projects").update({ ...b, ...extra }).eq("id", id).select().single());
  await audit(uid(req), "project.update", "projects", id, b);
  if (b.status || b.progress !== undefined)
    await notifyClient(row.client_id, "project", `Progress update: ${row.title}`, `Status: ${row.status.replace("_", " ")}, progress ${row.progress}%.`);
  res.json(row);
});

export const addMilestone = ah(async (req, res) => {
  const b = v.milestoneCreate.parse(req.body), pid = param(req, "id");
  const { count } = await db.from("project_milestones").select("id", { count: "exact", head: true }).eq("project_id", pid);
  res.status(201).json(must(await db.from("project_milestones").insert({ project_id: pid, title: b.title, due_date: b.due_date || null, amount: b.amount ?? null, sort_order: count ?? 0 }).select().single()));
});

export const patchMilestone = ah(async (req, res) => {
  const b = v.milestonePatch.parse(req.body);
  const m = must(await db.from("project_milestones").update(b).eq("id", param(req, "id")).select("*, projects(client_id,title)").single());
  await audit(uid(req), "milestone.update", "project_milestones", m.id, b);
  await notifyClient(m.projects.client_id, "milestone", `Milestone update: ${m.projects.title}`, `"${m.title}" is now ${b.status.replace("_", " ")}.`);
  res.json(m);
});

export const addUpdate = ah(async (req, res) => {
  const b = v.updateCreate.parse(req.body), pid = param(req, "id");
  const row = must(await db.from("project_updates").insert({ project_id: pid, author_id: uid(req), body: b.body }).select().single());
  const p = must(await db.from("projects").select("client_id,title").eq("id", pid).single());
  await notifyClient(p.client_id, "project", `New update: ${p.title}`, b.body);
  res.status(201).json(row);
});

export const addProjectFile = ah(async (req, res) => {
  const f = req.file, pid = param(req, "id");
  if (!f) throw new HttpError(400, "Choose a file to upload.");
  const path = `${pid}/${crypto.randomUUID()}-${f.originalname.replace(/[^\w.-]/g, "_")}`;
  const up = await db.storage.from("project-files").upload(path, f.buffer, { contentType: f.mimetype });
  if (up.error) throw new HttpError(500, "Upload failed. Please try again.");
  res.status(201).json(must(await db.from("project_files").insert({ project_id: pid, storage_path: path, file_name: f.originalname, size_bytes: f.size, uploaded_by: uid(req) }).select().single()));
});

/* ---------- quotations & invoices ---------- */
function totals(items: { qty: number; unit_price: number }[], taxPercent: number) {
  const subtotal = round(items.reduce((s, i) => s + i.qty * i.unit_price, 0));
  const tax = round((subtotal * taxPercent) / 100);
  return { subtotal, tax, total: round(subtotal + tax) };
}

export const createQuotation = ah(async (req, res) => {
  const b = v.docCreate.parse(req.body);
  const row = must(await db.from("quotations").insert({
    reference: ref("QUO"), client_id: b.client_id, project_id: b.project_id || null, items: b.items, ...totals(b.items, b.tax_percent),
    valid_until: b.due_date || null, status: b.send ? "sent" : "draft",
  }).select().single());
  await audit(uid(req), "quotation.create", "quotations", row.id);
  if (b.send) await notifyClient(b.client_id, "quotation", `Quotation ${row.reference}`, `A quotation for ${money(row.total)} is ready in your dashboard.`);
  res.status(201).json(row);
});

export const patchQuotation = ah(async (req, res) => {
  const b = v.quotationStatus.parse(req.body);
  const row = must(await db.from("quotations").update(b).eq("id", param(req, "id")).select().single());
  await audit(uid(req), "quotation.status", "quotations", row.id, b);
  if (b.status === "sent") await notifyClient(row.client_id, "quotation", `Quotation ${row.reference}`, `A quotation for ${money(row.total)} is ready in your dashboard.`);
  res.json(row);
});

export const createInvoice = ah(async (req, res) => {
  const b = v.docCreate.parse(req.body);
  const t = totals(b.items, b.tax_percent);
  const row = must(await db.from("invoices").insert({
    number: ref("INV"), client_id: b.client_id, project_id: b.project_id || null, items: b.items, ...t, due_date: b.due_date || null, status: b.send ? "sent" : "draft",
  }).select().single());
  await audit(uid(req), "invoice.create", "invoices", row.id, { total: t.total });
  if (b.send) await notifyClient(b.client_id, "invoice", `Invoice ${row.number}`, `Invoice ${row.number} for ${money(row.total)} is ready. You can pay it from your dashboard.`);
  res.status(201).json(row);
});

export const patchInvoice = ah(async (req, res) => {
  const b = v.invoiceStatus.parse(req.body);
  const cur = must(await db.from("invoices").select("status").eq("id", param(req, "id")).maybeSingle());
  if (!cur) throw new HttpError(404, "Invoice not found.");
  if (cur.status === "paid") throw new HttpError(409, "A paid invoice cannot be changed.");
  const row = must(await db.from("invoices").update(b).eq("id", param(req, "id")).select().single());
  await audit(uid(req), "invoice.status", "invoices", row.id, b);
  if (b.status === "sent") await notifyClient(row.client_id, "invoice", `Invoice ${row.number}`, `Invoice ${row.number} for ${money(row.total)} is ready. You can pay it from your dashboard.`);
  res.json(row);
});

/** Manual payments (bank transfer, cash, UPI) recorded by an admin. */
export const recordPayment = ah(async (req, res) => {
  const b = v.paymentRecord.parse(req.body), id = param(req, "id");
  const inv = must(await db.from("invoices").select("*").eq("id", id).maybeSingle());
  if (!inv) throw new HttpError(404, "Invoice not found.");
  if (inv.status === "void" || inv.status === "paid") throw new HttpError(409, `This invoice is already ${inv.status}.`);
  must(await db.from("payments").insert({ invoice_id: id, amount: b.amount, provider: b.provider, status: "captured", note: b.note ?? null }).select().single());
  const rows = must(await db.from("payments").select("amount").eq("invoice_id", id).eq("status", "captured"));
  const paid = rows.reduce((s: number, p: any) => s + Number(p.amount), 0);
  const settled = paid + 0.001 >= Number(inv.total);
  if (settled) await db.from("invoices").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
  await audit(uid(req), "payment.record", "invoices", id, b);
  if (settled) await notifyClient(inv.client_id, "payment", `Payment received for ${inv.number}`, `We recorded your payment for invoice ${inv.number}. Thank you.`);
  res.status(201).json({ paid: round(paid), balance: round(Math.max(0, Number(inv.total) - paid)), settled });
});

/* ---------- website content ---------- */
export const saveContent = ah(async (req, res) => {
  const t = param(req, "table"), cols = CONTENT[t];
  if (!cols) throw new HttpError(404, "Unknown content type.");
  const row: Record<string, unknown> = {};
  for (const c of cols) if (c in req.body) row[c] = req.body[c];
  const q = req.body.id ? db.from(t).update(row).eq("id", String(req.body.id)) : db.from(t).insert(row);
  const saved = must(await q.select().single());
  await audit(uid(req), "content.save", t, saved.id);
  res.json(saved);
});

export const deleteContent = ah(async (req, res) => {
  const t = param(req, "table");
  if (!CONTENT[t]) throw new HttpError(404, "Unknown content type.");
  must(await db.from(t).delete().eq("id", param(req, "id")).select("id"));
  await audit(uid(req), "content.delete", t, param(req, "id"));
  res.json({ ok: true });
});

/* ---------- messages ---------- */
export const listConversations = ah(async (_req, res) => {
  res.json(must(await db.from("conversations").select("id,subject,client_id,project_id,created_at,clients(full_name),projects(title)").order("created_at", { ascending: false }).limit(200)));
});
export const conversationMessages = ah(async (req, res) => {
  res.json(must(await db.from("messages").select("*").eq("conversation_id", param(req, "id")).order("created_at")));
});
export const replyMessage = ah(async (req, res) => {
  const b = v.updateCreate.parse(req.body), id = param(req, "id");
  const conv = must(await db.from("conversations").select("client_id").eq("id", id).maybeSingle());
  if (!conv) throw new HttpError(404, "Conversation not found.");
  const row = must(await db.from("messages").insert({ conversation_id: id, sender_id: uid(req), body: b.body }).select().single());
  await notifyClient(conv.client_id, "message", "New message from Abhynex", b.body.slice(0, 200));
  res.status(201).json(row);
});

void sendMail; void esc; void env;
