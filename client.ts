import type { Request, RequestHandler } from "express";
import { db, env } from "../config/env";
import { ah, HttpError, must } from "../middleware/auth";
import { messageCreate, profilePatch, verifyPaymentSchema } from "../validators/schemas";
import { createOrder, esc, fetchRazorpayPayment, sendMail, settlePayment, verifyCheckoutSignature, verifyWebhookSignature } from "../services/integrations";

async function myClient(req: Request) {
  const c = must(await db.from("clients").select("*").eq("user_id", req.user!.id).maybeSingle());
  if (!c) throw new HttpError(404, "Your client profile was not found. Contact support.");
  return c;
}

/** Everything a signed-in client may see. Always filtered by the verified client id. */
export const overview = ah(async (req, res) => {
  const client = await myClient(req);
  const [projects, quotations, invoices, payments] = await Promise.all([
    db.from("projects").select("*, project_milestones(*), project_updates(*), project_files(*)").eq("client_id", client.id).order("created_at", { ascending: false }),
    db.from("quotations").select("*").eq("client_id", client.id).neq("status", "draft").order("created_at", { ascending: false }),
    db.from("invoices").select("*").eq("client_id", client.id).neq("status", "draft").order("created_at", { ascending: false }),
    db.from("payments").select("*, invoices!inner(number,client_id)").eq("invoices.client_id", client.id).order("created_at", { ascending: false }),
  ]);
  const list = (projects.data ?? []) as any[];
  for (const p of list) for (const f of p.project_files) f.url = (await db.storage.from("project-files").createSignedUrl(f.storage_path, 600)).data?.signedUrl;
  res.json({ client, projects: list, quotations: quotations.data ?? [], invoices: invoices.data ?? [], payments: payments.data ?? [] });
});

export const patchProfile = ah(async (req, res) => {
  const b = profilePatch.parse(req.body), client = await myClient(req);
  const row = must(await db.from("clients").update({ full_name: b.full_name, phone: b.phone || null, country: b.country || null, company: b.company || null }).eq("id", client.id).select().single());
  await db.from("profiles").update({ full_name: b.full_name, phone: b.phone || null }).eq("id", req.user!.id);
  res.json(row);
});

/* ---------- messages (per project, or general support when projectId is empty) ---------- */
async function findConversation(clientId: string, projectId: string | null) {
  let q = db.from("conversations").select("id").eq("client_id", clientId);
  q = projectId ? q.eq("project_id", projectId) : q.is("project_id", null);
  return must(await q.maybeSingle());
}
async function assertOwnProject(clientId: string, projectId: string | null) {
  if (!projectId) return;
  const p = must(await db.from("projects").select("id").eq("id", projectId).eq("client_id", clientId).maybeSingle());
  if (!p) throw new HttpError(404, "Project not found.");
}

export const getMessages = ah(async (req, res) => {
  const client = await myClient(req), projectId = (req.query.projectId as string) || null;
  await assertOwnProject(client.id, projectId);
  const conv = await findConversation(client.id, projectId);
  res.json({ messages: conv ? must(await db.from("messages").select("*").eq("conversation_id", conv.id).order("created_at")) : [] });
});

export const postMessage = ah(async (req, res) => {
  const b = messageCreate.parse(req.body), client = await myClient(req), projectId = b.projectId ?? null;
  await assertOwnProject(client.id, projectId);
  const conv = (await findConversation(client.id, projectId)) ??
    must(await db.from("conversations").insert({ client_id: client.id, project_id: projectId, subject: projectId ? "Project discussion" : "Support request" }).select("id").single());
  const row = must(await db.from("messages").insert({ conversation_id: conv.id, sender_id: req.user!.id, body: b.body }).select().single());
  await sendMail(env.ADMIN_EMAIL, `New message from ${client.full_name}`, `<p>${esc(b.body)}</p>`);
  res.status(201).json(row);
});

/* ---------- payments ---------- */
export const payInvoice = ah(async (req, res) => {
  const client = await myClient(req);
  const inv = must(await db.from("invoices").select("*").eq("id", String(req.params.id)).eq("client_id", client.id).maybeSingle());
  if (!inv) throw new HttpError(404, "Invoice not found.");
  if (!["sent", "overdue"].includes(inv.status)) throw new HttpError(400, "This invoice cannot be paid online.");
  res.json(await createOrder(inv));
});

/** Browser callback: verifies the signature AND re-fetches the payment from Razorpay before settling. */
export const verifyPayment = ah(async (req, res) => {
  const b = verifyPaymentSchema.parse(req.body), client = await myClient(req);
  if (!verifyCheckoutSignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) throw new HttpError(400, "The payment signature could not be verified.");
  const pay = must(await db.from("payments").select("id,invoices!inner(client_id)").eq("razorpay_order_id", b.razorpay_order_id).maybeSingle());
  if (!pay || (pay.invoices as any).client_id !== client.id) throw new HttpError(404, "Payment not found.");
  const rp = await fetchRazorpayPayment(b.razorpay_payment_id);
  if (rp.order_id !== b.razorpay_order_id) throw new HttpError(400, "Payment does not match the order.");
  if (rp.status !== "captured") return res.status(202).json({ status: rp.status, message: "Your payment is still being confirmed. The invoice will update automatically." });
  await settlePayment(b.razorpay_order_id, b.razorpay_payment_id, Number(rp.amount), rp);
  res.json({ status: "paid" });
});

/** Razorpay webhook: source of truth. Mounted with express.raw() so the signature covers the exact bytes. */
export const razorpayWebhook: RequestHandler = (req, res, next) => {
  (async () => {
    const sig = String(req.headers["x-razorpay-signature"] ?? "");
    if (!Buffer.isBuffer(req.body) || !verifyWebhookSignature(req.body, sig)) throw new HttpError(400, "Invalid webhook signature.");
    const evt = JSON.parse(req.body.toString("utf8"));
    const e = evt?.payload?.payment?.entity;
    if (evt.event === "payment.captured" && e) await settlePayment(e.order_id, e.id, Number(e.amount), e);
    if (evt.event === "payment.failed" && e) await db.from("payments").update({ status: "failed", raw: e }).eq("razorpay_order_id", e.order_id).neq("status", "captured");
    res.json({ received: true });
  })().catch(next);
};
