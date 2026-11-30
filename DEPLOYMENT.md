# StockFlow Deployment Guide

Architecture: **Frontend on Vercel** | **Backend on Render** | **Database on MongoDB Atlas**

## Prerequisites

- GitHub account
- Vercel account (vercel.com)
- Render account (render.com)
- MongoDB Atlas account (mongodb.com/cloud/atlas)

---

## Step 1: MongoDB Atlas (Database)

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. **Network Access**: Add IP `0.0.0.0/0` (allow all) so Render can connect.
3. **Database Access**: Create a database user (username + password).
4. **Connect**: Choose "Connect your application" → Node.js driver → copy the connection string.

   Format:
   ```
   mongodb+srv:<user>:<password>@cluster.xxxxx.mongodb.net/stockflow?retryWrites=true&w=majority
   ```

5. Save this `MONGO_URI` — you'll add it to Render later.

---

## Step 2: Backend on Render

1. Push your code to GitHub (make sure `.env` is in `.gitignore` — it already is).
2. In Render dashboard: **New → Web Service** → connect your GitHub repo.
3. Configure:
   - **Root Directory**: `server`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Add **Environment Variables** (from `server/.env.example`):

   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `5000` |
   | `MONGO_URI` | your Atlas connection string |
   | `JWT_SECRET` | long random string (e.g. `openssl rand -hex 32`) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_URL` | `https://your-vercel-app.vercel.app` (get this after Step 3) |
   | `GOOGLE_CLIENT_ID` | your Google OAuth web client ID |
   | `RAZORPAY_KEY_ID` | your Razorpay key ID |
   | `RAZORPAY_KEY_SECRET` | your Razorpay key secret |
   | `RAZORPAY_WEBHOOK_SECRET` | (optional) your Razorpay webhook secret |

5. Click **Create Web Service**. Wait for it to deploy.
6. Note your Render URL, e.g. `https://stockflow-api.onrender.com`.

### Health check
Visit `https://your-render-url.onrender.com/api/health` — should return `{ success: true, ... }`.

---

## Step 3: Frontend on Vercel

1. In Vercel dashboard: **Add New → Project** → import your GitHub repo.
2. Configure:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm install && npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
3. Add **Environment Variables**:

   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://your-render-url.onrender.com/api` |
   | `VITE_GOOGLE_CLIENT_ID` | your Google OAuth web client ID |

4. Click **Deploy**.

5. After deploy, note your Vercel URL, e.g. `https://stockflow.vercel.app`.

---

## Step 4: Wire CORS (Backend → Frontend)

1. Go back to your Render service → **Environment**.
2. Update `CLIENT_URL` to your Vercel URL:
   ```
   CLIENT_URL=https://stockflow.vercel.app
   ```
3. Render will auto-redeploy. The server already accepts comma-separated origins in `CLIENT_URL`, so you can add multiple if needed.

---

## Step 5: (Optional) Google Sign-In

Google OAuth requires authorized origins/redirect URIs:

- **Authorized JavaScript origins**: `https://stockflow.vercel.app`
- **Authorized redirect URIs**: `https://stockflow-api.onrender.com/api/auth/google/callback`

Set these in the [Google Cloud Console](https://console.cloud.google.com/) under your OAuth 2.0 Client ID.

---

## Step 6: (Optional) Razorpay Webhook

If using Razorpay payments, add a webhook URL in the Razorpay dashboard:

```
https://your-render-url.onrender.com/api/payments/webhook
```

Set `RAZORPAY_WEBHOOK_SECRET` in Render env vars to match.

---

## File Summary

| File | Purpose |
|------|---------|
| `client/vercel.json` | Vercel build config for the Vite frontend |
| `render.yaml` | Render blueprint for the Node backend |
| `server/.env.example` | Backend env vars reference |
| `client/.env.example` | Frontend env vars reference |

## Troubleshooting

- **CORS errors**: Ensure `CLIENT_URL` on Render matches your Vercel URL exactly (no trailing slash).
- **401 on API calls**: Ensure `VITE_API_URL` on Vercel points to your Render URL and includes `/api`.
- **MongoDB connection fails**: Whitelist `0.0.0.0/0` in Atlas Network Access; verify `MONGO_URI` credentials.
- **Build fails on Vercel**: Ensure `client/package.json` has `"build": "vite build"` (it does).
