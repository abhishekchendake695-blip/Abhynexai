import { AnimatePresence, motion } from "framer-motion";
import { Mail, MapPin, Menu, MessageCircle, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth, useTheme } from "../../contexts/AppContext";
import { services } from "../../data/content";
import { LinkButton, SITE_EMAIL, ServiceGlyph, WHATSAPP, cx } from "../ui";

const NAV = [["/", "Home"], ["/services", "Services"], ["/portfolio", "Portfolio"], ["/pricing", "Pricing"], ["/about", "About"], ["/contact", "Contact"]] as const;

const Logo = () => (
  <Link to="/" className="flex items-center gap-2.5 font-display font-bold" aria-label="Abhynex home">
    <span className="grid h-9 w-9 place-items-center rounded-xl bg-black text-yellow-400 dark:bg-yellow-400 dark:text-black">A</span>
    <span className="text-lg leading-none">Abhynex</span>
  </Link>
);

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { user, role } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  const [splash, setSplash] = useState(() => { try { return !sessionStorage.getItem("abhynex-splash") && !matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } });
  const [pct, setPct] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (!splash) return;
    try { sessionStorage.setItem("abhynex-splash", "1"); } catch { /* storage unavailable */ }
    const T = 1700, t0 = Date.now();
    document.documentElement.classList.add("sp-lock");
    const iv = setInterval(() => setPct(Math.round(Math.min(1, (Date.now() - t0) / T) * 100)), 40);
    const t1 = setTimeout(() => setOut(true), T + 200);
    const t2 = setTimeout(() => { setSplash(false); document.documentElement.classList.remove("sp-lock"); }, T + 800);
    return () => { clearInterval(iv); clearTimeout(t1); clearTimeout(t2); document.documentElement.classList.remove("sp-lock"); };
  }, [splash]);

  // Mobile menu: close on Escape or outside click
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const away = (e: MouseEvent) => { if (!(e.target as Element).closest("#mp, #mm")) setOpen(false); };
    document.addEventListener("keydown", esc); document.addEventListener("click", away);
    return () => { document.removeEventListener("keydown", esc); document.removeEventListener("click", away); };
  }, [open]);

  const link = ({ isActive }: { isActive: boolean }) => cx("rounded-lg px-3 py-2 text-sm font-medium", isActive ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "muted hover:text-slate-900 dark:hover:text-white");

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      {splash && (
        <div id="splash" className={out ? "out" : ""} aria-hidden>
          <div className="sp-in">
            <div className="sp-logo"><i className="sp-ring" /><span className="sp-mk">A</span></div>
            <b className="sp-name">{[..."Abhynex"].map((c, i) => <em key={i} style={{ animationDelay: `${0.35 + i * 0.07}s` }}>{c}</em>)}</b>
            <div className="sp-track"><i className="sp-bar" /></div>
            <span className="sp-pct">{pct}%</span>
          </div>
        </div>
      )}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-slate-900">Skip to content</a>
      <header className="glass sticky top-0 z-40">
        <div className="container-x flex h-16 items-center gap-4">
          <Logo />
          <nav className="mx-auto hidden gap-1 lg:flex" aria-label="Main">{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={link}>{label}</NavLink>)}</nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <button className="btn btn-ghost h-9 w-9 !p-0" onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
            <Link to={user ? (role === "admin" ? "/admin" : "/client") : "/login"} className="hidden text-sm font-medium sm:block">{user ? "Dashboard" : "Client login"}</Link>
            <LinkButton to="/quote" variant="primary" size="sm" className="hidden sm:inline-flex">Get a free quote</LinkButton>
            <button id="mm" className="btn btn-ghost h-9 w-9 !p-0 lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav id="mp" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-200 dark:border-slate-800" aria-label="Menu">
              <div className="container-x grid gap-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex flex-col gap-0.5"><h4 className="mb-1.5 ml-3 text-[11px] font-semibold tracking-[.14em] text-slate-500">PAGES</h4>
                  {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={link}>{label}</NavLink>)}</div>
                <div className="flex flex-col gap-0.5"><h4 className="mb-1.5 ml-3 text-[11px] font-semibold tracking-[.14em] text-slate-500">SERVICES</h4>
                  {services.map((sv) => <NavLink key={sv.slug} to={`/services/${sv.slug}`} className={(p) => cx(link(p), "flex items-center gap-2.5")}><ServiceGlyph name={sv.icon} />{sv.name}</NavLink>)}</div>
                <div className="flex flex-col gap-0.5"><h4 className="mb-1.5 ml-3 text-[11px] font-semibold tracking-[.14em] text-slate-500">ACCOUNT</h4>
                  <NavLink to={user ? (role === "admin" ? "/admin" : "/client") : "/login"} className={link}>{user ? "Dashboard" : "Client login"}</NavLink>
                  <NavLink to="/quote" className={link}>Get a free quote</NavLink>
                  <button className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium muted hover:text-slate-900 dark:hover:text-white" onClick={toggle}>{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{theme === "dark" ? "Light theme" : "Dark theme"}</button></div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence mode="wait">
        <motion.main id="main" key={pathname} className="flex-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}><Outlet /></motion.main>
      </AnimatePresence>

      {WHATSAPP && (
        <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-4 left-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white shadow-lg hover:bg-emerald-400"><MessageCircle className="h-6 w-6" /></a>
      )}

      <footer className="border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="container-x grid gap-8 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3"><Logo /><p className="muted">A software engineering studio building production-grade websites, AI products, Android apps and business systems for clients in India and worldwide.</p>
            <a className="flex items-center gap-2 break-all muted hover:underline" href={`mailto:${SITE_EMAIL}`}><Mail className="h-4 w-4" />{SITE_EMAIL}</a><p className="flex items-center gap-2 muted"><MapPin className="h-4 w-4" />Remote-first · India</p></div>
          <FooterCol title="Company" links={[["/about", "About us"], ["/portfolio", "Portfolio"], ["/pricing", "Pricing"], ["/contact", "Contact"], ["/faq", "FAQ"]]} />
          <FooterCol title="Services" links={services.map((s) => [`/services/${s.slug}`, s.name] as [string, string])} />
          <FooterCol title="More" links={[["/privacy", "Privacy policy"], ["/terms", "Terms & conditions"], ["/login", "Client login"], ["/quote", "Get a free quote"]]} />
        </div>
        <p className="container-x mt-8 border-t border-slate-200 pt-5 text-xs muted dark:border-slate-800">© {new Date().getFullYear()} Abhynex. All rights reserved.</p>
      </footer>
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return <nav aria-label={title}><h3 className="mb-3 text-xs font-semibold muted">{title}</h3><ul className="space-y-2">{links.map(([to, l]) => <li key={to}><Link className="muted hover:text-slate-900 dark:hover:text-white" to={to}>{l}</Link></li>)}</ul></nav>;
}
