import { z } from "zod";

export const CATEGORIES = ["Website", "AI / ML", "Android application", "Business software", "Education software", "Other"] as const;
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const optText = (max: number) => z.string().trim().max(max).optional().default("");
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);

export const inquirySchema = z.object({
  full_name: text(2, 120),
  email,
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,19}$/, "Enter a valid mobile number"),
  country: text(2, 80),
  company: optText(160),
  category: z.enum(CATEGORIES),
  title: text(3, 160),
  description: text(30, 5000),
  features: optText(2000),
  technologies: optText(500),
  reference_url: z.string().trim().url("Enter a valid URL").max(300).optional().or(z.literal("")).default(""),
  budget: text(1, 60),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")).default(""),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  consent: z.literal("true", { errorMap: () => ({ message: "You must accept the privacy policy" }) }),
});
export type InquiryInput = z.infer<typeof inquirySchema>;

export const contactSchema = z.object({ name: text(2, 120), email, message: text(10, 3000) });
export const inquiryPatch = z.object({
  status: z.enum(["new", "reviewing", "accepted", "rejected", "converted"]).optional(),
  internal_notes: z.string().max(5000).optional(),
});
export const clientPatch = z.object({ full_name: text(2, 120), phone: z.string().trim().max(20).optional(), country: optText(80), company: optText(160) });
export const projectCreate = z.object({
  client_id: z.string().uuid(), title: text(3, 160), description: z.string().max(5000).optional(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
});
export const projectPatch = z.object({
  title: text(3, 160).optional(), status: z.enum(["planning", "in_progress", "review", "completed", "on_hold"]).optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(), deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});
export const milestoneCreate = z.object({
  title: text(2, 160), due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")), amount: z.coerce.number().min(0).optional(),
});
export const milestonePatch = z.object({ status: z.enum(["pending", "in_progress", "done"]) });
export const updateCreate = z.object({ body: text(2, 4000) });
const items = z.array(z.object({ description: text(2, 200), qty: z.coerce.number().positive().max(10000), unit_price: z.coerce.number().min(0).max(100000000) })).min(1).max(30);
export const docCreate = z.object({
  client_id: z.string().uuid(), project_id: z.string().uuid().optional().or(z.literal("")), items,
  tax_percent: z.coerce.number().min(0).max(40).default(18), due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  send: z.boolean().default(false),
});
export const quotationStatus = z.object({ status: z.enum(["draft", "sent", "accepted", "rejected"]) });
export const invoiceStatus = z.object({ status: z.enum(["draft", "sent", "overdue", "void"]) });
export const paymentRecord = z.object({ amount: z.coerce.number().positive(), provider: z.enum(["bank_transfer", "cash", "upi", "other"]), note: z.string().max(300).optional() });
export const messageCreate = z.object({ projectId: z.string().uuid().nullable().optional(), body: text(1, 4000) });
export const verifyPaymentSchema = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });
export const profilePatch = z.object({ full_name: text(2, 120), phone: z.string().trim().max(20).optional().default(""), country: optText(80), company: optText(160) });
