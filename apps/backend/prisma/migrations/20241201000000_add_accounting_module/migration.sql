-- Accounting Module Migration
-- Adds complete accounting, invoicing, and tax management tables

-- ============================================================================
-- CHART OF ACCOUNTS
-- ============================================================================

CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  type VARCHAR(50) NOT NULL, -- ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  sub_type VARCHAR(100),
  parent_account_id UUID,
  is_active BOOLEAN DEFAULT TRUE,
  normal_balance VARCHAR(10) NOT NULL, -- DEBIT or CREDIT
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, code),
  FOREIGN KEY (parent_account_id) REFERENCES public.accounts(id) ON DELETE SET NULL
);

CREATE INDEX idx_accounts_tenant_id ON public.accounts(tenant_id);
CREATE INDEX idx_accounts_type ON public.accounts(type);
CREATE INDEX idx_accounts_parent ON public.accounts(parent_account_id);

-- ============================================================================
-- GENERAL LEDGER ENTRIES
-- ============================================================================

CREATE TABLE public.journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  entry_date TIMESTAMP WITH TIME ZONE NOT NULL,
  description TEXT NOT NULL,
  reference VARCHAR(100),
  status VARCHAR(20) DEFAULT 'draft', -- DRAFT, POSTED, VOID
  posted_date TIMESTAMP WITH TIME ZONE,
  posted_by VARCHAR(255),
  memo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_journal_entries_tenant_date ON public.journal_entries(tenant_id, entry_date DESC);
CREATE INDEX idx_journal_entries_status ON public.journal_entries(status);
CREATE INDEX idx_journal_entries_reference ON public.journal_entries(reference);

-- ============================================================================
-- JOURNAL ENTRY LINE ITEMS
-- ============================================================================

CREATE TABLE public.journal_entry_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_entry_id UUID NOT NULL,
  account_id UUID NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  debit NUMERIC(12,2),
  credit NUMERIC(12,2),
  description TEXT,
  sequence INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE RESTRICT
);

CREATE INDEX idx_journal_entry_lines_entry ON public.journal_entry_lines(journal_entry_id);
CREATE INDEX idx_journal_entry_lines_account ON public.journal_entry_lines(account_id);

-- ============================================================================
-- CUSTOMERS
-- ============================================================================

CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  contact_person VARCHAR(255),
  billing_address TEXT,
  shipping_address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(20),
  tax_id VARCHAR(50),
  payment_terms VARCHAR(50),
  credit_limit NUMERIC(12,2),
  status VARCHAR(20) DEFAULT 'active', -- ACTIVE, INACTIVE, BLOCKED
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, code)
);

CREATE INDEX idx_customers_tenant ON public.customers(tenant_id);
CREATE INDEX idx_customers_email ON public.customers(email);
CREATE INDEX idx_customers_status ON public.customers(status);

-- ============================================================================
-- INVOICES
-- ============================================================================

CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  invoice_number VARCHAR(50) NOT NULL,
  customer_id UUID NOT NULL,
  invoice_date TIMESTAMP WITH TIME ZONE NOT NULL,
  due_date TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) DEFAULT 'draft', -- DRAFT, SENT, PAID, OVERDUE, CANCELLED
  sub_total NUMERIC(12,2) NOT NULL,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL,
  paid_amount NUMERIC(12,2) DEFAULT 0,
  notes TEXT,
  terms TEXT,
  po_number VARCHAR(50),
  sent_date TIMESTAMP WITH TIME ZONE,
  paid_date TIMESTAMP WITH TIME ZONE,
  journal_entry_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, invoice_number),
  FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE RESTRICT,
  FOREIGN KEY (journal_entry_id) REFERENCES public.journal_entries(id) ON DELETE SET NULL
);

CREATE INDEX idx_invoices_tenant_date ON public.invoices(tenant_id, invoice_date DESC);
CREATE INDEX idx_invoices_customer ON public.invoices(customer_id);
CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE INDEX idx_invoices_number ON public.invoices(invoice_number);

-- ============================================================================
-- INVOICE LINE ITEMS
-- ============================================================================

CREATE TABLE public.invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(12,4) NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  tax_rate NUMERIC(5,2) DEFAULT 0,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  sequence INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE CASCADE
);

CREATE INDEX idx_invoice_line_items_invoice ON public.invoice_line_items(invoice_id);

-- ============================================================================
-- PAYMENTS
-- ============================================================================

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  invoice_id UUID NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  payment_date TIMESTAMP WITH TIME ZONE NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  reference_number VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (invoice_id) REFERENCES public.invoices(id) ON DELETE RESTRICT
);

CREATE INDEX idx_payments_tenant ON public.payments(tenant_id);
CREATE INDEX idx_payments_invoice ON public.payments(invoice_id);
CREATE INDEX idx_payments_date ON public.payments(payment_date DESC);

-- ============================================================================
-- TAX CONFIGURATION
-- ============================================================================

CREATE TABLE public.tax_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL,
  rate NUMERIC(5,2) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  applicable_from TIMESTAMP WITH TIME ZONE NOT NULL,
  applicable_to TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, code)
);

CREATE INDEX idx_tax_rates_tenant ON public.tax_rates(tenant_id);

-- ============================================================================
-- TAX JURISDICTIONS
-- ============================================================================

CREATE TABLE public.tax_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  tax_rate_id UUID NOT NULL,
  country VARCHAR(100) NOT NULL,
  state VARCHAR(100),
  city VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, tax_rate_id, country, state, city),
  FOREIGN KEY (tax_rate_id) REFERENCES public.tax_rates(id) ON DELETE CASCADE
);

CREATE INDEX idx_tax_jurisdictions_tenant ON public.tax_jurisdictions(tenant_id);
CREATE INDEX idx_tax_jurisdictions_rate ON public.tax_jurisdictions(tax_rate_id);

-- ============================================================================
-- SALES ORDERS
-- ============================================================================

CREATE TABLE public.sales_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(255) NOT NULL,
  order_number VARCHAR(50) NOT NULL,
  customer_id UUID NOT NULL,
  order_date TIMESTAMP WITH TIME ZONE NOT NULL,
  expected_ship TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) DEFAULT 'pending', -- PENDING, CONFIRMED, SHIPPED, CANCELLED
  sub_total NUMERIC(12,2) NOT NULL,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(tenant_id, order_number),
  FOREIGN KEY (customer_id) REFERENCES public.customers(id) ON DELETE RESTRICT
);

CREATE INDEX idx_sales_orders_tenant_date ON public.sales_orders(tenant_id, order_date DESC);
CREATE INDEX idx_sales_orders_customer ON public.sales_orders(customer_id);
CREATE INDEX idx_sales_orders_status ON public.sales_orders(status);

-- ============================================================================
-- SALES ORDER LINE ITEMS
-- ============================================================================

CREATE TABLE public.sales_order_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_order_id UUID NOT NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(12,4) NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  sequence INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (sales_order_id) REFERENCES public.sales_orders(id) ON DELETE CASCADE
);

CREATE INDEX idx_sales_order_line_items_order ON public.sales_order_line_items(sales_order_id);

-- ============================================================================
-- GRANTS (if using separate schema per tenant)
-- ============================================================================

-- Run tenant-specific grants after migration if using dynamic schemas
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO "tenant-user";
-- GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO "tenant-user";
