# SariStock — README.md

Create a file named `README.md` at the **root of your project** (same level as `package.json`) and paste this in.

```markdown
# SariStock

A web-based inventory and stock monitoring system for sari-sari stores.

**Live Demo:** https://group-4-saristock.vercel.app

---

## 📖 About the System

SariStock helps sari-sari store owners track inventory, record sales, monitor expiration dates, manage suppliers, and generate reports — all from a browser. It is designed to be simple enough for a small store, yet powerful enough to enforce proper role-based access (Admin vs Employee) and keep a reliable audit trail.

### Core Features

| Feature | Description |
|---|---|
| **Dashboard** | Today's sales, inventory value, low-stock count, near-expiry alerts, 7-day sales chart, recent transactions |
| **Products** | Full CRUD, SKU uniqueness, search, filter by category and supplier, archive/restore, hard-delete protection |
| **Categories** | Simple CRUD for product grouping |
| **Inventory** | Manual Stock-In / Stock-Out with movement ledger (in / out), searchable and filterable history |
| **Sales (POS)** | Product grid + cart, cash received & change due, printable receipt, atomic inventory deduction, transaction history with reprint |
| **Purchases** | Multi-item purchase orders from suppliers; auto-updates stock, cost price, and links supplier |
| **Suppliers** | CRUD for vendor records (contact, phone, email, address) |
| **Expiration Monitoring** | Expired / near-expiry / healthy views; archive expired items with one click |
| **Reports** | Date-range sales summary, top 5 best sellers, CSV export |
| **User Management** | Admin-only; promote/demote employees |
| **Settings** | Update display name, change password, view system info (admin only) |

### Roles

| Feature | Admin | Employee |
|---|:---:|:---:|
| Dashboard | ✅ | ✅ |
| Products (view) | ✅ | ✅ |
| Products (add/edit/archive) | ✅ | ❌ |
| Categories (view) | ✅ | ✅ |
| Categories (add/edit) | ✅ | ❌ |
| Inventory (view history) | ✅ | ✅ |
| Inventory (Stock-In) | ✅ | ❌ |
| Inventory (Stock-Out) | ✅ | ✅ |
| Sales (POS + history) | ✅ | ✅ |
| Purchases | ✅ | ❌ |
| Suppliers | ✅ | ❌ |
| Expiration (view + archive) | ✅ | ✅ |
| Reports | ✅ | ❌ |
| User Management | ✅ | ❌ |
| Settings (own profile + password) | ✅ | ✅ |
| Settings (system info) | ✅ | ❌ |

---

## 🛠 Tech Stack

- **Frontend:** React 18 + TypeScript
- **Build tool:** Vite
- **Styling:** Tailwind CSS (custom dark theme)
- **Backend & Auth:** Supabase (PostgreSQL + Auth + RLS)
- **Icons:** Lucide React
- **Charts:** Recharts
- **Deployment:** Vercel

---

## 🚀 Using the Live App

**URL:** https://group-4-saristock.vercel.app

### For Admins

1. Sign in with the admin account (credentials are shared separately — contact the project owner).
2. You'll see the full sidebar with all pages enabled.
3. On first use, seed or create your products, categories, and suppliers.

### For Employees

1. Employees must **register first** at `/register`.
2. Log in with the registered credentials.
3. The sidebar is automatically trimmed to daily-operation pages only (Dashboard, Products, Categories, Inventory, Sales, Expiration, Settings).
4. Accessing admin-only URLs directly (`/reports`, `/purchases`, `/suppliers`, `/users`) shows an **"Access Denied"** screen.

### Forgot Password

1. Click **"Forgot password?"** on the login screen.
2. Enter the account's email → a reset link is sent.
3. Click the email link → lands on `/reset-password` → set a new password → sign in.

---

## 💻 Running Locally

### Prerequisites

- Node.js 18+ and npm
- A Supabase project (free tier is fine)

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/saristock.git
cd saristock
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Then edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxx
```

You can find both values in **Supabase Dashboard → Settings → API Keys → Publishable and secret API keys**.

### 3. Set up the Supabase database

In **Supabase Dashboard → SQL Editor**, run these scripts **in order**:

1. `supabase/01_schema.sql` — creates all tables, triggers, and helper functions
2. `supabase/02_rls.sql` — enables Row Level Security policies
3. `supabase/03_seed.sql` — inserts realistic sample data (categories, suppliers, ~20 products)

**Important — Table Grants:** After running the scripts, also run this once (Supabase requires explicit table-level grants):

```sql
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
```

### 4. Configure Supabase Auth for localhost

Go to **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `http://localhost:5173`
- **Redirect URLs:**
  ```
  http://localhost:5173
  http://localhost:5173/login
  http://localhost:5173/register
  http://localhost:5173/reset-password
  http://localhost:5173/**
  ```

Also, in **Authentication → Providers → Email**, toggle **"Confirm email" OFF** for smooth local development.

### 5. Run the dev server

```bash
npm run dev
```

Open **http://localhost:5173**.

### 6. Create your first admin

1. Register a new account via `/register` (you'll be an **employee**).
2. In **Supabase → Table Editor → profiles**, find your row and set `role` to `admin`.

Or, via SQL (replace the email):

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
```

3. Log out and back in — the full admin sidebar appears.

---

## ☁️ Deploying to Vercel

You can deploy your own copy in ~5 minutes:

1. Push this repo to GitHub.
2. Go to https://vercel.com/new → **Import** your repo.
3. Use these settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add environment variables (same values as your local `.env`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Click **Deploy**.
6. Copy your new Vercel URL (e.g., `https://your-app.vercel.app`).
7. Update Supabase Auth URL configuration:
   - **Site URL:** `https://your-app.vercel.app`
   - **Redirect URLs:**
     ```
     https://your-app.vercel.app
     https://your-app.vercel.app/login
     https://your-app.vercel.app/register
     https://your-app.vercel.app/reset-password
     https://your-app.vercel.app/**
     ```

The included `vercel.json` already handles SPA rewrites so refreshing on `/products` or `/reports` won't 404.

---

## 📁 Project Structure

```
final-project/
├── supabase/
│   ├── 01_schema.sql        # Tables, indexes, triggers, functions
│   ├── 02_rls.sql           # Row Level Security policies
│   └── 03_seed.sql          # Sample Filipino sari-sari products
├── src/
│   ├── lib/
│   │   ├── supabase.ts      # Supabase client
│   │   ├── utils.ts         # cn(), formatPeso(), formatDate(), etc.
│   │   ├── csv.ts           # CSV download helper
│   │   └── hooks/           # Custom data hooks per page
│   ├── context/
│   │   ├── AuthContext.tsx  # Session + profile + role
│   │   └── ToastContext.tsx # Global notifications
│   ├── components/
│   │   ├── layout/          # AppLayout, Sidebar, Header
│   │   ├── ui/              # Button, Input, Select, Modal, Table, etc.
│   │   ├── dashboard/       # KpiCard, SalesChart, AlertsPanel...
│   │   └── ProtectedRoute.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── ForgotPassword.tsx
│   │   ├── ResetPassword.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Products.tsx
│   │   ├── Categories.tsx
│   │   ├── Inventory.tsx
│   │   ├── Sales.tsx
│   │   ├── Purchases.tsx
│   │   ├── Suppliers.tsx
│   │   ├── Expiration.tsx
│   │   ├── Reports.tsx
│   │   ├── Users.tsx
│   │   └── Settings.tsx
│   ├── types/database.ts    # Shared TypeScript types
│   ├── App.tsx              # Routes
│   ├── main.tsx             # Entry point
│   └── index.css            # Tailwind directives + global styles
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json              # SPA rewrite config
└── vite.config.ts
```

---

## 🔐 Security Notes

- **Row Level Security** is enabled on every table. Access is enforced both in the UI and at the database level.
- The **publishable key** (`VITE_SUPABASE_PUBLISHABLE_KEY`) is safe to expose in the frontend — it is protected by RLS.
- The **secret / service_role key** is **never** used in frontend code.
- `.env` is included in `.gitignore` and must never be committed.
- Admin-only features are gated in **three places**:
  1. Route guards (`<ProtectedRoute adminOnly>`)
  2. Sidebar item visibility
  3. Row Level Security policies

---

## 🧪 Test Accounts

Contact the project owner for admin credentials. Employees must create their own accounts via `/register`.

---

## 📝 Known Limitations

- Users with sales history cannot be hard-deleted (protected by foreign key constraints — archive/inactivate instead).
- "Delete" of an expired product archives it (`is_active = false`) to preserve historical reports.
- Email confirmation is disabled by default for quick onboarding. Enable it in Supabase if needed.
- Free-tier Supabase pauses projects after 7 days of inactivity.

---

## 👥 Project Team

- **Group 4** — SariStock
- Course: BSIT 3
- Academic Year: 2026

---

## 📜 License

Academic project — not for commercial redistribution.
```

---

That covers everything — live usage, local setup, admin bootstrap, deployment, security, and known limitations. Save it at the project root, commit, and push — Vercel will pick it up (no redeploy needed since it's not part of the build, but it'll show in the repo and on the Vercel project page).