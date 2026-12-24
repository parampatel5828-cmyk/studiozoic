# STUDIOZOIC — Production Deployment Guide (GitHub + Vercel)

This guide covers deploying **STUDIOZOIC®** (`Next.js 16 App Router`) to **Vercel** via **GitHub**.

---

## 1. Push the Project to GitHub

From `C:\Users\param\studiozoic`:

```bash
git init
git add .
git status
```

Verify that **no `.env` or `.env.local` files** appear in `git status` (only `.env.example` should be tracked).

Commit and push to your GitHub repository:

```bash
git commit -m "chore: prepare Studiozoic production release"
git branch -M main
git remote add origin https://github.com/<your-org-or-user>/<your-repo>.git
git push -u origin main
```

---

## 2. Import Repository into Vercel

1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Select **Import Git Repository** and authorize access to your GitHub repository.
3. Choose the repository containing `studiozoic`.

---

## 3. Framework Preset & Build Settings

- **Framework Preset:** `Next.js` (auto-detected)
- **Root Directory:** `./` (leave as repository root, or set to the subfolder if nested in a monorepo)
- **Build Command:** `next build` (default)
- **Output Directory:** `.next` (default)
- **Install Command:** `npm install` (uses `package-lock.json`)
- **Node.js Version:** `20.x` or `22.x` (supported LTS in Vercel Project Settings → General → Node.js Version)

---

## 4. Environment Variables

Configure these in **Vercel Project → Settings → Environment Variables** (for `Production` and `Preview`):

### Required for Contact Form Email Delivery (`/api/contact`)
| Variable | Description | Scope |
| --- | --- | --- |
| `RESEND_API_KEY` | Your Resend API key (`re_...`) | Server-only |
| `CONTACT_EMAIL` | Destination inbox receiving project inquiries | Server-only |
| `FROM_EMAIL` | Verified sender address in Resend (e.g. `Studiozoic <noreply@yourdomain.com>`) | Server-only |

*(Alternatively, if using SMTP instead of Resend, set `CONTACT_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`.)*

> **Important:** Until `RESEND_API_KEY`, `CONTACT_EMAIL`, and `FROM_EMAIL` are configured, `/api/contact` validates submissions and returns HTTP `503` (`TRANSPORT_UNCONFIGURED`) rather than falsely reporting delivery.

### Optional Public Studio Channels & Canonical URL
| Variable | Description | Scope |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Full canonical production URL (e.g. `https://studiozoic.com`) | Public |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact email displayed in Contact/Footer | Public |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Public Instagram profile URL | Public |
| `NEXT_PUBLIC_INSTAGRAM_HANDLE` | Display handle (e.g. `@studiozoic`) | Public |

---

## 5. Deploy

1. Click **Deploy** in Vercel.
2. Vercel runs `npm install` and `next build`, automatically provisioning:
   - Static prerendered pages (`/`, `/work/object-001`, `/work/form-002`, `/work/alter-003`, `/work/after-004`)
   - Dynamic OG image (`/opengraph-image`), `robots.txt`, and `sitemap.xml`
   - Serverless API route (`/api/contact`)
3. Subsequent pushes to `main` trigger production deployments; pull requests and feature branches automatically generate Vercel **Preview Deployments**.

---

## 6. Connect a Custom Domain

1. Open **Vercel Project → Settings → Domains**.
2. Add your domain (e.g. `studiozoic.com` and `www.studiozoic.com`).
3. Update DNS records at your registrar as instructed by Vercel (`A` record to `76.76.21.21` or `CNAME` to `cname.vercel-dns.com`).
4. Once SSL issues automatically, set `NEXT_PUBLIC_SITE_URL=https://studiozoic.com` in Vercel Environment Variables and trigger a **Redeploy** so `sitemap.xml`, `robots.txt`, and canonical metadata point to your custom domain.

---

## 7. Troubleshooting Common Issues

- **Contact form returns `503 TRANSPORT_UNCONFIGURED`:**
  Verify `RESEND_API_KEY`, `CONTACT_EMAIL`, and `FROM_EMAIL` are set in Vercel Environment Variables for the active environment (`Production` or `Preview`) and redeploy.
- **Resend rejects sender (`502 DELIVERY_FAILED`):**
  Ensure `FROM_EMAIL` uses a domain verified in your Resend dashboard.
- **Rate limit (`429 RATE_LIMITED`) during rapid testing:**
  `/api/contact` limits bursts to 5 requests per 10 minutes per IP. For multi-region distributed rate limiting at scale, plug an Upstash Redis store into `src/lib/rateLimit.ts`.
- **3D scenes show fallback visual on a visitor's device:**
  Expected behavior when WebGL2 is disabled/unsupported or `prefers-reduced-motion: reduce` is enabled on the OS.
