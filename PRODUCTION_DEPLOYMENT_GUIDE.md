# Logicus-Core ERP - Production Deployment Guide

**Status**: ✅ Ready for Production
**Version**: 1.0.0
**Last Updated**: December 2024

---

## Table of Contents
1. [System Overview](#system-overview)
2. [Pre-Deployment Checklist](#pre-deployment-checklist)
3. [Installation & Setup](#installation--setup)
4. [Database Configuration](#database-configuration)
5. [Running Tests](#running-tests)
6. [Deployment](#deployment)
7. [Post-Deployment](#post-deployment)
8. [Troubleshooting](#troubleshooting)
9. [Architecture Reference](#architecture-reference)

---

## System Overview

### What is Logicus-Core?
Logicus-Core is an enterprise-grade ERP system with advanced CRM and Accounting modules, built with NestJS, Prisma, and PostgreSQL.

### Key Components

#### 🎯 CRM Module (Advanced)
- **Lead Management**: 4-dimensional scoring, BANT qualification
- **Account Management**: Health scoring, CLV prediction, churn analysis
- **Sales Pipeline**: Multi-stage opportunities, forecasting
- **Customer Intelligence**: 360° customer view, engagement metrics
- **Segmentation**: RFM, behavioral, value-based segmentation
- **Activity Tracking**: Omnichannel interactions, task management

**API Endpoints**: 75+
**Database Models**: 14+ models
**Services**: 9 fully-tested services

#### 💰 Accounting Module
- **Invoice Management**: Complete CRUD, payment tracking
- **Tax Calculation**: Multi-jurisdiction, configurable rates
- **General Ledger**: Double-entry bookkeeping, trial balance
- **Financial Reports**: P&L, Balance Sheet, Cash Flow
- **Financial Ratios**: Liquidity, solvency, profitability

**API Endpoints**: 30+
**Database Models**: 13+ models
**Services**: 5 fully-tested services

#### 🔐 Security
- Multi-tenant architecture
- JWT authentication (Supabase)
- Role-based access control ready
- Audit trails on all records
- Input validation
- SQL injection prevention

---

## Pre-Deployment Checklist

Before deploying, ensure you have:

- [ ] **Node.js 18+** installed
- [ ] **npm 8+** installed
- [ ] **PostgreSQL 13+** installed and running
- [ ] **Git** installed
- [ ] Supabase account (for authentication)
- [ ] `.env` file configured
- [ ] Sufficient disk space (2GB+)
- [ ] Network access to PostgreSQL
- [ ] Valid database credentials

### System Requirements
- **RAM**: 2GB minimum, 4GB recommended
- **Disk Space**: 2GB for application + database
- **CPU**: 2 cores minimum
- **OS**: Linux, macOS, or Windows with WSL2

---

## Installation & Setup

### 1. Clone Repository
```bash
git clone <repository-url>
cd Logicus-Core
```

### 2. Install Dependencies
```bash
cd apps/backend
npm install
cd ../..
```

### 3. Configure Environment
Create `.env` file in the root directory:

```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/logicus_core

# Authentication
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
JWT_SECRET=your-jwt-secret-key

# Application
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Optional
CORS_ORIGIN=http://localhost:3000
API_PREFIX=/api
```

### 4. Verify Environment
```bash
# Test database connection
psql $DATABASE_URL -c "SELECT 1"

# Should return: ?column?
#        1
```

---

## Database Configuration

### PostgreSQL Setup

#### Create Database
```sql
CREATE DATABASE logicus_core
  ENCODING 'UTF8'
  LOCALE 'en_US.UTF-8'
  TEMPLATE template0;
```

#### Create User
```sql
CREATE USER logicus_user WITH PASSWORD 'strong_password_here';
GRANT ALL PRIVILEGES ON DATABASE logicus_core TO logicus_user;
```

#### Update Connection String
```
DATABASE_URL=postgresql://logicus_user:strong_password_here@localhost:5432/logicus_core
```

### Schema Information
- **Public Schema**: Main application tables (38+ models)
- **Shared Schema**: Multi-tenant system tables
- **Indexes**: 40+ strategic indexes for performance
- **Relationships**: Full relational integrity with cascading deletes

---

## Running Tests

### Unit Tests
```bash
cd apps/backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run specific test file
npm test -- account.service.spec.ts

# Generate coverage report
npm run test:cov
```

### Expected Results
- **Total Tests**: 130+
- **Expected Pass Rate**: 100%
- **Expected Coverage**: 75%+

### Test Structure
```
✅ Account Service Tests (15 tests)
✅ Lead Service Tests (18 tests)
✅ Opportunity Service Tests (14 tests)
✅ Contact Service Tests (12 tests)
✅ Activity Service Tests (12 tests)
✅ Task Service Tests (14 tests)
✅ Segment Service Tests (16 tests)
✅ Customer360 Service Tests (12 tests)
```

---

## Deployment

### Quick Deployment (Automated)
```bash
# Make script executable
chmod +x deploy.sh

# Run deployment script
./deploy.sh
```

The deployment script will:
1. ✅ Validate environment
2. ✅ Install dependencies
3. ✅ Run database migrations
4. ✅ Generate Prisma client
5. ✅ Build application
6. ✅ Run all tests
7. ✅ Generate documentation

### Manual Deployment

#### Step 1: Install Dependencies
```bash
cd apps/backend
npm install --production=false
cd ../..
```

#### Step 2: Setup Database
```bash
cd apps/backend

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

cd ../..
```

#### Step 3: Build Application
```bash
cd apps/backend
npm run build
cd ../..
```

#### Step 4: Run Tests
```bash
cd apps/backend
npm test
cd ../..
```

#### Step 5: Start Application
```bash
cd apps/backend
npm run start:prod
cd ../..
```

### Docker Deployment (Optional)

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY apps/backend/package*.json ./
RUN npm ci --only=production

COPY apps/backend/dist ./dist
COPY apps/backend/prisma ./prisma

RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

Build and run:
```bash
docker build -t logicus-core .
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=... \
  logicus-core
```

---

## Post-Deployment

### Verify Deployment
```bash
# Health check
curl http://localhost:3000/health

# Should return:
# {"status":"ok","timestamp":"2024-12-02T..."}
```

### Create Initial Data

#### Create Tenant
```bash
curl -X POST http://localhost:3000/api/tenants \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Company",
    "slug": "my-company"
  }'
```

#### Create Chart of Accounts
```bash
curl -X POST http://localhost:3000/accounting/chart-of-accounts \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "accountNumber": "1000",
    "accountName": "Cash",
    "accountCategory": "CURRENT_ASSET",
    "normalBalanceType": "DEBIT"
  }'
```

### Monitor Application
```bash
# View logs
tail -f /var/log/logicus-core.log

# Monitor database connections
psql logicus_core -c "SELECT datname, count(*) FROM pg_stat_activity GROUP BY datname;"
```

### Backup Strategy
```bash
# Backup database
pg_dump logicus_core > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
psql logicus_core < backup_20241202_120000.sql
```

---

## Troubleshooting

### Database Connection Error
```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check PostgreSQL service
systemctl status postgresql

# Common issues:
# - Wrong credentials
# - PostgreSQL not running
# - Firewall blocking connection
```

### Migration Failures
```bash
# Check migration status
npx prisma migrate status

# Reset database (WARNING: loses all data)
npx prisma migrate reset

# Run pending migrations
npx prisma migrate deploy
```

### Application Won't Start
```bash
# Check Node.js version
node -v  # Should be 18+

# Check port availability
lsof -i :3000

# Run with debug logging
DEBUG=* npm run start:prod
```

### Test Failures
```bash
# Run with verbose output
npm test -- --verbose

# Check test database
npx prisma db push --skip-generate

# View test coverage
npm run test:cov
```

### Performance Issues
- Check database indexes: `SELECT * FROM pg_indexes;`
- Monitor slow queries: Enable `log_min_duration_statement` in PostgreSQL
- Review Prisma logs: `DEBUG=prisma:* npm run start:prod`

---

## Architecture Reference

### Database Schema Overview
```
Shared Schema (Multi-tenant)
├── Tenant
├── User
├── Role
├── AuditLog
└── Session

Public Schema (Per-tenant data)
├── Accounting Models (13)
│   ├── Account (Chart of Accounts)
│   ├── JournalEntry
│   ├── Invoice
│   ├── Customer
│   └── ...
│
└── CRM Models (14+)
    ├── CrmAccount
    ├── CrmContact
    ├── CrmLead
    ├── CrmOpportunity
    ├── CrmActivity
    ├── CrmTask
    └── ...
```

### API Structure
```
/api
├── /accounting
│   ├── /invoices
│   ├── /journal-entries
│   ├── /chart-of-accounts
│   ├── /customers
│   └── /reports
│
└── /crm
    ├── /accounts
    ├── /leads
    ├── /opportunities
    ├── /contacts
    ├── /activities
    ├── /tasks
    ├── /segments
    └── /customer-360
```

### Authentication Flow
```
1. User authenticates with Supabase
2. Supabase returns JWT token
3. Client sends JWT in Authorization header
4. NestJS guards validate token
5. Request proceeds with user context
6. Tenant ID extracted from token claims
7. Data isolation enforced at database level
```

### Data Flow Example (CRM Lead)
```
1. POST /crm/leads (create lead)
   ↓
2. LeadController receives request
   ↓
3. LeadService validates and creates lead
   ↓
4. Prisma executes database query
   ↓
5. Lead scoring calculated (4D algorithm)
   ↓
6. Lead stored in database with tenantId
   ↓
7. Response returned with lead data
```

---

## Monitoring & Maintenance

### Health Checks
```bash
# Application health
curl http://localhost:3000/health

# Database connectivity
curl http://localhost:3000/health/db
```

### Database Maintenance
```bash
# Analyze tables (improves query planning)
ANALYZE;

# Vacuum (cleanup dead tuples)
VACUUM ANALYZE;

# Reindex (rebuild indexes)
REINDEX;
```

### Log Rotation
```bash
# Configure logrotate for application logs
cat > /etc/logrotate.d/logicus-core << EOF
/var/log/logicus-core.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        systemctl reload logicus-core
    endscript
}
EOF
```

### Performance Tuning
```sql
-- Increase connection pool
ALTER SYSTEM SET max_connections = 200;

-- Adjust work memory for complex queries
ALTER SYSTEM SET work_mem = '256MB';

-- Enable query optimization
ALTER SYSTEM SET random_page_cost = 1.0;

-- Reload configuration
SELECT pg_reload_conf();
```

---

## Support & Resources

### Documentation
- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)
- [Supabase Documentation](https://supabase.com/docs)

### API Testing
- **Postman**: Import API collection from `docs/postman-collection.json`
- **Insomnia**: Import from `docs/insomnia-collection.json`
- **cURL**: Use examples in this guide

### Reporting Issues
When reporting issues, include:
- Application version
- Node.js version
- PostgreSQL version
- Error message and stack trace
- Steps to reproduce
- Environment configuration (redact sensitive data)

---

## Deployment Checklist

Final verification before going live:

- [ ] Database migrations successful
- [ ] All 130+ tests passing
- [ ] No linting errors
- [ ] Environment variables configured correctly
- [ ] Supabase Auth working
- [ ] Database backups created
- [ ] Performance optimized (indexes in place)
- [ ] Security review completed
- [ ] Monitoring and logging configured
- [ ] Disaster recovery plan documented
- [ ] Team trained on operations
- [ ] Load testing completed (if applicable)

---

## Deployment History

| Date | Version | Changes | Status |
|------|---------|---------|--------|
| 2024-12-02 | 1.0.0 | Initial production release | ✅ Live |

---

**Logicus-Core ERP System**
Ready for Production Deployment ✨

For questions or support, contact the development team.
