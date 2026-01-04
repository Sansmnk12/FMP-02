# FMP Workshop Registration (Supabase + GitHub Pages)

This is a **mobile-friendly** registration site:
- 3 days (Day 1 / Day 2 / Day 3)
- 3 workshops (Workshop 1 / 2 / 3)
- 4 time slots per day (edit in `config.js`)
- **Capacity per session = 20**
- Shows **spots left** before submit
- **No Edge Functions**
- Admin login + Excel export

---

## 0) What you need
- A Supabase project
- A GitHub repo (for GitHub Pages)

---

## 1) Supabase setup (Explain like you’re 5)

### Step A — Create a project
1. Go to Supabase → New project
2. Wait for it to finish

### Step B — Run the database SQL
1. Supabase Dashboard → **SQL Editor**
2. Open `supabase.sql`
3. Replace:
   - `YOUR_ADMIN_EMAIL_HERE` with your admin email
4. Paste the SQL and **Run**

✅ This creates:
- `sessions` table (all day/workshop/time combinations)
- `registrations` table
- `admins` table (who can see/export)
- A function `register_for_session()` that stops overbooking (20 max)

### Step C — Get your API keys
Supabase Dashboard → **Project Settings → API**
Copy:
- Project URL
- `anon public` key

---

## 2) Put your Supabase keys in the website

Open `config.js` and paste:

```js
export const SUPABASE_URL = "https://xxxxx.supabase.co";
export const SUPABASE_ANON_KEY = "eyJ....";
```

---

## 3) Replace the logo
Replace:
`/assets/logo.png`

Keep the same filename.

---

## 4) Test locally (fast)
Just open `index.html` using a simple local server.

If you have VS Code:
- Install “Live Server”
- Right click `index.html` → Open with Live Server

(Opening HTML directly without a server can break module imports in some browsers.)

---

## 5) Deploy on GitHub Pages

1. Create a GitHub repo
2. Upload all these files to the repo
3. GitHub → Settings → Pages
4. Source: **Deploy from branch**
5. Branch: `main` / folder: `/root`

Your site will be live.

---

## 6) IMPORTANT: Supabase Auth Redirect URLs (Admin login)
Supabase Dashboard → **Authentication → URL Configuration**

Add your GitHub Pages URL:
- `https://YOURNAME.github.io/YOURREPO`

Also add:
- `https://YOURNAME.github.io/YOURREPO/admin.html`

This avoids login weirdness.

---

## 7) Admin usage

### Login/Register
- Open: `admin.html`
- Login with your admin email/password

### Approving new admins
If someone registers as admin, they will be **NOT approved**.
You approve them in Supabase:
- Table Editor → `admins`
- Set `approved = true`

### Export Excel
Admin panel → **Export Excel**

---

## Customize
- Edit time slots in `config.js`
- Edit workshops/days in `config.js`
- UI styling in `styles.css`

---

## Files
- `index.html` — registration
- `thankyou.html` — thank you page
- `admin.html` — admin panel (login + export)
- `main.js` — registration logic
- `admin.js` — admin logic + excel export
- `supabase.sql` — database + RLS + anti-overbooking function
