# Inventory Manager

Full-stack inventory management app: React (Vite) frontend, Node.js/Express backend, MongoDB.

## Features

- Email/password auth with bcrypt-hashed passwords, httpOnly JWT cookies, account lockout after repeated failed logins, rate-limited auth endpoints
- **Admin-approved accounts only.** Self-registration creates a *pending* request, not a usable account. An admin must approve it (and can assign the `admin` or `employee` role) before the person can log in at all. The very first account ever created bootstraps as an approved admin.
- Only two roles exist app-wide: `admin` and `employee`. There is no anonymous or public access to anything — every route, including QR scans, requires a logged-in admin/employee session.
- Dashboard grid of items (thumbnail, name, price, quantity) with search, low-stock filter, and pagination
- Item detail page: edit price, quantity, description
- Every price/quantity/description change is diffed and written to an **immutable** ChangeLog collection with user id, timestamp, and exact old/new values
- One QR code per item that never needs regenerating: it encodes a stable URL (`/scan/:qrToken`) that always resolves to the item's *current* price and quantity, read live from MongoDB. Scanning it opens the frontend app, which requires login — so only admin/employee accounts ever see what's behind the code.
- Soft-delete (archive) only, so history is preserved forever

## Project structure

```
backend/
  config/       env validation, MongoDB connection
  models/       User, Item, ChangeLog (Mongoose schemas)
  controllers/  auth, items, QR generation/resolution
  routes/       Express routers
  middleware/   JWT auth, role checks, rate limiting, validation, error handling
  utils/        token signing, QR generation, async wrapper
  app.js        Express app (security middleware, route mounting)
  server.js     entry point

frontend/
  src/
    components/ ItemCard, Navbar, PrivateRoute
    pages/      Login, Register, Dashboard, ItemDetail
    context/    AuthContext (global auth state)
    services/   api.js (axios instance)
```

## Setup

### Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGODB_URI and a real JWT_SECRET (32+ random chars)
npm install
npm run dev
```

Generate a strong secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Frontend

```bash
cd frontend
cp .env.example .env
# edit .env if your API isn't on localhost:5000
npm install
npm run dev
```

The first user to register automatically becomes `admin` and is auto-approved; everyone after that is submitted as an `employee` request with `status: pending` and cannot log in until an admin approves them from the **Pending approvals** page (visible in the navbar for admins). An admin can assign either role (`admin` or `employee`) at approval time.

## Deployment notes

- **Backend**: deploy to any Node host (Render, Railway, Fly.io, EC2, etc.). Set all `.env` vars in the platform's environment config — never commit `.env`. Point `MONGODB_URI` at MongoDB Atlas or a managed instance. Set `PUBLIC_APP_URL` to your deployed frontend URL (this is what gets embedded in every QR code).
- **Frontend**: `npm run build` in `frontend/` produces a static `dist/` folder — deploy to Vercel, Netlify, or serve via nginx/S3+CloudFront. Set `VITE_API_BASE_URL` to your deployed backend's `/api` URL at build time.
- **CORS**: the backend only allows requests from `CLIENT_URL` — set it to your deployed frontend origin.
- **Cookies**: in production (`NODE_ENV=production`), the auth cookie is marked `secure`, so the backend must be served over HTTPS.
- **Database**: add a MongoDB user with least-privilege access scoped to the `inventory_app` database only.

## API overview

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | none | Request an account (pending until admin approval; the first-ever user is auto-approved as admin) |
| POST | `/api/auth/login` | none | Log in (blocked with a clear message if the account is still pending or was rejected) |
| POST | `/api/auth/logout` | required | Log out |
| GET | `/api/auth/me` | required | Current user |
| GET | `/api/auth/pending-users` | admin | List accounts awaiting approval |
| PATCH | `/api/auth/users/:id/review` | admin | Approve (with role) or reject a pending account |
| GET | `/api/items` | required | List items (search, pagination, low-stock filter) |
| POST | `/api/items` | required | Create item |
| GET | `/api/items/:id` | required | Get one item |
| PATCH | `/api/items/:id` | required | Update item (auto-logs each changed field) |
| DELETE | `/api/items/:id` | admin | Archive item |
| GET | `/api/items/:id/history` | required | Paginated change log for the item |
| GET | `/api/items/:id/qrcode` | required | QR as base64 PNG data URL |
| GET | `/api/items/:id/qrcode/download` | required | QR as downloadable PNG |
| GET | `/api/items/scan/:token` | required (admin/employee) | What the physical QR code resolves to — no longer public |
