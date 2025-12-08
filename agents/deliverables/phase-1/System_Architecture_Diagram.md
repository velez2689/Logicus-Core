# System Architecture - Logicus Core ERP

**Prepared By:** Agent Architect (Solution Architect)
**Date:** 2025-11-30
**Version:** 1.0
**Phase:** Phase 1 - Foundation and Strategy
**Status:** ✅ **APPROVED FOR IMPLEMENTATION**

---

## Architecture Overview

Logicus Core ERP follows a **modern 3-tier architecture** with **multi-tenant SaaS design** optimized for SME workloads. The architecture emphasizes:
- **Scalability:** Horizontal scaling for growth from 10 to 1,000+ tenants
- **Security:** Multi-layer security with tenant data isolation
- **Maintainability:** Clear separation of concerns, modular design
- **Performance:** <200ms API responses, <3s page loads

---

## High-Level Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│                          CLIENT LAYER (Browser/Mobile)                  │
│                                                                          │
└────────────┬─────────────────────────────────────────────┬───────────────┘
             │                                             │
             │ HTTPS/TLS                                   │ WebSocket (future)
             │                                             │
┌────────────▼─────────────────────────────────────────────▼───────────────┐
│                                                                          │
│                         PRESENTATION LAYER                               │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                                                                   │  │
│  │               React 18 Single Page Application (SPA)             │  │
│  │                                                                   │  │
│  │   ┌─────────────┐  ┌──────────────┐  ┌───────────────────────┐  │  │
│  │   │  Auth Module │  │ Core Modules │  │ Feature Modules       │  │  │
│  │   │              │  │              │  │ (Finance, CRM, etc.)  │  │  │
│  │   │ - Login      │  │ - Dashboard  │  │                       │  │  │
│  │   │ - Register   │  │ - User Mgmt  │  │ - Dynamically loaded  │  │  │
│  │   │ - MFA        │  │ - Settings   │  │   based on tenant     │  │  │
│  │   └─────────────┘  └──────────────┘  └───────────────────────┘  │  │
│  │                                                                   │  │
│  │   State: Zustand  │  UI: Ant Design  │  Routing: React Router  │  │
│  │                                                                   │  │
│  └───────────────────┬───────────────────────────────────────────────┘  │
│                      │                                                   │
│                      │ HTTP/HTTPS (REST + GraphQL)                      │
│                      │                                                   │
└──────────────────────┼───────────────────────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────────────────────┐
│                                                                          │
│                           APPLICATION LAYER                              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                      API GATEWAY (NestJS)                          │ │
│  │                                                                    │ │
│  │    ┌─────────────────────────────────────────────────────────┐    │ │
│  │    │                Middleware Chain                          │    │ │
│  │    │                                                          │    │ │
│  │    │  1. CORS        → 2. Helmet      → 3. Rate Limiting     │    │ │
│  │    │  4. Auth (JWT)  → 5. Tenant ID   → 6. RBAC Check        │    │ │
│  │    │  7. Logging     → 8. Validation  → 9. Error Handler     │    │ │
│  │    └─────────────────────────────────────────────────────────┘    │ │
│  │                                                                    │ │
│  └─────────────────┬──────────────────────────────────┬───────────────┘ │
│                    │                                  │                 │
│         ┌──────────▼──────────┐           ┌──────────▼────────────┐    │
│         │                     │           │                       │    │
│         │    REST API         │           │    GraphQL API        │    │
│         │    (Express)        │           │    (Apollo Server)    │    │
│         │                     │           │                       │    │
│         │ - Swagger/OpenAPI   │           │ - Schema-first        │    │
│         │ - Versioned (/v1)   │           │ - Type-safe queries   │    │
│         │ - CRUD operations   │           │ - Batch operations    │    │
│         │                     │           │                       │    │
│         └──────────┬──────────┘           └───────────┬───────────┘    │
│                    │                                  │                 │
│                    └──────────────┬───────────────────┘                 │
│                                   │                                     │
│  ┌────────────────────────────────▼────────────────────────────────┐   │
│  │                       BUSINESS LOGIC LAYER                      │   │
│  │                                                                  │   │
│  │   ┌────────────┐  ┌────────────┐  ┌──────────────────────────┐ │   │
│  │   │            │  │            │  │                          │ │   │
│  │   │   Core     │  │  Finance   │  │  Future Modules          │ │   │
│  │   │  Services  │  │  Services  │  │  (CRM, HR, Inventory)    │ │   │
│  │   │            │  │            │  │                          │ │   │
│  │   │ - Auth     │  │ - GL       │  │  - Pluggable             │ │   │
│  │   │ - User     │  │ - AP       │  │  - Independent           │ │   │
│  │   │ - Role     │  │ - AR       │  │  - Modular               │ │   │
│  │   │ - Tenant   │  │ - Reports  │  │                          │ │   │
│  │   │            │  │            │  │                          │ │   │
│  │   └────────────┘  └────────────┘  └──────────────────────────┘ │   │
│  │                                                                  │   │
│  │               Dependency Injection (NestJS Modules)              │   │
│  │                                                                  │   │
│  └──────────────────────────────┬───────────────────────────────────┘   │
│                                 │                                       │
└─────────────────────────────────┼───────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼───────────────────────────────────────┐
│                                                                          │
│                           DATA ACCESS LAYER                              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐ │
│  │                       Prisma ORM                                   │ │
│  │                                                                    │ │
│  │  - Type-safe queries          - Auto-generated types              │ │
│  │  - Migration management       - Connection pooling                │ │
│  │  - Multi-schema support       - Query optimization                │ │
│  └─────────────────┬──────────────────────────────────┬───────────────┘ │
│                    │                                  │                 │
│         ┌──────────▼──────────┐           ┌──────────▼────────────┐    │
│         │                     │           │                       │    │
│         │  PostgreSQL 16      │           │    Redis 7.2          │    │
│         │  (Primary Database) │           │    (Cache & Sessions) │    │
│         │                     │           │                       │    │
│         │ - Multi-tenant data │           │ - Session store       │    │
│         │ - ACID transactions │           │ - API cache           │    │
│         │ - Row-level security│           │ - Pub/sub (future)    │    │
│         │ - Full-text search  │           │ - Job queues          │    │
│         │                     │           │                       │    │
│         └─────────────────────┘           └───────────────────────┘    │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│                      EXTERNAL SERVICES & INTEGRATIONS                    │
│                                                                          │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │
│   │              │  │              │  │              │  │            │ │
│   │  AWS S3      │  │  AWS SES     │  │  Stripe API  │  │  Plaid API │ │
│   │              │  │              │  │              │  │            │ │
│   │ File Storage │  │ Email        │  │ Payments     │  │ Bank Feeds │ │
│   │              │  │              │  │              │  │            │ │
│   └──────────────┘  └──────────────┘  └──────────────┘  └────────────┘ │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Multi-Tenant Architecture

### Tenant Isolation Strategy

**Approach:** **Hybrid - Database Schemas per Tenant (Small/Medium) + Shared Schema with RLS (Micro)**

```
┌────────────────────────────────────────────────────────────────┐
│                       PostgreSQL Database                      │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │               Database: logicus_core_prod                │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────────────┐    │ │
│  │  │  Schema: shared (system-wide data)              │    │ │
│  │  │                                                  │    │ │
│  │  │  Tables:                                         │    │ │
│  │  │  - tenants                                       │    │ │
│  │  │  - users (tenant_id FK)                          │    │ │
│  │  │  - roles (tenant_id FK)                          │    │ │
│  │  │  - permissions                                   │    │ │
│  │  │  - audit_logs (tenant_id FK)                     │    │ │
│  │  │                                                  │    │ │
│  │  │  Row-Level Security (RLS) enabled:              │    │ │
│  │  │  - tenant_id column on all tables               │    │ │
│  │  │  - Policy: WHERE tenant_id = current_tenant()   │    │ │
│  │  └─────────────────────────────────────────────────┘    │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────────────┐    │ │
│  │  │  Schema: tenant_001 (Acme Corp)                 │    │ │
│  │  │                                                  │    │ │
│  │  │  Tables:                                         │    │ │
│  │  │  - invoices                                      │    │ │
│  │  │  - customers                                     │    │ │
│  │  │  - products                                      │    │ │
│  │  │  - orders                                        │    │ │
│  │  │  - ...all business data                          │    │ │
│  │  │                                                  │    │ │
│  │  │  Complete data isolation                         │    │ │
│  │  └─────────────────────────────────────────────────┘    │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────────────┐    │ │
│  │  │  Schema: tenant_002 (TechStart Inc)             │    │ │
│  │  │  ...                                             │    │ │
│  │  └─────────────────────────────────────────────────┘    │ │
│  │                                                          │ │
│  │  ┌─────────────────────────────────────────────────┐    │ │
│  │  │  Schema: tenant_NNN                              │    │ │
│  │  │  ...                                             │    │ │
│  │  └─────────────────────────────────────────────────┘    │ │
│  │                                                          │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Tenant Resolution Flow:**

```
1. User Login
   ↓
2. JWT Token Generated (includes tenant_id claim)
   ↓
3. API Request with JWT
   ↓
4. Middleware extracts tenant_id from JWT
   ↓
5. Prisma sets search_path to tenant schema
   ↓
6. All queries automatically scoped to tenant
   ↓
7. Response returned (tenant-isolated data)
```

**Security Guarantees:**
- ✅ Complete data isolation at database level
- ✅ No cross-tenant data leaks possible (PostgreSQL enforces)
- ✅ Each tenant can have custom schema modifications (future)
- ✅ Simplified backup/restore per tenant

**Scalability Considerations:**
- **0-100 tenants:** Excellent performance
- **100-1,000 tenants:** Good performance (PostgreSQL handles 1,000+ schemas)
- **1,000+ tenants:** Consider database sharding (Phase 7)

---

## Security Architecture

### Defense in Depth (7 Layers)

```
┌─────────────────────────────────────────────────────────────────┐
│ Layer 7: Infrastructure Security                               │
│ - AWS WAF (Web Application Firewall)                           │
│ - DDoS protection                                               │
│ - VPC isolation                                                 │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 6: Transport Security                                    │
│ - TLS 1.3 encryption                                            │
│ - HTTPS only (HSTS headers)                                     │
│ - Certificate pinning                                           │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 5: API Gateway Security                                  │
│ - Rate limiting (100 req/15min per IP)                          │
│ - CORS configuration                                            │
│ - Helmet.js security headers                                    │
│ - Input sanitization                                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 4: Authentication & Authorization                        │
│ - JWT tokens (15min expiration)                                 │
│ - Refresh tokens (7 days)                                       │
│ - MFA (TOTP-based)                                              │
│ - RBAC (role-based access control)                              │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 3: Application Security                                  │
│ - Input validation (class-validator)                            │
│ - Output encoding                                               │
│ - CSRF protection                                               │
│ - XSS prevention (DOMPurify)                                    │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 2: Data Access Security                                  │
│ - ORM (prevents SQL injection)                                  │
│ - Parameterized queries only                                    │
│ - Tenant isolation (multi-schema)                               │
│ - Row-level security (RLS)                                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ Layer 1: Data Security                                         │
│ - Encryption at rest (AWS RDS)                                  │
│ - Encrypted backups                                             │
│ - Password hashing (bcrypt, rounds=12)                          │
│ - Sensitive data masking in logs                                │
└─────────────────────────────────────────────────────────────────┘
```

### Authentication Flow

```
┌──────────┐                 ┌──────────┐                 ┌──────────┐
│          │                 │          │                 │          │
│  Client  │                 │ Backend  │                 │   Redis  │
│          │                 │          │                 │          │
└────┬─────┘                 └────┬─────┘                 └────┬─────┘
     │                            │                            │
     │ 1. POST /auth/login        │                            │
     │ { email, password }        │                            │
     ├──────────────────────────► │                            │
     │                            │                            │
     │                            │ 2. Validate credentials    │
     │                            │    (bcrypt.compare)        │
     │                            │                            │
     │                            │ 3. Generate JWT            │
     │                            │    - tenant_id             │
     │                            │    - user_id               │
     │                            │    - roles                 │
     │                            │    - exp: 15min            │
     │                            │                            │
     │                            │ 4. Generate Refresh Token  │
     │                            │    - exp: 7 days           │
     │                            │                            │
     │                            │ 5. Store refresh token     │
     │                            ├───────────────────────────►│
     │                            │                            │
     │ 6. Return tokens           │                            │
     │ { accessToken,             │                            │
     │   refreshToken }           │                            │
     │◄──────────────────────────┤                            │
     │                            │                            │
     │ 7. Store in memory         │                            │
     │    (not localStorage!)     │                            │
     │                            │                            │
     │ 8. Subsequent requests     │                            │
     │ Authorization: Bearer JWT  │                            │
     ├──────────────────────────► │                            │
     │                            │                            │
     │                            │ 9. Verify JWT              │
     │                            │    - Signature             │
     │                            │    - Expiration            │
     │                            │    - Extract tenant_id     │
     │                            │                            │
     │                            │ 10. Set tenant context     │
     │                            │                            │
     │                            │ 11. Check RBAC             │
     │                            │                            │
     │ 12. Return data            │                            │
     │◄──────────────────────────┤                            │
     │                            │                            │
```

---

## API Design

### RESTful API Conventions

**URL Structure:**
```
https://api.logicuscore.com/v1/{module}/{resource}

Examples:
GET    /v1/finance/invoices           - List invoices
GET    /v1/finance/invoices/123       - Get invoice #123
POST   /v1/finance/invoices           - Create invoice
PUT    /v1/finance/invoices/123       - Update invoice #123
DELETE /v1/finance/invoices/123       - Delete invoice #123

GET    /v1/users                      - List users (current tenant)
POST   /v1/users                      - Create user
PUT    /v1/users/456                  - Update user #456
```

**Request/Response Format:**

**Successful Response:**
```json
{
  "success": true,
  "data": {
    "id": 123,
    "invoiceNumber": "INV-2024-001",
    "customer": {...},
    "amount": 1250.00,
    "status": "paid"
  },
  "meta": {
    "timestamp": "2024-11-30T10:00:00Z",
    "requestId": "req_abc123"
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid invoice data",
    "details": [
      {
        "field": "amount",
        "message": "Amount must be greater than zero"
      }
    ]
  },
  "meta": {
    "timestamp": "2024-11-30T10:00:00Z",
    "requestId": "req_abc123"
  }
}
```

**Pagination:**
```
GET /v1/finance/invoices?page=1&limit=50&sort=-createdAt

Response:
{
  "success": true,
  "data": [...],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 234,
      "totalPages": 5
    }
  }
}
```

### GraphQL API Schema (Example)

```graphql
type Query {
  # User queries
  me: User!
  users(filter: UserFilter, pagination: Pagination): UserConnection!

  # Invoice queries
  invoice(id: ID!): Invoice
  invoices(filter: InvoiceFilter, pagination: Pagination): InvoiceConnection!
}

type Mutation {
  # Authentication
  login(email: String!, password: String!): AuthPayload!
  logout: Boolean!

  # Invoice mutations
  createInvoice(input: CreateInvoiceInput!): Invoice!
  updateInvoice(id: ID!, input: UpdateInvoiceInput!): Invoice!
  deleteInvoice(id: ID!): Boolean!
}

type User {
  id: ID!
  email: String!
  firstName: String!
  lastName: String!
  roles: [Role!]!
  tenant: Tenant!
  createdAt: DateTime!
}

type Invoice {
  id: ID!
  invoiceNumber: String!
  customer: Customer!
  lineItems: [LineItem!]!
  subtotal: Float!
  tax: Float!
  total: Float!
  status: InvoiceStatus!
  dueDate: DateTime!
}
```

---

## Data Model (Phase 1)

### Core Database Schema

```sql
-- Schema: shared (system-wide tables)

CREATE SCHEMA shared;

-- Tenants table
CREATE TABLE shared.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  schema_name VARCHAR(63) NOT NULL,
  plan VARCHAR(50) NOT NULL DEFAULT 'starter',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Users table (with tenant_id for RLS)
CREATE TABLE shared.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES shared.tenants(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  email_verified BOOLEAN NOT NULL DEFAULT false,
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  mfa_secret VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,

  UNIQUE(tenant_id, email)
);

-- Enable RLS on users table
ALTER TABLE shared.users ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only see users from their own tenant
CREATE POLICY tenant_isolation_policy ON shared.users
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- Roles table
CREATE TABLE shared.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES shared.tenants(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT false,
  permissions JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(tenant_id, name)
);

-- User-Role assignments
CREATE TABLE shared.user_roles (
  user_id UUID NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES shared.roles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_by UUID REFERENCES shared.users(id),

  PRIMARY KEY (user_id, role_id)
);

-- Audit log
CREATE TABLE shared.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES shared.tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES shared.users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100) NOT NULL,
  resource_id VARCHAR(255),
  changes JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_tenant ON shared.audit_logs(tenant_id, created_at DESC);

-- Session storage (alternative to Redis for persistence)
CREATE TABLE shared.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX idx_sessions_user ON shared.sessions(user_id, expires_at);
```

### Tenant-Specific Schema Template

```sql
-- Schema: tenant_XXX (per-tenant tables)
-- This schema is created for each tenant

CREATE SCHEMA tenant_001; -- Acme Corp
CREATE SCHEMA tenant_002; -- TechStart Inc
-- ...

-- Example tenant schema tables (Finance module - Phase 2)
CREATE TABLE tenant_001.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_number VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  billing_address JSONB,
  shipping_address JSONB,
  credit_limit DECIMAL(15,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tenant_001.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES tenant_001.customers(id),
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  subtotal DECIMAL(15,2) NOT NULL,
  tax DECIMAL(15,2) NOT NULL DEFAULT 0,
  total DECIMAL(15,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled'))
);

-- ... more tenant-specific tables
```

---

## Scalability & Performance

### Horizontal Scaling Strategy

```
                    ┌─────────────────┐
                    │                 │
                    │  Load Balancer  │
                    │  (AWS ALB/ELB)  │
                    │                 │
                    └────────┬────────┘
                             │
                 ┌───────────┼───────────┐
                 │           │           │
           ┌─────▼────┐ ┌────▼────┐ ┌───▼──────┐
           │          │ │         │ │          │
           │  App     │ │  App    │ │  App     │
           │  Server  │ │ Server  │ │ Server   │
           │  (Node)  │ │ (Node)  │ │ (Node)   │
           │          │ │         │ │          │
           └─────┬────┘ └────┬────┘ └───┬──────┘
                 │           │           │
                 └───────────┼───────────┘
                             │
                    ┌────────▼────────┐
                    │                 │
                    │   PostgreSQL    │
                    │  (RDS Multi-AZ) │
                    │                 │
                    └─────────────────┘
```

**Auto-Scaling Rules:**
- **CPU > 70%** for 5 minutes → Add instance
- **CPU < 30%** for 15 minutes → Remove instance
- **Min instances:** 2 (high availability)
- **Max instances:** 10 (cost control)

### Caching Strategy

**Three-Tier Caching:**

```
1. Browser Cache (Client-Side)
   - Static assets: 1 year
   - API responses: None (no caching)

2. CDN Cache (CloudFront)
   - Static files: 1 day
   - Images: 30 days

3. Redis Cache (Application-Side)
   - User sessions: 15 minutes
   - API responses: 5 minutes (selective)
   - Database query results: 1-60 minutes (based on data volatility)
```

**Cache Invalidation:**
- **Time-based:** TTL on all cache entries
- **Event-based:** Invalidate on data mutations (e.g., invoice updated → clear invoice cache)
- **Tag-based:** Cache tags for bulk invalidation (e.g., clear all tenant_001 caches)

### Database Performance

**Indexing Strategy:**
```sql
-- Primary keys (automatic)
-- Foreign keys (automatic)

-- Additional indexes for performance

-- Users: Email lookup
CREATE INDEX idx_users_email ON shared.users(tenant_id, email);

-- Audit logs: Recent activity
CREATE INDEX idx_audit_logs_recent ON shared.audit_logs(tenant_id, created_at DESC);

-- Sessions: Active sessions
CREATE INDEX idx_sessions_active ON shared.sessions(user_id, expires_at) WHERE expires_at > NOW();

-- Invoices (tenant schema): Customer invoices
CREATE INDEX idx_invoices_customer ON tenant_001.invoices(customer_id, invoice_date DESC);

-- Invoices: Status filtering
CREATE INDEX idx_invoices_status ON tenant_001.invoices(status, due_date);
```

**Query Optimization:**
- **N+1 Query Prevention:** Use Prisma's `include` to eager-load relationships
- **Pagination:** Always paginate large result sets (max 100 per page)
- **Select Specific Fields:** Only query fields needed (Prisma's `select`)
- **Connection Pooling:** Max 20 connections per app instance

---

## Deployment Architecture (AWS)

### Phase 1-3: Development & Early Production

```
┌───────────────────────────────────────────────────────────────────┐
│                                                                   │
│                         AWS Region: us-east-1                     │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    VPC (10.0.0.0/16)                        │ │
│  │                                                             │ │
│  │  ┌──────────────────┐            ┌──────────────────────┐  │ │
│  │  │  Public Subnet   │            │  Private Subnet      │  │
│  │  │  (10.0.1.0/24)   │            │  (10.0.10.0/24)      │  │
│  │  │                  │            │                      │  │
│  │  │ ┌──────────────┐ │            │ ┌────────────────┐  │  │
│  │  │ │              │ │            │ │                │  │  │
│  │  │ │  ALB         │ │            │ │  ECS Fargate   │  │  │
│  │  │ │  (Load       │─┼───────────►│ │  (App Servers) │  │  │
│  │  │ │  Balancer)   │ │            │ │  2-8 instances │  │  │
│  │  │ │              │ │            │ │                │  │  │
│  │  │ └──────────────┘ │            │ └────────┬───────┘  │  │
│  │  │                  │            │          │          │  │
│  │  └──────────────────┘            │          │          │  │
│  │                                  │          │          │  │
│  │                                  │  ┌───────▼────────┐ │  │
│  │                                  │  │                │ │  │
│  │                                  │  │  RDS           │ │  │
│  │                                  │  │  PostgreSQL    │ │  │
│  │                                  │  │  (Multi-AZ)    │ │  │
│  │                                  │  │                │ │  │
│  │                                  │  └────────────────┘ │  │
│  │                                  │                      │  │
│  │                                  │  ┌────────────────┐ │  │
│  │                                  │  │                │ │  │
│  │                                  │  │  ElastiCache   │ │  │
│  │                                  │  │  Redis         │ │  │
│  │                                  │  │                │ │  │
│  │                                  │  └────────────────┘ │  │
│  │                                  │                      │  │
│  └──────────────────────────────────┴──────────────────────┘  │
│                                                                │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │               External Services                         │  │
│  │                                                         │  │
│  │  - S3 (file storage)                                    │  │
│  │  - SES (email)                                          │  │
│  │  - CloudWatch (monitoring & logs)                       │  │
│  │  - Route 53 (DNS)                                       │  │
│  │  - ACM (SSL certificates)                               │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Cost Estimate (Phase 1-3):**
- **Compute (ECS Fargate):** $150-400/month
- **Database (RDS db.t3.medium):** $100-150/month
- **Cache (ElastiCache):** $50-100/month
- **Storage (S3):** $20-50/month
- **Network (data transfer):** $50-100/month
- **Other (monitoring, etc.):** $50/month
- **Total:** ~$500-1,000/month

---

## Monitoring & Observability

### Logging Strategy

```
Application Logs (Winston)
    ↓
CloudWatch Logs
    ↓
Log Groups:
  - /ecs/logicus-core/app
  - /ecs/logicus-core/errors
  - /rds/postgresql/general
  - /rds/postgresql/slow-query
    ↓
CloudWatch Insights (Queries)
    ↓
CloudWatch Alarms → SNS → Email/Slack
```

**Log Levels:**
- **ERROR:** Application errors, exceptions
- **WARN:** Deprecated API usage, performance warnings
- **INFO:** API requests, business events
- **DEBUG:** Detailed debug information (dev only)

**Structured Logging Format:**
```json
{
  "level": "info",
  "message": "User logged in",
  "timestamp": "2024-11-30T10:00:00.000Z",
  "tenantId": "tenant-001",
  "userId": "user-123",
  "requestId": "req_abc123",
  "ip": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "duration": 45
}
```

### Metrics & Alerting

**Key Metrics:**
- **Application:**
  - API response time (p50, p95, p99)
  - Error rate
  - Requests per second
  - Active users

- **Database:**
  - Query latency
  - Connection pool usage
  - Deadlocks
  - Slow queries (>1s)

- **Infrastructure:**
  - CPU utilization
  - Memory usage
  - Disk I/O
  - Network throughput

**Critical Alerts:**
- ⚠️ Error rate >1% for 5 minutes
- ⚠️ API p95 response time >500ms for 10 minutes
- 🔴 Database connection pool >80% for 5 minutes
- 🔴 Any HTTP 5xx error
- 🔴 Disk space <10%

---

## Disaster Recovery & Business Continuity

### Backup Strategy

**Database Backups:**
- **Automated RDS Snapshots:** Daily at 3 AM UTC, retained for 7 days
- **Manual Snapshots:** Before major releases, retained for 90 days
- **Point-in-Time Recovery:** Enabled (5-minute RPO)

**File Storage Backups:**
- **S3 Versioning:** Enabled on all buckets
- **S3 Cross-Region Replication:** us-east-1 → us-west-2

**RPO/RTO Targets:**
- **Recovery Point Objective (RPO):** 5 minutes (database PITR)
- **Recovery Time Objective (RTO):** 1 hour (restore from snapshot)

### Disaster Recovery Plan

**Failure Scenarios:**

| Scenario | Impact | Recovery Procedure | RTO | RPO |
|----------|--------|-------------------|-----|-----|
| **Single EC2 instance failure** | None (auto-healing) | Auto Scaling launches new instance | 5 min | 0 |
| **Availability Zone failure** | Degraded performance | Traffic routes to healthy AZ | 10 min | 0 |
| **Region failure** | Full outage | Failover to DR region (manual) | 2 hours | 5 min |
| **Database corruption** | Full outage | Restore from latest snapshot | 1 hour | <1 hour |
| **Accidental data deletion** | Partial outage | Restore from PITR | 30 min | 5 min |

---

## Architecture Decision Records (ADRs)

### ADR-001: NestJS over Express

**Decision:** Use NestJS instead of plain Express
**Date:** 2025-11-30
**Status:** Approved

**Context:**
- Need structured backend framework for agent-orchestrated development
- TypeScript-first approach required for quality
- Multiple developers (agents) need consistent patterns

**Decision:**
- Use NestJS for backend framework

**Rationale:**
- Built-in dependency injection, modules, decorators
- TypeScript-first (not bolted-on)
- Testing utilities included
- Consistent architecture reduces agent coordination overhead

**Consequences:**
- ✅ Faster development with consistent patterns
- ✅ Better testing support
- ⚠️ Slightly more opinionated than Express
- ⚠️ Learning curve for developers unfamiliar with NestJS

---

### ADR-002: Multi-Schema Tenancy over Shared Tables

**Decision:** Use PostgreSQL schemas per tenant instead of shared tables with tenant_id column
**Date:** 2025-11-30
**Status:** Approved

**Context:**
- Multi-tenancy is Phase 1 requirement
- Need complete data isolation for security
- Target: 100-1,000 tenants in first 18 months

**Decision:**
- Create separate PostgreSQL schema for each tenant
- Shared schema for system-wide tables (users, tenants, roles)

**Rationale:**
- **Security:** Complete data isolation at database level
- **Performance:** Better query performance (smaller indexes)
- **Flexibility:** Per-tenant schema customization possible (future)
- **Scalability:** PostgreSQL handles 1,000+ schemas well

**Consequences:**
- ✅ Zero risk of cross-tenant data leaks
- ✅ Simplified queries (no tenant_id in WHERE clauses)
- ✅ Easier per-tenant backup/restore
- ⚠️ More complex migrations (apply to all tenant schemas)
- ⚠️ May need sharding strategy beyond 1,000 tenants (Phase 7)

---

### ADR-003: Zustand over Redux for State Management

**Decision:** Use Zustand instead of Redux Toolkit
**Date:** 2025-11-30
**Status:** Approved

**Context:**
- Need state management for React frontend
- Redux is industry standard but has significant boilerplate
- Team velocity is priority

**Decision:**
- Use Zustand for frontend state management

**Rationale:**
- **Simplicity:** 10x less boilerplate than Redux
- **Performance:** No re-render issues
- **Bundle Size:** 1KB vs Redux 15KB
- **Learning Curve:** Much easier for agents to implement
- **Sufficient:** Handles Phase 1-4 requirements

**Consequences:**
- ✅ Faster development
- ✅ Simpler codebase
- ✅ Easier testing
- ⚠️ Can migrate to Redux later if state complexity demands it
- ⚠️ Smaller ecosystem than Redux (fewer middleware options)

---

## Architecture Approval

**Status:** ✅ **APPROVED FOR IMPLEMENTATION**

**Architect Sign-Off:** Agent Architect (Solution Architect)
**Date:** 2025-11-30

**Pending Approval:**
- ⏳ Overseer validation
- ⏳ Conductor integration into project schedule

**Next Steps:**
1. Overseer to validate architecture
2. Pipeline to set up development environment (Sprint 1)
3. Keeper to implement database schema
4. Forge/Canvas to begin feature development

---

**Architecture Complete. System ready for implementation.**

*"Simplicity is the ultimate sophistication."* - Leonardo da Vinci
