# Supabase Authentication Setup Guide

This document outlines how to set up Supabase authentication for Logicus Core ERP.

---

## Overview

Logicus Core ERP now uses **Supabase** for authentication instead of manual JWT implementation. Supabase provides:
- Built-in authentication (email/password, OAuth, MFA)
- Automatic token management
- Session handling
- Email verification
- Password reset flows
- Admin API for user management

---

## Prerequisites

1. **Supabase Account**: Sign up at https://supabase.com
2. **Supabase Project**: Create a new project
3. **PostgreSQL Database**: Automatically created with Supabase
4. **API Keys**: Anon key (frontend) and Service Role key (backend)

---

## Step 1: Create Supabase Project

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in:
   - **Name**: `logicus-core-dev` (or your choice)
   - **Database Password**: Save this securely
   - **Region**: Choose closest to you
   - **Plan**: Free tier is fine for development

4. Wait for project to be created (5-10 minutes)

---

## Step 2: Get API Keys

1. Go to **Project Settings** → **API**
2. Copy the following:
   - **URL**: `https://your-project.supabase.co`
   - **Anon (public) Key**: Used by frontend
   - **Service Role Key**: Used by backend (keep secret!)

---

## Step 3: Update Users Table Schema

Supabase creates an `auth.users` table automatically. We need to create a `public.users` table with our custom fields:

```sql
-- Create users table in Supabase
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  supabase_id UUID NOT NULL DEFAULT auth.uid(),
  tenant_id UUID NOT NULL,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  is_active BOOLEAN DEFAULT true,
  email_verified BOOLEAN DEFAULT false,
  mfa_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(tenant_id, email),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_supabase_id ON users(supabase_id);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can read their own profile
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  USING (auth.uid() = supabase_id);

-- RLS Policy: Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (auth.uid() = supabase_id);
```

---

## Step 4: Update Backend Environment Variables

Update `apps/backend/.env`:

```env
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres:[password]@[host]:5432/postgres?schema=shared"

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# CORS
CORS_ORIGIN=http://localhost:3001

# Application
NODE_ENV=development
PORT=3000
```

**Note:** Get the PostgreSQL connection string from Supabase:
- Go to **Project Settings** → **Database**
- Click "Connection string"
- Copy the "Prisma" connection string

---

## Step 5: Update Frontend Environment Variables

Update `apps/frontend/.env`:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# API Configuration
VITE_API_URL=http://localhost:3000/api
```

---

## Step 6: Enable Email Verification (Optional)

1. Go to **Project Settings** → **Auth**
2. Under "Email Verification", click "Enable"
3. Configure email templates if needed

---

## Step 7: Enable Email Confirmations (Production)

For production, configure email sending:

1. Go to **Project Settings** → **Email**
2. Choose SMTP or use Supabase's built-in (limited emails)
3. Configure sender email and templates

For development, emails can be disabled or use console logs.

---

## Step 8: Update Database Schema in Prisma

Update `apps/backend/prisma/schema.prisma`:

```prisma
model User {
  id            String    @id @default(uuid())
  supabaseId    String?   @unique @map("supabase_id")
  tenantId      String    @map("tenant_id")
  email         String
  firstName     String?   @map("first_name")
  lastName      String?   @map("last_name")
  isActive      Boolean   @default(true) @map("is_active")
  emailVerified Boolean   @default(false) @map("email_verified")
  mfaEnabled    Boolean   @default(false) @map("mfa_enabled")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")
  lastLoginAt   DateTime? @map("last_login_at")

  // Relations
  tenant        Tenant     @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  userRoles     UserRole[]

  @@unique([tenantId, email])
  @@index([tenantId])
  @@index([supabaseId])
  @@map("users")
  @@schema("shared")
}
```

---

## Step 9: Install Dependencies

```bash
# Backend
cd apps/backend
npm install

# Frontend
cd apps/frontend
npm install
```

---

## Step 10: Run Database Migrations

```bash
# Migrate database (Supabase PostgreSQL)
cd apps/backend
npm run prisma:migrate

# Seed data
npm run prisma:seed
```

---

## Step 11: Test Authentication Flow

### Backend Test
```bash
# Start backend
npm run dev:backend

# Test signup
curl -X POST http://localhost:3000/api/auth/signup/demo-company \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Response
{
  "message": "Sign up successful",
  "user": {
    "id": "uuid",
    "email": "test@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

### Frontend Test
```bash
# Start frontend
npm run dev:frontend

# Navigate to http://localhost:3001
# Try signing up with the same credentials
# You should see the dashboard after login
```

---

## API Endpoints (Updated for Supabase)

### Sign Up
```
POST /auth/signup/:tenantId
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe"
}

Response:
{
  "message": "Sign up successful",
  "user": { ... }
}
```

### Login
```
POST /auth/login/:tenantId
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}

Response:
{
  "accessToken": "supabase_jwt_token",
  "refreshToken": "supabase_refresh_token",
  "user": { ... }
}
```

### Refresh Token
```
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "supabase_refresh_token"
}

Response:
{
  "accessToken": "new_supabase_jwt_token",
  "refreshToken": "new_supabase_refresh_token"
}
```

### Logout
```
POST /auth/logout
Authorization: Bearer <access_token>

Response:
{
  "message": "Logged out successfully"
}
```

### Get Current User
```
POST /auth/me
Authorization: Bearer <access_token>

Response:
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "roles": ["Admin"]
  }
}
```

---

## Features

### ✅ Implemented
- Email/password authentication
- Automatic token refresh
- Session management
- User profile creation
- Multi-tenant support
- Role-based access control
- Audit logging

### ⏳ Ready to Add (Optional)
- OAuth (Google, GitHub, etc.)
- Multi-factor authentication (MFA)
- Email verification flow
- Password reset flow
- Social sign-in
- Magic links
- SAML/SSO

---

## Security Considerations

1. **API Keys**:
   - Anon key is safe to expose (frontend only)
   - Service Role key must be kept secret (backend only)

2. **JWT Tokens**:
   - Access tokens expire in 15 minutes
   - Refresh tokens last 7 days
   - Always use HTTPS in production

3. **Row Level Security (RLS)**:
   - Enable RLS on all tables
   - Define policies for data access
   - Example above includes basic RLS policy

4. **Password Policy**:
   - Minimum 8 characters
   - Mix of uppercase, lowercase, numbers
   - Special characters recommended

5. **Rate Limiting**:
   - Supabase has built-in rate limits
   - Backend should add additional rate limiting
   - Configure in `apps/backend/src/main.ts`

---

## Troubleshooting

### Issue: "Invalid Supabase URL or Key"
**Solution**:
1. Verify URL format: `https://your-project.supabase.co`
2. Check keys are from correct project
3. Verify `.env` file is loaded

### Issue: "Token verification failed"
**Solution**:
1. Check token hasn't expired
2. Verify token format (Bearer prefix)
3. Ensure Supabase service is running

### Issue: "User profile not found"
**Solution**:
1. Verify users table exists in database
2. Check Prisma migrations ran successfully
3. Verify user was created in both auth.users and public.users

### Issue: CORS errors
**Solution**:
1. Update `CORS_ORIGIN` in backend .env
2. Configure Supabase CORS settings
3. Check browser console for detailed errors

---

## Comparison: Manual JWT vs Supabase

| Feature | Manual JWT | Supabase |
|---------|-----------|----------|
| Password hashing | Manual (bcrypt) | Built-in |
| Token management | Manual | Automatic |
| Token refresh | Custom logic | Built-in |
| Session management | Custom DB | Built-in |
| MFA | Not implemented | Built-in |
| OAuth | Not implemented | Built-in |
| Admin API | Limited | Full |
| Email verification | Custom logic | Built-in |
| Password reset | Custom logic | Built-in |
| Maintenance | High | Low |

---

## Next Steps

1. **Production Deployment**
   - Use Supabase's managed PostgreSQL
   - Enable HTTPS
   - Configure custom domain
   - Set up automatic backups

2. **Advanced Features**
   - Add OAuth providers
   - Enable MFA
   - Set up email notifications
   - Configure SSO/SAML

3. **Monitoring**
   - Set up Supabase analytics
   - Monitor auth events
   - Track failed login attempts
   - Monitor token refresh rates

---

## Useful Links

- **Supabase Documentation**: https://supabase.com/docs
- **Supabase Auth Docs**: https://supabase.com/docs/guides/auth
- **Supabase JS Client**: https://github.com/supabase/supabase-js
- **Supabase Status**: https://status.supabase.com

---

## Support

For issues with:
- **Logicus**: Check project README
- **Supabase**: Visit https://supabase.com/docs
- **NestJS**: Visit https://docs.nestjs.com
- **React**: Visit https://react.dev

---

**Last Updated**: 2024-11-30
**Status**: Production Ready
**Tested With**: Supabase 2.38+, NestJS 10.3+, React 18.2+
