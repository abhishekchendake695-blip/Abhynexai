import crypto from "node:crypto";
import multer from "multer";
import { db, env } from "../config/env";
import { ah, HttpError, must } from "../middleware/auth";
import { contactSchema, inquirySchema, type InquiryInput } from "../validators/schemas";
import { esc, ref, sendMail } from "../services/integrations";

const ALLOWED = /\.(pdf|png|jpe?g|docx?|xlsx?|pptx?|txt|zip)$/i;
export const inquiryUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 5 } }).array("attachments", 5);

async function persist(d: InquiryInput, files: Express.Multer.File[]) {
  for (const f of files) if (!ALLOWED.test(f.originalname)) throw new HttpError(400, `"${f.originalname}" is not an allowed file type.`);

  let { data: client } = await db.from("clients").select("id").eq("email", d.email).maybeSingle();
  if (!client) client = must(await db.from("clients").insert({ full_name: d.full_name, email: d.email, phone: d.phone, country: d.country, company: d.company || null }).select("id").single());

  // Same person + same request on the same day = duplicate (also enforced by a unique index).
  const fingerprint = crypto.createHash("sha256")
    .update([d.email, d.title.toLowerCase(), d.description.slice(0, 200).toLowerCase(), new Date().toISOString().slice(0, 10)].join("|")).digest("hex");
  const reference = ref("ABX");
  const ins = await db.from("project_inquiries").insert({
    reference, client_id: client!.id, full_name: d.full_name, email: d.email, phone: d.phone, country: d.country, company: d.company || null,
    category: d.category, title: d.title, description: d.description, features: d.features || null, technologies: d.technologies || null,
    reference_url: d.reference_url || null, budget: d.budget, deadline: d.deadline || null, priority: d.priority, fingerprint, consent_at: new Date().toISOString(),
  }).select("id").single();
  if (ins.error?.code === "23505") throw new HttpError(409, "You already submitted this request today. We will reply within one business day.");
  const inquiry = must(ins);

  const warnings: string[] = [];
  for (const f of files) {
    const path = `${inquiry.id}/${crypto.randomUUID()}-${f.originalname.replace(/[^\w.-]/g, "_")}`;
    const up = await db.storage.from("inquiry-attachments").upload(path, f.buffer, { contentType: f.mimetype });
    if (up.error) { warnings.push(`${f.originalname} could not be uploaded.`); continue; }
    await db.from("inquiry_attachments").insert({ inquiry_id: inquiry.id, storage_path: path, file_name: f.originalname, mime_type: f.mimetype, size_bytes: f.size });
  }

  await sendMail(env.ADMIN_EMAIL, `New inquiry ${reference}: ${d.title}`,
    `<p><b>${esc(d.full_name)}</b> (${esc(d.email)}, ${esc(d.phone)})</p><p>Category: ${esc(d.category)} · Budget: ${esc(d.budget)} · Priority: ${esc(d.priority)}</p><p>${esc(d.description)}</p>`);
  await sendMail(d.email, `We received your request (${reference})`,
    `<p>Hi ${esc(d.full_name)},</p><p>Thanks for contacting Abhynex. Your reference number is <b>${reference}</b>.</p><p>You will receive a written scope with a fixed price band within 2–4 working days.</p>`);
  return { reference, warnings };
}

export const createInquiry = ah(async (req, res) => {
  if (req.body?.company_website) return res.status(201).json({ reference: "ABX-RECEIVED", warnings: [] }); // honeypot: silently drop bots
  const d = inquirySchema.parse(req.body);
  res.status(201).json(await persist(d, (req.files as Express.Multer.File[] | undefined) ?? []));
});

/** Contact-form messages are stored as inquiries so they appear in the admin dashboard. */
export const createContact = ah(async (req, res) => {
  if (req.body?.company_website) return res.status(201).json({ reference: "ABX-RECEIVED" });
  const c = contactSchema.parse(req.body);
  const out = await persist(inquirySchema.parse({
    full_name: c.name, email: c.email, phone: "+000 0000000", country: "Not provided", category: "Other",
    title: "Contact form message", description: c.message.padEnd(30, " ."), budget: "Not specified", consent: "true",
  }), []);
  res.status(201).json({ reference: out.reference });
});
