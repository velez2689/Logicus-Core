# Logicus-Core ERP - Complete System Setup Guide

**What Keys & Configuration You Need**

---

## 🔑 Required Keys & Credentials

### 1. **Supabase Auth Keys** (REQUIRED for Authentication)

Supabase provides the authentication layer for your system.

#### How to Get Supabase Keys:
1. Go to https://supabase.com
2. Create a new project
3. Navigate to **Project Settings → API**
4. Copy these keys:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...your-anon-key...
```

5. Also in backend `.env`:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=eyJhbGc...your-service-role-key...
JWT_SECRET=your-jwt-secret-key
```

**Cost**: Free tier available (up to 500 MB database)

---

### 2. **PostgreSQL Database** (REQUIRED for Data Storage)

PostgreSQL stores all your business data (accounts, invoices, leads, etc).

#### Options:

**A) Local PostgreSQL (Development)**
```bash
# Install PostgreSQL
brew install postgresql  # macOS
sudo apt-get install postgresql  # Linux
choco install postgresql  # Windows

# Create database
createdb logicus_core

# Connection string
DATABASE_URL=postgresql://username:password@localhost:5432/logicus_core
```

**B) Supabase PostgreSQL (Recommended - Free tier)**
- Comes free with Supabase account (500 MB)
- No installation needed
- Automatically configured

**C) Managed Services (Production)**
- **AWS RDS**: $11-100+/month
- **DigitalOcean**: $9-48/month
- **Azure Database**: $10-50/month
- **Google Cloud SQL**: $7-50/month

**Cost**: Free (Supabase) to $50+/month (managed)

---

### 3. **JWT Secret** (REQUIRED for Token Security)

A secret key for signing JWT tokens.

#### Generate JWT Secret:
```bash
# Using OpenSSL
openssl rand -base64 32

# Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Result example:
JWT_SECRET=a7f9e2c1d4b8f3a6e9c2f5b8d1a4e7f0c3b6e9a2d5f8c1b4e7a0d3f6c9b2e5
```

Add to `.env`:
```env
JWT_SECRET=your-generated-secret-key
```

**Cost**: Free (generate yourself)

---

### 4. **Email Service** (OPTIONAL - For Notifications)

Send email notifications (invoices, alerts, confirmations).

#### Options:

**A) Supabase Email (Free)**
- Included with Supabase
- 50 emails/month free

**B) SendGrid**
- $20-80/month
- 100K emails/month
- Sign up: https://sendgrid.com

**C) Mailgun**
- $20-99/month
- 50K emails/month
- Sign up: https://mailgun.com

**D) AWS SES**
- $0.10 per 1,000 emails
- Cheapest at scale
- Sign up: https://aws.amazon.com/ses

**Cost**: Free to $100/month (depending on volume)

---

### 5. **AWS S3** (OPTIONAL - For File Storage)

Store documents, invoices, attachments in cloud storage.

#### How to Get AWS S3 Keys:
1. Go to https://aws.amazon.com
2. Create account (free tier available)
3. Go to **IAM → Users → Add User**
4. Create S3 access keys
5. Attach S3 permissions

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_S3_BUCKET=logicus-core-documents
```

**Cost**: Free tier (5 GB) to $0.023 per GB

---

### 6. **Stripe** (OPTIONAL - For Payment Processing)

Accept payments for invoices directly in the system.

#### How to Get Stripe Keys:
1. Go to https://stripe.com
2. Create account
3. Go to **Developers → API Keys**
4. Copy keys:

```env
VITE_STRIPE_PUBLIC_KEY=pk_live_abc123...
STRIPE_SECRET_KEY=sk_live_xyz789...
```

**Cost**: 2.9% + $0.30 per transaction

---

### 7. **Twilio** (OPTIONAL - For SMS Notifications)

Send SMS alerts (task reminders, invoice due dates, etc).

#### How to Get Twilio Keys:
1. Go to https://twilio.com
2. Create account
3. Go to **Console → Account SID and Auth Token**

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
```

**Cost**: $0.0075-0.015 per SMS

---

## 📋 Complete `.env` File (Backend)

```env
# ============================================================================
# DATABASE (REQUIRED)
# ============================================================================
DATABASE_URL=postgresql://username:password@localhost:5432/logicus_core

# ============================================================================
# AUTHENTICATION (REQUIRED)
# ============================================================================
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=eyJhbGc...your-service-role-key...
JWT_SECRET=a7f9e2c1d4b8f3a6e9c2f5b8d1a4e7f0c3b6e9a2d5f8c1b4e7a0d3f6c9b2e5

# ============================================================================
# APPLICATION (REQUIRED)
# ============================================================================
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# ============================================================================
# OPTIONAL: EMAIL SERVICE
# ============================================================================
# SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxx

# ============================================================================
# OPTIONAL: FILE STORAGE
# ============================================================================
# AWS_REGION=us-east-1
# AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
# AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
# AWS_S3_BUCKET=logicus-core-documents

# ============================================================================
# OPTIONAL: PAYMENT PROCESSING
# ============================================================================
# STRIPE_SECRET_KEY=sk_live_abc123...

# ============================================================================
# OPTIONAL: SMS NOTIFICATIONS
# ============================================================================
# TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
# TWILIO_AUTH_TOKEN=your_auth_token_here
# TWILIO_PHONE_NUMBER=+1234567890

# ============================================================================
# OPTIONAL: CORS & SECURITY
# ============================================================================
# CORS_ORIGIN=http://localhost:3000,https://yourdomain.com
# API_PREFIX=/api
```

---

## 📋 Complete `.env.local` File (Frontend)

```env
# ============================================================================
# SUPABASE (REQUIRED - From Supabase Dashboard)
# ============================================================================
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...your-anon-key...

# ============================================================================
# API (REQUIRED - Backend URL)
# ============================================================================
VITE_API_URL=http://localhost:3000/api
VITE_API_TIMEOUT=30000

# ============================================================================
# OPTIONAL: STRIPE
# ============================================================================
# VITE_STRIPE_PUBLIC_KEY=pk_live_abc123...

# ============================================================================
# OPTIONAL: SENTRY ERROR TRACKING
# ============================================================================
# VITE_SENTRY_DSN=https://xxxxx@xxxxx.ingest.sentry.io/xxxxx
```

---

## 🚀 Quick Setup Steps

### Minimum Setup (Core Functionality)
Only need 2 things:

1. **Supabase Account** (5 minutes)
   - Sign up at https://supabase.com
   - Create project
   - Copy 2 keys

2. **PostgreSQL Database**
   - Use Supabase's included database (easiest)
   - Or install locally

**Result**: Full working CRM + Accounting system

### Full Setup (All Features)
If you want everything:

1. ✅ Supabase (Auth + Database)
2. ✅ JWT Secret (generate yourself)
3. ✅ SendGrid (email notifications)
4. ✅ AWS S3 (document storage)
5. ✅ Stripe (payment processing)
6. ✅ Twilio (SMS alerts)

**Result**: Complete enterprise system

---

## 💰 Cost Breakdown

### Minimum Setup (Monthly)
```
Supabase Free Tier:  $0
Database (Supabase): $0
Total:               $0/month
```

### Production Setup (Monthly)
```
Supabase Pro:        $25
AWS S3:              ~$10 (for documents)
SendGrid:            $20 (minimum)
Stripe:              2.9% + $0.30 per transaction
Twilio:              ~$5
Total:               ~$60-80/month (+ transactions)
```

### Enterprise Setup (Monthly)
```
Supabase:            $25+
Database (RDS):      $50-150
Email (SendGrid):    $100+
S3 Storage:          $20-50
Stripe:              2.9% + $0.30
Monitoring:          $20-50
Total:               $215-350+/month
```

---

## 🔄 Integration Checklist

### Phase 1: Core System (REQUIRED)
- [ ] Create Supabase account
- [ ] Copy Supabase keys to `.env` files
- [ ] Create PostgreSQL database
- [ ] Generate JWT secret
- [ ] Start backend
- [ ] Start frontend
- [ ] Test login

### Phase 2: Enhanced Features (OPTIONAL)
- [ ] Set up SendGrid for emails
- [ ] Configure AWS S3 bucket
- [ ] Add Stripe for payments
- [ ] Set up Twilio for SMS
- [ ] Test each integration

### Phase 3: Production (OPTIONAL)
- [ ] Upgrade Supabase to Pro plan
- [ ] Set up managed PostgreSQL (RDS/Azure)
- [ ] Configure CDN for assets
- [ ] Set up monitoring (Sentry/DataDog)
- [ ] Deploy to production

---

## 🧪 Testing without Keys

Want to test before setting up keys? You can:

1. **Skip Email**: Use in-app notifications only
2. **Skip S3**: Store files locally
3. **Skip Stripe**: Use invoice tracking without payments
4. **Skip Twilio**: Use in-app reminders
5. **Skip Supabase**: Use local auth (development only)

The system works with just:
- ✅ PostgreSQL (required)
- ✅ Backend running
- ✅ Frontend running

---

## ✅ Final Checklist

**Absolutely Required:**
- [ ] PostgreSQL database connection working
- [ ] Supabase account created
- [ ] Backend `.env` configured with Supabase + DB keys
- [ ] Frontend `.env.local` configured with Supabase keys
- [ ] JWT_SECRET generated and set

**Highly Recommended:**
- [ ] SendGrid account (for email features)
- [ ] AWS S3 bucket (for document storage)

**Nice to Have:**
- [ ] Stripe (for payment features)
- [ ] Twilio (for SMS features)
- [ ] Sentry (for error tracking)

---

## 📞 Support

If you need help getting any of these keys:
1. Check the service's documentation
2. Most offer free tiers to start
3. Ask their support team
4. Use free alternatives listed above

Once you have the keys, add them to the `.env` files and the system will automatically:
- Enable authentication
- Connect to database
- Enable optional features

---

**Summary**: You need **Supabase + PostgreSQL + JWT Secret** (5 minutes to set up) to have a fully functional system. Everything else is optional.
