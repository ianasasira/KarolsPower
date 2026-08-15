# Karols Hostel Mbarara — Electricity Payments

A transparency tool for tracking electricity bill payments among hostel
residents, split into 3 rotating groups. Anyone can see who has paid and when —
no login required. Only the admin can add or edit data.

## Features

**Public dashboard (`/`)** — no login needed

- Currently active group with due date and a days-remaining countdown
- Per-member payment status: Paid (green) / Not Paid (red), with date/time paid
  and clickable proof-of-payment photo thumbnails
- One-click CSV export of all payments (generated client-side)
- Collapsible "Past Groups" section with completed-cycle summaries
- Public comments/complaints section (optional name, optional photo)

**Admin (`/admin`, login at `/admin/login`)**

- Groups: create, edit, delete, and "Set as Active Group" (closes the previous
  group today and starts the new one with a 21-day due date)
- Members: add / edit / delete, assign to a group
- Record Payment: pick a member (defaults to the active group), amount, date
  paid, optional proof photo
- Payments Log: every payment ever recorded, filterable by group, CSV export
- Complaints: view and delete (moderate) public comments

## Tech stack

- **Frontend:** React + Vite + Tailwind CSS (mobile-first)
- **Backend:** Supabase (Postgres + Storage + Edge Function), free tier
- **Hosting:** Netlify free tier, deployed from GitHub
- **Auth:** lightweight env-variable admin login (details below)

---

## 1. Local setup

```bash
npm install
cp .env.example .env   # then fill in the values (see below)
npm run dev
```

The app runs at http://localhost:5173. Until Supabase is configured, the pages
show a setup notice.

### Environment variables

Copy `.env.example` to `.env` (already git-ignored) and fill in:

| Variable | What it is |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL (Project Settings → API) |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon/public key (Project Settings → API) |
| `VITE_ADMIN_USERNAME` | Admin login username |
| `VITE_ADMIN_PASSWORD` | Admin login password |
| `VITE_ADMIN_API_SECRET` | Long random string shared with the Edge Function (e.g. `openssl rand -hex 32`) |

---

## 2. Supabase setup (one time)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the contents of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   This creates the `groups`, `members`, `payments` and `complaints` tables,
   the `proofs` and `complaint-photos` storage buckets, all Row Level Security
   policies, and seeds "Group A/B/C".
3. Deploy the `admin-write` Edge Function (all admin writes go through it):

   ```bash
   npm install -g supabase
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase functions deploy admin-write
   supabase secrets set ADMIN_API_SECRET=<same value as VITE_ADMIN_API_SECRET>
   ```

   (`supabase/config.toml` already sets `verify_jwt = false` for this function;
   if you deploy without the config, use
   `supabase functions deploy admin-write --no-verify-jwt`.)

### Security model (and its trade-offs)

- The **anon key can only read** groups/members/payments/complaints and
  **insert** complaints and photos (RLS policies enforce this in Postgres).
- All privileged writes go through the `admin-write` Edge Function, which
  checks a shared secret server-side and writes with the service-role key.
- The admin login itself is checked in the browser against
  `VITE_ADMIN_USERNAME` / `VITE_ADMIN_PASSWORD`. Because `VITE_*` variables are
  bundled into the public JavaScript, a determined attacker could extract them.
  For a small single-admin hostel app this is an acceptable trade-off: it keeps
  the password out of git history and the database, and all writes still pass
  through a server-side check. It is **not** bank-grade auth — don't reuse a
  password you use anywhere else.
- **To change the admin password later:** update `VITE_ADMIN_PASSWORD` (and
  ideally `VITE_ADMIN_API_SECRET`, plus the matching `ADMIN_API_SECRET`
  Supabase secret) in your local `.env` **and** in Netlify → Site settings →
  Environment variables, then redeploy.

---

## 3. Deploy to Netlify via GitHub

1. Push this repo to GitHub (`.env` is git-ignored — your secrets stay local).
2. In Netlify: **Add new site → Import an existing project → GitHub**, pick
   the repo.
3. Build settings (Netlify reads `netlify.toml`, but confirm):
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Add the environment variables under **Site settings → Environment
   variables** — the same five `VITE_*` values from your local `.env`.
5. Deploy. The SPA redirect rule in `netlify.toml` makes `/admin` and
   `/admin/login` work when opened directly.

### Post-deploy checklist

- [ ] Public dashboard loads at the Netlify URL
- [ ] Admin can log in at `/admin/login`
- [ ] Admin can activate a group, add a member, record a payment (with photo)
- [ ] New payment appears on the public dashboard on refresh
- [ ] Public complaint form submits and shows up in admin → Complaints
- [ ] CSV download works on the public dashboard

---

## Project structure

```
src/
  lib/           supabase client, auth, edge-function API, formatters, CSV, storage
  components/    shared UI (cards, buttons, badges, photo lightbox, complaints)
  pages/         PublicDashboard, AdminLogin, AdminDashboard
  pages/admin/   Groups, Members, RecordPayment, PaymentsLog, Complaints tabs
supabase/
  migrations/    0001_init.sql — tables, RLS policies, storage buckets, seed data
  functions/     admin-write — server-side verified admin writes
```

## Data notes

- Only one group is `active` at a time (enforced by the "Set as Active Group"
  action, which closes the previous group).
- `due_date` = `start_date + 21 days`, set automatically on activation.
- `payments.group_id` is denormalized so CSV exports don't need joins.
- Deleting a group cascades to its members and their payments.
