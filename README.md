# MMC – Smart Money Management & Business Expense Control

React + Vite + Tailwind + Chart.js (client) · Node.js + Express + MongoDB/Mongoose (server)
பயன்பாடு: sales, payments, expenses, products, reports, users (admin approval), audit, settings.

## 1. Run on Windows + VS Code 

1. Install **Node.js LTS** (nodejs.org) and **MongoDB Community** (or free MongoDB Atlas; paste its URI in `MONGO_URI`).
2. Unzip, open the `mmc` folder in VS Code → Terminal → New Terminal.
3. Server setup:
   ```
   cd server
   copy .env.example .env
   npm install
   ```
   Open `server/.env` and set:
   - `JWT_SECRET` → run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and paste the result
   - `SUPER_ADMIN_EMAIL` and a strong `SUPER_ADMIN_PASSWORD` (your own!)
4. Create the first Super Admin (+ optional demo data):
   ```
   npm run seed
   npm run seed:demo
   ```
5. Start server: `npm run dev` → http://localhost:5000/api/v1/health
6. Second terminal – client:
   ```
   cd client
   npm install
   npm run dev
   ```
7. Open **http://localhost:5173** and log in with the Super Admin email/password.

## 2. Production (one server)
```
cd client && npm run build
cd ../server && set NODE_ENV=production && npm start
```
Express serves the built React app. Use HTTPS (Nginx/Render/Railway/Azure) – cookies become `Secure` automatically in production.

## 3. Folder structure
```
mmc/
├─ server/src/
│  ├─ app.js            security middleware + routes
│  ├─ server.js         DB connection + start
│  ├─ config/permissions.js   ROLE → MODULE → ACTION matrix
│  ├─ middleware/       auth (protect, can), validate, error
│  ├─ models/           User Product Sale Payment Expense Audit Setting
│  ├─ routes/           auth users sales payments expenses products dashboard reports audit settings
│  ├─ utils/            helpers, audit, upload, sales sync
│  └─ scripts/seed.js   first Super Admin + demo data
└─ client/src/
   ├─ App.jsx, AuthContext.jsx, api.js, hooks.js
   ├─ components/       Layout (sidebar), ui, DataPage, PaymentModal
   └─ pages/            Auth Dashboard Sales Payments Expenses Products Reports Users Audit Settings
```

## 4. Role matrix (backend enforced)
| Module | Super Admin / Admin | Manager | Staff | Viewer |
|---|---|---|---|---|
| Dashboard | R | R | R | R |
| Sales | all | all (cancel too) | read/create/edit | read |
| Payments | all (void) | all (void) | read/create | read |
| Expenses | all | all | read/create | read |
| Products | all | all | read | read |
| Reports | all | read | – | read |
| Users, Audit, Settings | all | – | – | – |

## 5. Security built in
- bcrypt (cost 12) password hashing, strong-password rule, 5 failed logins → 15 min lock
- JWT in **httpOnly + SameSite + Secure(prod)** cookie (not readable by JavaScript); sessions end when a user is suspended / role changed / password changed
- Public registration always creates `viewer` + `pending`; admin approves. Super Admin only via `npm run seed`
- Backend permission check on every route; Zod validation on every input; Mongo operator injection cleaned
- Helmet headers, CORS limited to `CLIENT_URL`, rate limits, CSRF header guard, 100 kb body limit
- Receipts: JPG/PNG/PDF only, 3 MB, random file name, served only to authorised users
- Audit log is append-only (no API and no model method can edit/delete)
- Safe errors (no stack traces), request IDs in logs and responses
- CSV export protects against formula injection
- Payment reference field rejects long digit strings (card/account numbers)

## 6. Postman quick test
1. `POST http://localhost:5000/api/v1/auth/login` body JSON `{"email":"...","password":"..."}` + header `X-Requested-With: MMC` (Postman stores the cookie).
2. `GET /api/v1/dashboard` → data. Remove cookie → 401.
3. Register a user, then as admin `PATCH /api/v1/users/:id/status` `{"status":"active"}`.
4. Log in as `viewer` and try `POST /api/v1/sales` → 403.

## 7. Backup & recovery
`mongodump --uri="<MONGO_URI>" --out backup-YYYY-MM-DD` daily; restore with `mongorestore`. Back up `server/uploads/` too. Atlas: enable automated backups. Create a DB user without delete rights on the `audits` collection for extra protection.

## 8. Not included yet (honest list)
- Email sending for password reset (link prints in the server console in development; add nodemailer + SMTP for production)
- External integrations (API keys, webhooks, payment gateway) – the backend is versioned (`/api/v1`) and modular, ready to extend
- Automated tests; add Jest + Supertest next
