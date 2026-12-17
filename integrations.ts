import crypto from "node:crypto";
import nodemailer from "nodemailer";
import Razorpay from "razorpay";
import { db, emailEnabled, env, razorpayEnabled } from "../config/env";
import { HttpError } from "../middleware/auth";

/* ---------- helpers ---------- */
export const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
export const ref = (prefix: string) => `${prefix}-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
export const money = (n: number) => `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dashboardUrl = () => `${env.CLIENT_URL.split(",")[0].trim()}/client`;

/* ---------- email (configurable SMTP; skipped, not faked, when unconfigured) ---------- */
const transport = emailEnabled
  ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } })
  : null;

const shell = (title: string, body: string) =>
  `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#0f172a"><h2 style="color:#4f46e5;margin:0 0 16px">${esc(title)}</h2>${body}<hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0"><p style="font-size:12px;color:#64748b">Abhynex</p></div>`;

export async function sendMail(to: string, subject: string, bodyHtml: string): Promise<boolean> {
  if (!transport) {
    console.warn(`[email] SMTP not configured, skipped: "${subject}" -> ${to}`);
    return false;
  }
  try {
    await transport.sendMail({ from: env.MAIL_FROM ?? env.SMTP_USER, to, subject, html: shell(subject, bodyHtml) });
    return true;
  } catch (e) {
    console.error("[email] send failed", e);
    return false;
  }
}

/** In-app notification (if the client has an account) + email. */
export async function notifyClient(clientId: string, type: string, title: string, body: string) {
  const { data: c } = await db.from("clients").select("email,user_id,full_name").eq("id", clientId).maybeSingle();
  if (!c) return;
  if (c.user_id) await db.from("notifications").insert({ user_id: c.user_id, type, title, body });
  await sendMail(c.email, title, `<p>Hi ${esc(c.full_name)},</p><p>${esc(body)}</p><p><a href="${esc(dashboardUrl())}">Open your dashboard</a></p>`);
}

export async function audit(actor: string | null, action: string, entity: string, entityId: string | null, meta: Record<string, unknown> = {}) {
  const { error } = await db.from("audit_logs").insert({ actor_id: actor, action, entity, entity_id: entityId, meta });
  if (error) console.error("[audit]", error.message);
}

/* ---------- Razorpay ---------- */
const rz = razorpayEnabled ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID!, key_secret: env.RAZORPAY_KEY_SECRET! }) : null;
const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export async function createOrder(inv: { id: string; number: string; total: number }) {
  if (!rz) throw new HttpError(503, "Online payments are not enabled yet. Please pay by bank transfer or contact us.");
  const order = await rz.orders.create({ amount: Math.round(Number(inv.total) * 100), currency: "INR", receipt: inv.number, notes: { invoice_id: inv.id } });
  const { error } = await db.from("payments").insert({ invoice_id: inv.id, amount: inv.total, provider: "razorpay", razorpay_order_id: order.id, status: "created" });
  if (error) throw new HttpError(500, "Could not start the payment. Please try again.");
  return { orderId: order.id, amount: order.amount, currency: order.currency, keyId: env.RAZORPAY_KEY_ID, invoiceNumber: inv.number };
}

export const fetchRazorpayPayment = async (id: string) => {
  if (!rz) throw new HttpError(503, "Online payments are not enabled.");
  return rz.payments.fetch(id);
};

export const verifyCheckoutSignature = (orderId: string, paymentId: string, signature: string) =>
  razorpayEnabled && safeEq(crypto.createHmac("sha256", env.RAZORPAY_KEY_SECRET!).update(`${orderId}|${paymentId}`).digest("hex"), signature);

export const verifyWebhookSignature = (raw: Buffer, signature: string) =>
  Boolean(env.RAZORPAY_WEBHOOK_SECRET) && safeEq(crypto.createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest("hex"), signature);

/** The ONLY place an online payment marks an invoice paid. Idempotent; checks the amount. */
export async function settlePayment(orderId: string, paymentId: string, paidPaise: number, raw: unknown) {
  const { data: p } = await db.from("payments").select("id,status,invoices(id,number,total,client_id)").eq("razorpay_order_id", orderId).maybeSingle();
  if (!p) throw new HttpError(404, "Unknown payment order.");
  if (p.status === "captured") return;
  const inv = p.invoices as unknown as { id: string; number: string; total: number; client_id: string };
  if (Math.round(Number(inv.total) * 100) !== paidPaise) throw new HttpError(400, "Paid amount does not match the invoice.");
  await db.from("payments").update({ status: "captured", razorpay_payment_id: paymentId, raw }).eq("id", p.id);
  await db.from("invoices").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", inv.id);
  await audit(null, "payment.captured", "invoices", inv.id, { paymentId, orderId });
  await notifyClient(inv.client_id, "payment", `Payment received for ${inv.number}`, `We received your payment of ${money(inv.total)} for invoice ${inv.number}. Thank you.`);
  await sendMail(env.ADMIN_EMAIL, `Payment received: ${inv.number}`, `<p>${esc(money(inv.total))} paid for invoice ${esc(inv.number)}.</p>`);
}
