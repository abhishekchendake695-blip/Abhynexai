import { Check, ChevronDown, ExternalLink, Mail, MapPin, MessageCircle } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useToast } from "../contexts/AppContext";
import { faqs, plans, process } from "../data/content";
import { post, usePortfolio, useServices } from "../services/api";
import { Button, ErrorBox, Field, GALLERY, LinkButton, ProjectThumb, Reveal, SITE_EMAIL, SectionHead, Seo, ServiceIcon, Skeleton, WHATSAPP, cx, inr } from "../components/ui";
import type { PortfolioProject, Service } from "../types";

const Hero = ({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) => (
  <section className="border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 to-transparent py-14 dark:border-slate-800 dark:from-indigo-950/30">
    <div className="container-x"><h1 className="max-w-3xl text-3xl font-bold sm:text-5xl">{title}</h1><p className="mt-4 max-w-2xl text-lg muted">{intro}</p>{children}</div>
  </section>
);
const Page = ({ children }: { children: ReactNode }) => <section className="container-x py-12">{children}</section>;

function ServiceCard({ s }: { s: Service }) {
  return (
    <Link to={`/services/${s.slug}`} className="card group flex flex-col transition hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700">
      <ServiceIcon name={s.icon} /><h3 className="mt-4 text-lg font-semibold">{s.name}</h3><p className="mt-1 text-sm muted">{s.summary}</p>
      <ul className="my-4 space-y-1.5 text-sm muted">{s.features.slice(0, 3).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />{f}</li>)}</ul>
      <div className="mt-auto flex justify-between text-sm"><span className="muted">From {inr(s.starting_price)}</span><span className="font-semibold text-indigo-600 dark:text-indigo-400">Details →</span></div>
    </Link>
  );
}
const ServiceGrid = ({ cols = "lg:grid-cols-3" }: { cols?: string }) => {
  const { data, loading, error, reload } = useServices();
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return <div className={cx("grid gap-5 sm:grid-cols-2", cols)}>{loading || !data ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56" />) : data.map((s) => <Reveal key={s.slug}><ServiceCard s={s} /></Reveal>)}</div>;
};

function ProjectCard({ p }: { p: PortfolioProject }) {
  return (
    <Link to={`/portfolio/${p.slug}`} className="card block transition hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700">
      <ProjectThumb category={p.category} slug={p.slug} className="mb-4" />
      <div className="flex items-center justify-between text-xs"><span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{p.category}</span><span className="muted">{p.year}</span></div>
      <h3 className="mt-3 font-semibold">{p.title}</h3><p className="mt-1 text-sm muted">{p.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{p.tech.map((t) => <code key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">{t}</code>)}</div>
    </Link>
  );
}

const NextStep = () => (
  <section className="border-t border-slate-200 bg-indigo-50/60 py-14 dark:border-slate-800 dark:bg-indigo-950/20">
    <div className="container-x"><h2 className="text-2xl font-bold sm:text-3xl">Not sure which service fits?</h2>
      <p className="mt-2 max-w-xl muted">Send the brief anyway. We will tell you which route makes sense, including when the answer is “you do not need this yet”.</p>
      <div className="mt-6 flex flex-wrap gap-3"><LinkButton to="/quote" variant="primary" size="lg">Start a project brief</LinkButton><LinkButton to="/contact" size="lg">Talk to us first</LinkButton></div></div>
  </section>
);

export function Home() {
  return (
    <>
      <Seo title="Software that runs the business" description="Websites, AI products, Android apps and business software with fixed scope, written estimates and milestone billing." />
      <section className="bg-[radial-gradient(60%_50%_at_70%_0%,rgba(250,204,21,.18),transparent)] py-16 sm:py-24">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
          <div>
            <h1 className="text-4xl font-bold leading-[1.1] sm:text-6xl">Software that runs the business, <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">not just the demo.</span></h1>
            <p className="mt-5 max-w-xl text-lg muted">We design and build websites, AI products, Android apps and internal business systems. Fixed scope, written estimates, milestone billing and code that stays in your name.</p>
            <div className="mt-7 flex flex-wrap gap-3"><LinkButton to="/quote" variant="primary" size="lg">Get a free quote</LinkButton><LinkButton to="/portfolio" size="lg">See our work</LinkButton></div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm muted">{["Senior engineers only", "Fixed scope, milestone billing", "You own the code, repo and database"].map((t) => <li key={t} className="flex gap-1.5"><Check className="h-4 w-4 text-emerald-500" aria-hidden />{t}</li>)}</ul>
          </div>
          <div className="glass rounded-2xl p-5 shadow-glow" aria-label="Sample client dashboard">
            <div className="flex justify-between text-xs muted"><span>● ● ●</span><span className="font-mono">abhynex-client / projects</span></div>
            <div className="mt-4 flex items-start justify-between"><div><p className="text-xs muted">ACTIVE PROJECT</p><p className="font-semibold">Inventory + billing system</p></div><span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">IN PROGRESS</span></div>
            <div className="mt-3 flex justify-between text-xs muted"><span>Sprint 4 of 6</span><b>68%</b></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full w-[68%] rounded-full bg-gradient-to-r from-indigo-600 to-sky-500" /></div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">{[["Milestones", "5 / 7"], ["Invoices", "Paid"], ["Next review", "Fri"]].map(([a, b]) => <div key={a} className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"><span className="muted">{a}</span><b className="block text-sm">{b}</b></div>)}</div>
            <p className="mt-4 text-xs muted">Every client gets this dashboard: progress, milestones, files and invoices in one place. Replies within one business day.</p>
          </div>
        </div>
      </section>
      <div className="container-x"><dl className="grid grid-cols-2 gap-6 border-y border-slate-200 py-8 dark:border-slate-800 md:grid-cols-4">{[["6", "Case studies published"], ["6", "Active service lines"], ["12", "Completed projects"], ["9", "Client accounts"]].map(([n, l]) => <div key={l}><dd className="font-display text-3xl font-bold">{n}</dd><dt className="text-sm muted">{l}</dt></div>)}</dl></div>
      <section className="container-x py-14"><SectionHead title="Six service lines, one engineering standard" intro="Every engagement starts with a written scope. You know what is being built, what it costs and when it ships before work begins." action={<LinkButton to="/services">All services</LinkButton>} /><ServiceGrid /></section>
      <section className="bg-white py-14 dark:bg-slate-900"><div className="container-x"><SectionHead title="A process that removes surprises" />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{process.map((p, i) => <Reveal key={p.t}><li className="card h-full"><span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</span><h3 className="mt-3 font-semibold">{p.t}</h3><p className="mt-1 text-sm muted">{p.d}</p></li></Reveal>)}</ol></div></section>
      <section className="container-x py-14"><SectionHead title="Fixed scope, fixed price band" action={<LinkButton to="/pricing">See pricing</LinkButton>} />
        <div className="grid gap-5 md:grid-cols-3">{plans.map((p) => <div key={p.name} className="card"><h3 className="font-semibold">{p.name}</h3><p className="mt-1 font-display text-2xl font-bold">{p.price}</p><p className="mt-2 text-sm muted">{p.desc}</p></div>)}</div></section>
      <NextStep />
    </>
  );
}

export function ServicesPage() {
  return (<><Seo title="Services" description="Websites, AI and machine learning, Android apps, business software, education software and e-commerce." />
    <Hero title="Engineering services with a written scope and a fixed price band" intro="Each service is delivered by the same small team, with the same standards: typed code, migrations, server-side authorization and a handover you can maintain.">
      <div className="mt-6 flex gap-3"><LinkButton to="/quote" variant="primary">Request a quote</LinkButton><LinkButton to="/pricing">See pricing</LinkButton></div></Hero>
    <Page><ServiceGrid cols="lg:grid-cols-2" /></Page></>);
}

export function ServiceDetail() {
  const { slug } = useParams();
  const { data, loading } = useServices();
  const { data: work } = usePortfolio();
  if (loading) return <Page><Skeleton className="h-64" /></Page>;
  const s = data?.find((x) => x.slug === slug);
  if (!s) return <NotFound />;
  return (
    <>
      <Seo title={s.name} description={`${s.summary} ${s.description}`} />
      <Page>
        <Link to="/services" className="text-sm muted hover:underline">← All services</Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div>
            <ServiceIcon name={s.icon} /><h1 className="mt-4 text-3xl font-bold sm:text-4xl">{s.name}</h1><p className="mt-3 text-lg muted">{s.summary}</p><p className="mt-2 muted">{s.description}</p>
            <h2 className="mb-3 mt-10 text-xl font-semibold">What is included</h2>
            <ul className="grid gap-3 sm:grid-cols-2">{s.features.map((f) => <li key={f} className="card flex gap-2 !p-4 text-sm"><Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden />{f}</li>)}</ul>
            <h2 className="mb-3 mt-10 text-xl font-semibold">How we deliver it</h2>
            <ol className="grid gap-3 sm:grid-cols-2">{process.map((p, i) => <li key={p.t} className="card !p-4"><b>{i + 1}. {p.t}</b><p className="mt-1 text-sm muted">{p.d}</p></li>)}</ol>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="card"><p className="text-xs muted">STARTING PRICE</p><p className="font-display text-3xl font-bold">{inr(s.starting_price)}</p><p className="mb-4 mt-1 text-xs muted">Final quote depends on scope, integrations and timeline.</p>
              <LinkButton to={`/quote?service=${s.slug}`} variant="primary" className="w-full">Request this service</LinkButton><LinkButton to="/contact" className="mt-2 w-full">Ask a question</LinkButton></div>
            {work && <div className="card"><p className="mb-2 text-xs muted">RELATED WORK</p>{work.slice(0, 3).map((p) => <Link key={p.slug} to={`/portfolio/${p.slug}`} className="mt-3 block hover:underline"><b className="text-sm">{p.title}</b><p className="text-xs muted">{p.summary}</p></Link>)}</div>}
          </aside>
        </div>
      </Page>
      <NextStep />
    </>
  );
}

export function PortfolioPage() {
  const { data, loading, error, reload } = usePortfolio();
  const [cat, setCat] = useState("");
  const cats = [...new Set((data ?? []).map((p) => p.category))];
  const shown = (data ?? []).filter((p) => !cat || p.category === cat);
  return (<><Seo title="Portfolio" description="Case studies with the problem, the build decisions and the outcome." />
    <Hero title="Case studies, not screenshots" intro="Each project below includes the problem, the build decisions and the outcome. Where a client agreed, we link the live product and the repository." />
    <Page>
      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">{["", ...cats].map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={cx("rounded-full border px-4 py-1.5 text-sm font-medium", cat === c ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "border-slate-200 dark:border-slate-700")}>{c || "All work"}</button>)}</div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />) : shown.map((p) => <ProjectCard key={p.slug} p={p} />)}</div>
    </Page></>);
}

export function ProjectDetail() {
  const { slug } = useParams();
  const { data, loading } = usePortfolio();
  if (loading) return <Page><Skeleton className="h-64" /></Page>;
  const p = data?.find((x) => x.slug === slug);
  if (!p) return <NotFound />;
  return (<><Seo title={p.title} description={p.summary} />
    <Page><Link to="/portfolio" className="text-sm muted hover:underline">← All work</Link>
      <h1 className="mt-4 max-w-3xl text-3xl font-bold sm:text-4xl">{p.title}</h1><p className="mt-2 muted">{p.category} · {p.year}</p>
      <ProjectThumb category={p.category} slug={p.slug} className="my-8 max-w-3xl !rounded-2xl" />
      <p className="max-w-2xl text-lg">{p.description}</p>
      {GALLERY[p.slug] && <><h2 className="mb-3 mt-10 font-semibold">App screens</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{GALLERY[p.slug].map((src, i) => <img key={src} src={src} alt={`${p.title} screen ${i + 1}`} loading="lazy" className="w-full rounded-2xl border border-slate-200 bg-black object-cover dark:border-slate-800" />)}</div></>}
      <h2 className="mb-2 mt-8 font-semibold">Built with</h2><div className="flex flex-wrap gap-2">{p.tech.map((t) => <code key={t} className="rounded bg-slate-100 px-2 py-1 text-sm dark:bg-slate-800">{t}</code>)}</div>
      <div className="mt-8 flex flex-wrap gap-3">{p.live_url && <a className="btn" href={p.live_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />Live product</a>}{p.github_url && <a className="btn" href={p.github_url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />GitHub repository</a>}<LinkButton to="/quote" variant="primary">Start a similar project</LinkButton></div>
    </Page></>);
}

const FaqList = ({ items = faqs }: { items?: typeof faqs }) => (
  <div className="space-y-3">{items.map((f) => <details key={f.q} className="card group !p-4"><summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{f.q}<ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden /></summary><p className="mt-2 text-sm muted">{f.a}</p></details>)}</div>
);

export function Pricing() {
  return (<><Seo title="Pricing" description="Fixed scope, fixed price band and milestone billing. Three engagement bands from ₹45,000." />
    <Hero title="Fixed scope, fixed price band, milestone billing" intro="These are indicative starting points. After the discovery call you receive a written scope with a fixed price band, so the number in the quote is the number you pay unless you change the scope." />
    <Page>
      <div className="grid gap-5 md:grid-cols-3">{plans.map((p) => (
        <div key={p.name} className={cx("card relative flex flex-col", p.hot && "border-indigo-500 shadow-glow")}>
          {p.hot && <span className="absolute right-4 top-4 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">MOST CHOSEN</span>}
          <h2 className="font-semibold">{p.name}</h2><p className="mt-2 font-display text-3xl font-bold">{p.price}</p><p className="text-xs muted">{p.note}</p><p className="mt-3 text-sm muted">{p.desc}</p>
          <ul className="my-5 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />{f}</li>)}</ul>
          <LinkButton to={p.to} variant={p.hot ? "primary" : "secondary"} className="mt-auto">{p.cta}</LinkButton></div>))}</div>
      <div className="card mt-8"><h2 className="font-semibold">How billing works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">{[["30% to start", "Reserves your slot and covers discovery, architecture and design."], ["Milestones", "Payments are tied to delivered milestones, visible in your client dashboard."], ["Balance at handover", "Final payment on launch, before repository and infrastructure handover."]].map(([a, b]) => <div key={a} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><b>{a}</b><p className="mt-1 text-sm muted">{b}</p></div>)}</div>
        <p className="mt-4 text-sm muted">GST is charged where applicable. Invoices can be paid online where the payment gateway is enabled, or by bank transfer. Every invoice appears in your dashboard with its payment status.</p></div>
      <h2 className="mb-4 mt-10 text-xl font-semibold">Pricing questions</h2><FaqList items={faqs.slice(0, 4)} />
    </Page></>);
}

export const Faq = () => (<><Seo title="FAQ" description="Answers about timelines, pricing, ownership and how we work." /><Hero title="Frequently asked questions" intro="Can’t find your answer? Send us a message and we will reply within one business day." /><Page><div className="max-w-3xl"><FaqList /></div></Page></>);

export const About = () => (<><Seo title="About us" description="A small software engineering studio with senior engineers only." />
  <Hero title="A small studio with senior engineers only" intro="Abhynex is a software engineering studio building production-grade websites, AI products, Android apps and business systems for clients in India and worldwide." />
  <Page><div className="grid gap-5 md:grid-cols-3">{[["Written scope", "Every project starts with a written scope and a fixed price band."], ["Milestone billing", "You pay for delivered milestones, visible in your dashboard."], ["You own it", "Code, repository and database are handed over in your name."]].map(([a, b]) => <div key={a} className="card"><h2 className="font-semibold">{a}</h2><p className="mt-1 text-sm muted">{b}</p></div>)}</div></Page><NextStep /></>);

export function Contact() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const r = await post<{ reference: string }>("/contact", Object.fromEntries(f));
      setDone(r.reference); toast("Message sent. We reply within one business day.", "success");
    } catch (err) { toast((err as Error).message, "error"); } finally { setBusy(false); }
  }
  return (<><Seo title="Contact" description="Tell us about your project or ask a question first." />
    <Hero title="Talk to us" intro="Tell us about your project, or ask a question first. We reply within one business day." />
    <Page><div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      {done ? <div className="card"><h2 className="text-xl font-semibold">Message received</h2><p className="mt-2 muted">Your reference is <b>{done}</b>. We will reply by email.</p></div> :
        <form onSubmit={submit} className="card space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Name" required><input className="input" name="name" required minLength={2} autoComplete="name" /></Field><Field label="Email" required><input className="input" name="email" type="email" required autoComplete="email" /></Field></div>
          <Field label="Message" required><textarea className="input" name="message" rows={6} required minLength={10} maxLength={3000} /></Field>
          <input name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden /><Button type="submit" variant="primary" loading={busy}>Send message</Button>
        </form>}
      <div className="card space-y-4 text-sm"><a className="flex gap-2 hover:underline" href={`mailto:${SITE_EMAIL}`}><Mail className="h-4 w-4" />{SITE_EMAIL}</a><p className="flex gap-2"><MapPin className="h-4 w-4" />Remote-first · India</p>
        {WHATSAPP && <a className="flex gap-2 hover:underline" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />Chat on WhatsApp</a>}</div>
    </div></Page></>);
}

const Legal = ({ title, children }: { title: string; children: ReactNode }) => (<><Seo title={title} description={`${title} for Abhynex.`} /><Hero title={title} intro="Last updated: December 2026. Have a lawyer review this text before relying on it." /><Page><div className="max-w-3xl space-y-4 muted">{children}</div></Page></>);
export const Privacy = () => (<Legal title="Privacy policy">
  <p><b>What we collect.</b> Details you give us in forms (name, email, phone, country, company, project brief, attachments) and, if you register, your account details.</p>
  <p><b>How we use it.</b> To reply to enquiries, prepare quotations, deliver projects, issue invoices and take payments. We do not sell your data.</p>
  <p><b>Where it is stored.</b> In our Supabase database and storage. Briefs and attachments are private and visible only to our team and to you.</p>
  <p><b>Payments.</b> Card and UPI details are handled by Razorpay. We never see or store them.</p>
  <p><b>Your choices.</b> Email {SITE_EMAIL} to access, correct or delete your data.</p></Legal>);
export const Terms = () => (<Legal title="Terms & conditions">
  <p><b>Scope and price.</b> Work is delivered against a written scope and fixed price band. Changes are estimated and approved in writing before they are built.</p>
  <p><b>Billing.</b> 30% to start, milestone payments during the build and the balance at handover. GST is charged where applicable.</p>
  <p><b>Ownership.</b> After final payment, you own the code, repository and database delivered for your project.</p>
  <p><b>Confidentiality.</b> We keep your project information confidential.</p>
  <p><b>Liability.</b> Our liability is limited to the fees paid for the affected work.</p></Legal>);

export const NotFound = () => (<><Seo title="Page not found" description="This page does not exist." /><div className="container-x py-24 text-center"><p className="font-display text-6xl font-bold text-indigo-600">404</p><h1 className="mt-3 text-2xl font-bold">We could not find that page</h1><p className="mt-2 muted">It may have moved, or the link is wrong.</p><LinkButton to="/" variant="primary" className="mt-6">Back to home</LinkButton></div></>);
