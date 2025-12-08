# Logicus-Core ERP - Startup Guide

**Status**: ✅ Ready to Start (Configuration Complete)

---

## 📋 Quick Start (2 Steps)

### Step 1: Start the Backend
```bash
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\backend
npm run start:prod
```

**Expected Output:**
```
[Nest] 12345 - 12/02/2025, 10:30:00 PM   LOG [NestFactory] Starting Nest application...
[Nest] 12345 - 12/02/2025, 10:30:02 PM   LOG [InstanceLoader] TypeOrmModule dependencies initialized
✅ Server running on http://localhost:3000
```

### Step 2: Start the Frontend (in a new terminal)
```bash
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\frontend
npm run dev
```

**Expected Output:**
```
VITE v5.0.0  ready in 234 ms

➜  Local:   http://localhost:5173/
```

---

## 🌐 Access the Application

**Frontend**: http://localhost:5173/
**Backend API**: http://localhost:3000/api

---

## 🔑 Login Credentials

Use your Supabase account credentials to login:
- **Email**: (Your Supabase user email)
- **Password**: (Your Supabase password)

---

## ✅ Configuration Status

### Environment Files
- ✅ Backend `.env` - Configured with Supabase keys
- ✅ Frontend `.env.local` - Configured with Supabase keys
- ✅ JWT Secret - Set to Supabase JWT secret
- ✅ Database URL - Configured for Supabase PostgreSQL

### Credentials
- ✅ VITE_SUPABASE_URL: `https://tlybopyxnhpddxqoqwxb.supabase.co`
- ✅ VITE_SUPABASE_ANON_KEY: Configured
- ✅ SUPABASE_KEY: Configured
- ✅ DATABASE_URL: `postgresql://postgres.tlybopyxnhpddxqoqwxb:***@db.tlybopyxnhpddxqoqwxb.supabase.co:5432/postgres`
- ✅ JWT_SECRET: Configured with Supabase JWT

---

## 📦 What's Installed

### Backend
- ✅ 1,093 npm packages installed
- ✅ Prisma Client generated
- ✅ NestJS framework ready
- ✅ PostgreSQL driver ready
- ✅ 75+ API endpoints available

### Frontend
- ✅ React with TypeScript
- ✅ Vite bundler
- ✅ Tailwind CSS
- ✅ Recharts for visualizations
- ✅ 10+ UI components
- ✅ 5+ feature pages

---

## 🎯 Core Features Available

### CRM Module (75+ Endpoints)
- ✅ Account Management (CRUD, health scoring, CLV)
- ✅ Lead Management (4D scoring, BANT qualification)
- ✅ Opportunity Pipeline (multi-stage sales pipeline)
- ✅ Contact Management (hierarchy, relationship tracking)
- ✅ Activity Tracking (omnichannel interactions)
- ✅ Task Management (task lifecycle)
- ✅ Segmentation (RFM, behavioral, value-based)
- ✅ Customer 360 (unified customer view)

### Accounting Module (30+ Endpoints)
- ✅ Invoice Management (CRUD, payment tracking)
- ✅ Chart of Accounts (general ledger setup)
- ✅ Journal Entries (double-entry bookkeeping)
- ✅ Financial Reports (P&L, Balance Sheet, Cash Flow)
- ✅ Tax Calculation (multi-jurisdiction support)
- ✅ Financial Ratios (liquidity, solvency, profitability)

### Frontend Pages
- ✅ CRM Dashboard
- ✅ Accounting Dashboard
- ✅ Lead Management
- ✅ Account Management
- ✅ Opportunity/Pipeline Management
- ✅ Invoice Management
- ✅ Responsive Layout with Navigation

---

## 🔧 Troubleshooting

### Frontend Won't Start
```bash
# Clear cache and reinstall
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\frontend
del node_modules package-lock.json -Force -Recurse
npm install
npm run dev
```

### Backend Won't Start
```bash
# Clear cache and reinstall
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\backend
del node_modules package-lock.json -Force -Recurse
npm install
npm run start:prod
```

### Database Connection Issues
If you see database errors, make sure:
1. Supabase project is running (check dashboard)
2. DATABASE_URL is correct in `.env`
3. Your network allows outbound connections to Supabase

### Port Already in Use
If ports 3000 or 5173 are already in use, you can change them:

**Backend** (in `.env`):
```env
PORT=3001
```

**Frontend** (in `vite.config.ts`):
```typescript
server: {
  port: 5174
}
```

---

## 📚 API Documentation

### CRM Endpoints Examples

**Get All Accounts:**
```bash
curl -X GET http://localhost:3000/api/crm/accounts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Create New Lead:**
```bash
curl -X POST http://localhost:3000/api/crm/leads \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"John","lastName":"Doe","email":"john@example.com","company":"Acme"}'
```

**Get Financial Reports:**
```bash
curl -X GET http://localhost:3000/api/accounting/reports/consolidated \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 🚀 Development Commands

### Backend
```bash
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\backend

# Development mode (with auto-reload)
npm run start:dev

# Production mode
npm run start:prod

# Build only
npm run build

# Run tests
npm test

# Database schema validation
npx prisma validate

# View database with Prisma Studio
npx prisma studio
```

### Frontend
```bash
cd C:\Dev\workspace\projects\active\Logicus-Core\apps\frontend

# Development mode (with hot reload)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

---

## 📊 System Architecture

```
┌─────────────────────────────────────────────────┐
│          Frontend (React + Vite)                │
│  - CRM Dashboard                                │
│  - Accounting Dashboard                         │
│  - Lead/Account/Opportunity Management          │
│  - Invoice Management                           │
│  - Responsive UI Components                     │
└────────────────┬────────────────────────────────┘
                 │ (http://localhost:3000/api)
                 ↓
┌─────────────────────────────────────────────────┐
│      Backend (NestJS + Prisma)                  │
│  - 75+ CRM API Endpoints                        │
│  - 30+ Accounting API Endpoints                 │
│  - Multi-tenant Architecture                    │
│  - JWT Authentication                           │
│  - Database Management                          │
└────────────────┬────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────┐
│    PostgreSQL Database (Supabase)               │
│  - Multi-schema (shared + public)               │
│  - 38+ Prisma Models                            │
│  - 40+ Strategic Indexes                        │
└─────────────────────────────────────────────────┘
```

---

## ✨ Next Steps

1. **Start Backend**: `npm run start:prod` (in apps/backend)
2. **Start Frontend**: `npm run dev` (in apps/frontend)
3. **Open Browser**: http://localhost:5173
4. **Login**: Use your Supabase credentials
5. **Explore**: Navigate through dashboards and features
6. **Create Data**: Start adding accounts, leads, invoices

---

## 📞 Support

### Common Issues

**Q: Frontend can't reach backend API**
- A: Make sure backend is running on port 3000
- A: Check VITE_API_URL in `.env.local`

**Q: Login page not working**
- A: Check Supabase credentials in `.env.local`
- A: Make sure Supabase project is active

**Q: Database errors**
- A: Verify DATABASE_URL in backend `.env`
- A: Check Supabase database is accessible

**Q: Migrations haven't run**
- A: Run manually: `npx prisma migrate deploy` in backend folder
- A: Or migrations will run automatically on backend start

---

## 🎉 You're All Set!

Your Logicus-Core ERP system is ready to use. Start the backend and frontend, and begin managing your CRM and accounting operations!

**Happy coding!** 🚀
