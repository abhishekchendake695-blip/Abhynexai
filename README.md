# Abhynex: agency website + client platform

React + Vite + TypeScript + Tailwind frontend, Express + TypeScript API, Supabase (Postgres, Auth, Storage, RLS), Razorpay, SMTP email.

## What is included
(The standalone static `abhynex-website` has been merged into this app: splash screen, mobile menu, portfolio thumbnails and the home stats strip now live in the React frontend, so the static site is no longer needed.)

- **Public site:** Home, About, Services (+ one detail page per service), Portfolio (+ project detail), Pricing, Contact, FAQ, Privacy, Terms, 404, 5-step Quote wizard (attachments, draft, review/edit, consent, honeypot, duplicate protection)
- **Auth:** client registration/login, admin login. Roles are read from the database by the API, never trusted from the browser.
- **Client portal:** projects, milestones, updates, files, quotations, invoices, Razorpay payment, payment history, messages/support, profile
- **Admin dashboard:** stats and revenue, inquiries (status, notes, convert to project), clients, projects (milestones, updates, deliverables), quotations, invoices, manual payments, transactions, messages, content (services/portfolio/testimonials), audit log, security
- **Database:** 19 tables, indexes, constraints, triggers, RLS (`supabase/migrations`) and seed data

## Setup
1. `npm install`
2. Create a Supabase project. In **SQL editor** run, in order: `supabase/migrations/001_schema.sql`, `002_rls.sql`, then `supabase/seed.sql`.
3. Supabase → Authentication → Providers → Email: **enable "Confirm email"** (otherwise anyone could register with someone else's email and see that client's data).
4. `cp .env.example .env` and fill it in. `SUPABASE_SERVICE_ROLE_KEY` is server-only; never put it in a `VITE_` variable.
5. Register on the site, then make yourself admin in the SQL editor:
   `update public.user_roles set role='admin' where user_id=(select id from auth.users where email='you@example.com');`
6. `npm run dev` → site http://localhost:5173, API http://localhost:4000

## Email (optional)
Set `SMTP_HOST/PORT/USER/PASS` and `MAIL_FROM` (Gmail app password, Brevo, Resend SMTP, etc.). Without them the API logs "skipped" and the admin dashboard shows "not configured". Nothing pretends to be sent.

## Razorpay (optional, test mode first)
1. Put **test** keys in `.env`.
2. Razorpay Dashboard → Webhooks: URL `https://YOUR-API/api/webhooks/razorpay`, events `payment.captured`, `payment.failed`, and set the same secret as `RAZORPAY_WEBHOOK_SECRET`.
3. Invoices are marked paid only on the server after signature verification plus a Razorpay API re-check, or by the signed webhook, with the amount compared to the invoice.

## Production
```
npm run build        # type-check + build into dist/ (also emits sitemap.xml, robots.txt)
npm start            # one server: serves dist/ and /api
```
**Vercel (frontend):** import the repo, build `npm run build`, output `dist`, set the `VITE_*` variables (`VITE_API_URL` = your API URL, `VITE_SITE_URL` = your domain). `vercel.json` handles SPA routing and security headers.
**API:** deploy `npm start` to Render, Railway or Fly.io with the backend variables; set `CLIENT_URL` to your Vercel domain (comma-separate several).

## Security notes
Service-role key server-only · Helmet + CSP · CORS allow-list · rate limits (global + per-form) · zod validation · file type/size checks · private buckets with signed URLs · RLS on every table · audit log · webhook signature over raw body.

## Known limits
Built and reviewed without running `npm install` or a browser, so run `npm run typecheck` and `npm run build` first and fix any small type errors. Not included: Google Maps, invoice PDFs, real-time chat (messages refresh on reload), automated tests.
