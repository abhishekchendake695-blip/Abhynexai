import { motion } from "framer-motion";
import { AlertTriangle, Brain, Building2, GraduationCap, Globe, Inbox, Loader2, ShoppingCart, Smartphone, type LucideIcon } from "lucide-react";
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
export const inr = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`;
export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const SITE_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || "abhishekchendake23@gmail.com";
export const WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined;

const VARIANT = { primary: "btn-primary", secondary: "", ghost: "btn-ghost", danger: "btn-danger" };
const SIZE = { sm: "btn-sm", md: "", lg: "btn-lg" };
type BtnProps = { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE };

export function Button({ variant = "secondary", size = "md", loading, className, children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & BtnProps & { loading?: boolean }) {
  return (
    <button className={cx("btn", VARIANT[variant], SIZE[size], className)} disabled={disabled || loading} {...p}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
export function LinkButton({ to, variant = "secondary", size = "md", className, children }: BtnProps & { to: string; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx("btn", VARIANT[variant], SIZE[size], className)}>{children}</Link>;
}

/** Label + control + error, associated implicitly by nesting. */
export function Field({ label, error, hint, required, children, className }: { label: string; error?: string; hint?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="label">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600 dark:text-red-400" role="alert">{error}</span>}
    </label>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx("animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800", className)} aria-hidden />;
export const PageSkeleton = () => (
  <div className="container-x space-y-4 py-16" aria-busy="true"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-5 w-1/2" /><div className="grid gap-4 pt-6 sm:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div></div>
);
export const Badge = ({ children, tone = "indigo" }: { children: ReactNode; tone?: "indigo" | "green" | "amber" | "red" | "slate" }) => {
  const t = { indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300", green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", amber: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300", red: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300", slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" };
  return <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", t[tone])}>{children}</span>;
};
export const statusTone = (s: string) => (["paid", "completed", "done", "accepted", "captured"].includes(s) ? "green" : ["rejected", "void", "failed", "overdue"].includes(s) ? "red" : ["new", "sent", "pending", "in_progress", "review"].includes(s) ? "amber" : "indigo") as "green" | "red" | "amber" | "indigo";
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone(status)}>{status.replace("_", " ")}</Badge>;

export const EmptyState = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700"><Inbox className="mx-auto h-8 w-8 text-slate-400" aria-hidden /><p className="mt-3 font-semibold">{title}</p>{hint && <p className="mt-1 text-sm muted">{hint}</p>}</div>
);
export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200" role="alert">
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><div className="flex-1">{message}</div>{onRetry && <Button size="sm" onClick={onRetry}>Retry</Button>}
  </div>
);

const ICONS: Record<string, LucideIcon> = { Globe, Brain, Smartphone, Building2, GraduationCap, ShoppingCart };
export function ServiceIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const I = ICONS[name] ?? Globe;
  return <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><I className={className} aria-hidden /></span>;
}

export function ServiceGlyph({ name }: { name: string }) {
  const I = ICONS[name] ?? Globe;
  return <I className="h-4 w-4 shrink-0" aria-hidden />;
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.45 }}>{children}</motion.div>;
}

const setMeta = (name: string, content: string, prop = false) => {
  const k = prop ? "property" : "name";
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${k}="${name}"]`);
  if (!el) { el = document.createElement("meta"); el.setAttribute(k, name); document.head.appendChild(el); }
  el.content = content;
};
/** Page-specific title, description and Open Graph tags. */
export function Seo({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    const full = `${title} | Abhynex`;
    document.title = full;
    setMeta("description", description);
    setMeta("og:title", full, true); setMeta("og:description", description, true); setMeta("og:url", location.href, true);
  }, [title, description]);
  return null;
}

export const SectionHead = ({ title, intro, action }: { title: string; intro?: string; action?: ReactNode }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>{intro && <p className="mt-2 max-w-xl muted">{intro}</p>}</div>{action}</div>
);

/* ---------- Portfolio thumbnails (ported from the Abhynex website) ---------- */
const THUMBS: Record<string, string> = {
  business: "<svg viewBox=\"0 0 320 140\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><rect x=\"16\" y=\"14\" width=\"288\" height=\"112\" rx=\"12\" fill=\"currentColor\" opacity=\".08\"/><rect x=\"30\" y=\"27\" width=\"64\" height=\"8\" rx=\"4\" fill=\"currentColor\" opacity=\".35\"/><rect x=\"30\" y=\"44\" width=\"78\" height=\"28\" rx=\"7\" fill=\"currentColor\" opacity=\".1\"/><rect x=\"116\" y=\"44\" width=\"78\" height=\"28\" rx=\"7\" fill=\"currentColor\" opacity=\".1\"/><rect x=\"202\" y=\"44\" width=\"88\" height=\"28\" rx=\"7\" class=\"ac\"/><g fill=\"currentColor\" opacity=\".28\"><rect x=\"34\" y=\"96\" width=\"18\" height=\"20\" rx=\"3\"/><rect x=\"62\" y=\"84\" width=\"18\" height=\"32\" rx=\"3\"/><rect x=\"90\" y=\"92\" width=\"18\" height=\"24\" rx=\"3\"/><rect x=\"118\" y=\"80\" width=\"18\" height=\"36\" rx=\"3\"/><rect x=\"146\" y=\"88\" width=\"18\" height=\"28\" rx=\"3\"/></g><g class=\"ac\"><rect x=\"174\" y=\"76\" width=\"18\" height=\"40\" rx=\"3\"/><rect x=\"202\" y=\"86\" width=\"18\" height=\"30\" rx=\"3\"/><rect x=\"230\" y=\"72\" width=\"18\" height=\"44\" rx=\"3\"/><rect x=\"258\" y=\"82\" width=\"18\" height=\"34\" rx=\"3\"/></g></svg>",
  education: "<svg viewBox=\"0 0 320 140\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><rect x=\"16\" y=\"14\" width=\"288\" height=\"112\" rx=\"12\" fill=\"currentColor\" opacity=\".08\"/><rect x=\"30\" y=\"27\" width=\"84\" height=\"8\" rx=\"4\" fill=\"currentColor\" opacity=\".35\"/><g><circle cx=\"42\" cy=\"58\" r=\"9\" class=\"ac\"/><rect x=\"60\" y=\"52\" width=\"96\" height=\"6\" rx=\"3\" fill=\"currentColor\" opacity=\".35\"/><rect x=\"60\" y=\"63\" width=\"60\" height=\"5\" rx=\"2.5\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"204\" y=\"53\" width=\"86\" height=\"10\" rx=\"5\" fill=\"currentColor\" opacity=\".12\"/><rect x=\"204\" y=\"53\" width=\"62\" height=\"10\" rx=\"5\" class=\"ac\"/><circle cx=\"42\" cy=\"86\" r=\"9\" fill=\"currentColor\" opacity=\".28\"/><rect x=\"60\" y=\"80\" width=\"84\" height=\"6\" rx=\"3\" fill=\"currentColor\" opacity=\".35\"/><rect x=\"60\" y=\"91\" width=\"52\" height=\"5\" rx=\"2.5\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"204\" y=\"81\" width=\"86\" height=\"10\" rx=\"5\" fill=\"currentColor\" opacity=\".12\"/><rect x=\"204\" y=\"81\" width=\"44\" height=\"10\" rx=\"5\" class=\"ac\"/><circle cx=\"42\" cy=\"114\" r=\"9\" fill=\"currentColor\" opacity=\".28\"/><rect x=\"60\" y=\"108\" width=\"104\" height=\"6\" rx=\"3\" fill=\"currentColor\" opacity=\".35\"/><rect x=\"204\" y=\"109\" width=\"86\" height=\"10\" rx=\"5\" fill=\"currentColor\" opacity=\".12\"/><rect x=\"204\" y=\"109\" width=\"70\" height=\"10\" rx=\"5\" class=\"ac\"/></g></svg>",
  android: "<svg viewBox=\"0 0 320 140\" preserveAspectRatio=\"xMidYMid meet\" aria-hidden=\"true\"><rect x=\"124\" y=\"8\" width=\"72\" height=\"136\" rx=\"14\" fill=\"currentColor\" opacity=\".08\" stroke=\"currentColor\" stroke-opacity=\".45\" stroke-width=\"2\"/><rect x=\"146\" y=\"14\" width=\"28\" height=\"4\" rx=\"2\" fill=\"currentColor\" opacity=\".4\"/><rect x=\"134\" y=\"28\" width=\"52\" height=\"22\" rx=\"6\" class=\"ac\"/><rect x=\"134\" y=\"56\" width=\"52\" height=\"16\" rx=\"5\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"134\" y=\"78\" width=\"52\" height=\"16\" rx=\"5\" fill=\"currentColor\" opacity=\".18\"/><rect x=\"134\" y=\"100\" width=\"52\" height=\"16\" rx=\"5\" fill=\"currentColor\" opacity=\".18\"/><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".5\"><path d=\"M64 62a22 22 0 0 1 38-6M102 50v7h-7\"/><path d=\"M256 80a22 22 0 0 1-38 6M218 92v-7h7\"/></g><circle cx=\"76\" cy=\"96\" r=\"7\" class=\"ac\"/><circle cx=\"244\" cy=\"52\" r=\"7\" class=\"ac\"/></svg>"
};
const thumbKey = (category: string) => { const c = category.toLowerCase(); return c.includes("android") ? "android" : c.includes("educ") ? "education" : "business"; };
/** Static, trusted SVG strings only; no user content is ever interpolated. */
const IMAGES = new Set(["inventory-billing-four-outlets", "coaching-admissions-portal", "field-service-android-app", "abhynex-client-portal", "abhynex-admin-console", "nexa-android-assistant", "niki-ai-assistant"]);
/** Real app screenshots shown on the project detail page. */
export const GALLERY: Record<string, string[]> = {
  "niki-ai-assistant": ["home_dark", "live", "dash", "study", "home_ask", "dark_drawer", "home_light", "light_drawer"].map((n) => `/portfolio/niki/${n}.webp`),
};
/** Product mockup when one exists for the slug, otherwise the generic category illustration. Static trusted SVG strings only. */
export const ProjectThumb = ({ category, slug, className }: { category: string; slug?: string; className?: string }) =>
  slug && IMAGES.has(slug)
    ? <div className={cx("thumb thumb-img", className)}><img src={`/portfolio/${slug}.webp`} alt="" loading="lazy" decoding="async" /></div>
    : <div className={cx("thumb", className)} aria-hidden dangerouslySetInnerHTML={{ __html: THUMBS[thumbKey(category)] }} />;
