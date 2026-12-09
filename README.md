# MeatHub Enterprise — Full-Stack Meat Business Management & Online Ordering System

**Tagline:** *Fresh Cuts. Quality Meat. Easy Ordering.*

MeatHub Enterprise is a complete full-stack web application built for **GitHub + Vercel + TiDB Cloud** (with an automatic `localStorage` fallback when opened offline as a static preview).

---

## Project Architecture

- **`public/`** — Desktop-first web frontend (`index.html`, `styles.css`, `data.js`, `api-client.js`, `admin.js`, `customer.js`, `app.js`, and 50 Philippine meat & poultry product images under `public/images/products/`).
- **`api/`** — Vercel Node.js Serverless Functions (`/api/health`, `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/bootstrap`, `/api/products`, `/api/categories`, `/api/customers`, `/api/staff`, `/api/orders`, `/api/transactions`, `/api/inventory`, `/api/settings`).
- **`server.js`** — Standalone Express server wrapping the same `/api/*` handlers and serving `public/` for local Node.js hosting.
- **`db/schema.sql` & `db/init.js`** — TiDB Cloud (MySQL-compatible over TLS) schema and automatic seeder.

---

## Role-Based Dashboards & Seeded Accounts

All four roles have separate workspaces/dashboards. Seeded accounts are stored in TiDB Cloud and protected from deletion, and are **hidden** on the login page:

| Role | Email / Username | Password | Workspace |
|---|---|---|---|
| **Admin** | `Admin@gmail.com` | `admin123` | Admin Panel (Full Control: Products, Categories, Customers, Orders, Transactions, Inventory, Staff Management, Reports, Settings) |
| **Manager** | `Manager@gmail.com` | `manager123` | Manager Operations Dashboard (KPIs, Fulfillment, Inventory Valuation, Staff Overview, Reports) |
| **Staff** | `Staff@gmail.com` | `staff123` | Staff Counter Dashboard (Order Queue, Status Updates, Walk-in Transactions, Stock In/Out) |
| **Customer** | Self-registration via **Create Customer Account** on Login page | User-defined | Customer Storefront (50 Philippine Products, Cart, Checkout, My Orders Timeline, My Account) |

---

## Deploying to TiDB Cloud + GitHub + Vercel

### 1. Create Your TiDB Cloud Serverless Cluster
1. Log in to [TiDB Cloud](https://tidbcloud.com/) and create a **Serverless** cluster.
2. Create a database named `meathub_enterprise` (or use your default database).
3. Copy your **Host**, **Port** (`4000`), **User**, and **Password** from the **Connect** dialog.
4. *(Optional)* Run `db/schema.sql` in the TiDB Cloud SQL Editor — or skip this step because the backend automatically runs `CREATE TABLE IF NOT EXISTS` and seeds all 50 products + the 3 system accounts on first `/api/health` or login request!

### 2. Push to GitHub
Upload or push the `MeatHub_Enterprise` folder contents to a new GitHub repository:
```bash
git init
git add .
git commit -m "Initial MeatHub Enterprise full-stack release"
git branch -M main
git remote add origin https://github.com/<your-username>/meathub-enterprise.git
git push -u origin main
```

### 3. Deploy on Vercel
1. Go to [Vercel](https://vercel.com/new) and import your GitHub repository.
2. Keep the Framework Preset as **Other** (zero-config automatically serves `public/` and deploys `api/**/*.js`).
3. Add these **Environment Variables** in Vercel Project Settings:
   - `TIDB_HOST` = `gateway01.<region>.prod.aws.tidbcloud.com`
   - `TIDB_PORT` = `4000`
   - `TIDB_USER` = `<prefix>.root`
   - `TIDB_PASSWORD` = `<your-tidb-password>`
   - `TIDB_DATABASE` = `meathub_enterprise`
   - `TIDB_SSL` = `true`
   - `AUTH_SECRET` = `<long-random-secret-string>`
4. Click **Deploy**. Visit `https://<your-app>.vercel.app/api/health` to confirm `{"ok":true,"mode":"tidb-cloud","db":true}`.

---

## Running Locally (Node.js)
```bash
npm install
cp .env.example .env
# Edit .env with your TiDB Cloud credentials
npm run db:init
npm start
```
Then open `http://localhost:3000`.
