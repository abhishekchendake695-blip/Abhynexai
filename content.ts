import type { PortfolioProject, Service } from "../types";

/** Default content. When Supabase is configured and populated, the same shapes are loaded from the database instead. */
export const services: Service[] = [
  { slug: "website-development", name: "Website Development", icon: "Globe", starting_price: 45000, summary: "Fast, accessible websites that turn visitors into enquiries.",
    description: "We build websites that load fast, rank well and are easy for your team to update.",
    features: ["Business and corporate websites", "E-commerce storefronts", "Portfolio and personal sites", "High-conversion landing pages", "Booking platforms", "Educational portals"] },
  { slug: "ai-machine-learning", name: "AI & Machine Learning", icon: "Brain", starting_price: 150000, summary: "AI features that solve a real workflow, not a demo.",
    description: "We build AI into products where it earns its place.",
    features: ["Support chatbots", "AI assistants", "Recommendation engines", "Predictive analytics", "Document automation", "AI-powered applications"] },
  { slug: "android-app-development", name: "Android App Development", icon: "Smartphone", starting_price: 180000, summary: "Kotlin apps built for real devices and poor networks.",
    description: "Native Android apps that keep working when the network does not.",
    features: ["Kotlin applications", "Jetpack Compose", "Offline-first sync", "Push notifications", "Play Store releases"] },
  { slug: "business-software", name: "Business Software", icon: "Building2", starting_price: 250000, summary: "Custom CRM, ERP and billing systems that replace spreadsheets.",
    description: "Internal systems shaped around how your team actually works.",
    features: ["CRM systems", "ERP solutions", "Inventory management", "Hospital management", "Billing systems", "Custom dashboards"] },
  { slug: "education-software", name: "Education Software", icon: "GraduationCap", starting_price: 200000, summary: "Admissions, attendance, fees and results in one place.",
    description: "One system for institutes, coaching centres and schools.",
    features: ["Admissions pipeline", "Attendance", "Fee collection", "Result publishing", "School management"] },
  { slug: "ecommerce-development", name: "E-commerce Development", icon: "ShoppingCart", starting_price: 150000, summary: "Storefronts built for Indian payments, logistics and returns.",
    description: "Stores that handle Indian payments, GST and shipping properly.",
    features: ["Catalogue and checkout", "Razorpay and UPI", "GST invoices", "Shipping integrations"] },
];

export const portfolio: PortfolioProject[] = [
  { slug: "inventory-billing-four-outlets", title: "Inventory & billing across four outlets", category: "Business software", year: 2025, tech: ["React", "Node.js", "PostgreSQL"],
    summary: "Replaced eleven spreadsheets with one stock and GST billing system, with outlet-level counts and a daily reconciliation report.",
    description: "One stock and GST billing system replaced eleven spreadsheets used across four outlets. Each outlet keeps its own counts, and a daily reconciliation report compares them." },
  { slug: "coaching-admissions-portal", title: "Coaching admissions portal", category: "Education software", year: 2025, tech: ["React", "Razorpay", "PostgreSQL"],
    summary: "Enquiry pipeline, attendance and online fee collection for 900 students, replacing WhatsApp and paper registers.",
    description: "An admissions pipeline, attendance tracking and online fee collection for 900 students, replacing WhatsApp groups and paper registers." },
  { slug: "field-service-android-app", title: "Field service Android app", category: "Android", year: 2024, tech: ["Kotlin", "Compose", "Supabase"],
    summary: "Offline-first job app for technicians with photo evidence, signatures and next-day sync on poor networks.",
    description: "An offline-first job app for field technicians with photo evidence and signatures, syncing the next day when the network is poor." },
  { slug: "abhynex-client-portal", title: "Abhynex client portal", category: "Own product", year: 2026, tech: ["React", "Supabase", "Razorpay"],
    summary: "One dashboard for every project: progress, milestones, files, quotations and invoices with online payment.",
    description: "The portal each Abhynex client signs in to. It shows project progress, milestone status, shared files and updates, and lets the client approve quotations and pay invoices online." },
  { slug: "abhynex-admin-console", title: "Abhynex admin console", category: "Own product", year: 2026, tech: ["React", "Express", "PostgreSQL"],
    summary: "Inquiries, clients, projects, invoices and an audit log in one secure console.",
    description: "The internal console used to run the studio: inquiry pipeline, quotations, project milestones, invoices, manual payments and an audit log, protected by role-based access and row-level security." },
  { slug: "nexa-android-assistant", title: "Nexa voice assistant", category: "Android", year: 2026, tech: ["Kotlin", "Gemini", "Groq"],
    summary: "A native Kotlin voice assistant that controls calls, WhatsApp, YouTube and Instagram by voice.",
    description: "A native Kotlin Android assistant with a voice-first home screen, chat and settings. It handles calls, WhatsApp messages, YouTube playback and Instagram actions by voice, and replies in a friendly companion tone. Currently in development." },
  { slug: "niki-ai-assistant", title: "Niki AI assistant", category: "Android", year: 2026, tech: ["Android", "Kotlin", "AI APIs"],
    summary: "A native Android AI assistant with chat, live voice, study mode and phone control.",
    description: "Niki is an Android AI assistant built around a clean chat home, a live voice mode, a study mode with board and university setup, and phone and connection controls. It supports dark and light themes and greets the user in Hindi." },
];

export const process = [
  { t: "Discovery", d: "A call and a written scope with a fixed price band." },
  { t: "Design", d: "Screens you approve before any code is written." },
  { t: "Build", d: "Sprints with milestone demos in your client dashboard." },
  { t: "Handover", d: "Launch, repository and infrastructure transferred to you." },
];

export const plans = [
  { name: "Launch", price: "₹45,000", note: "starting from", desc: "A fast, credible web presence with the essentials done properly.", cta: "Start a website project", to: "/quote?service=website-development",
    features: ["Up to 6 pages, custom design", "Mobile-first responsive build", "Contact and enquiry forms with email alerts", "Basic on-page SEO and analytics", "Deployment and 30 days of fixes"] },
  { name: "Product", price: "₹1,80,000", note: "starting from", desc: "A real application: accounts, data, dashboards and payments.", cta: "Discuss your product", to: "/quote", hot: true,
    features: ["Custom application with database and API", "Authentication, roles and permissions", "Admin dashboard and reporting", "Payment gateway integration", "Staging environment and CI deploy", "90 days of post-launch support"] },
  { name: "Platform", price: "On request", note: "scoped per engagement", desc: "Multi-module systems, AI features and long-running partnerships.", cta: "Book a technical call", to: "/contact",
    features: ["Multi-tenant architecture and integrations", "AI/ML features and data pipelines", "Dedicated sprint team", "Security review and load testing", "SLA-backed support retainer"] },
];

export const faqs = [
  { q: "How quickly can you start?", a: "Most projects start within 1–2 weeks of the signed scope and the first milestone payment." },
  { q: "Do you work with clients outside India?", a: "Yes. We work remotely with clients worldwide." },
  { q: "How does pricing work?", a: "After a discovery call you receive a written scope with a fixed price band. Billing is 30% to start, milestone payments during the build and the balance at handover." },
  { q: "What if the scope changes?", a: "We write the change down, estimate it, and you approve it before we build it." },
  { q: "Who owns the code?", a: "You do. The repository, infrastructure and database are handed over at the end." },
  { q: "Can I track progress?", a: "Yes. Every client gets a dashboard with progress, milestones, files, messages, quotations and invoices." },
];
