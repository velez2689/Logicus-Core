import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useAuthStore } from '@/store/auth.store';
import { designTokens } from '@/styles/design-tokens';
import Login from '@/pages/Login';
import SignUp from '@/pages/SignUp';
import Dashboard from '@/pages/Dashboard';
import AccountsPage from '@/pages/AccountsPage';
import LeadsPage from '@/pages/LeadsPage';
import ContactsPage from '@/pages/ContactsPage';
import OpportunitiesPage from '@/pages/OpportunitiesPage';
import InvoicesPage from '@/pages/InvoicesPage';
import ChartOfAccountsPage from '@/pages/ChartOfAccountsPage';
import GLLedgerPage from '@/pages/GLLedgerPage';
import CRMPage from '@/pages/CRMPage';
import AccountingPage from '@/pages/AccountingPage';
import RevenueAnalyticsDashboard from '@/pages/RevenueAnalyticsDashboard';
import CustomerAnalyticsDashboard from '@/pages/CustomerAnalyticsDashboard';
import PipelineAnalyticsDashboard from '@/pages/PipelineAnalyticsDashboard';
import FinancialAnalyticsDashboard from '@/pages/FinancialAnalyticsDashboard';
import LeadAnalyticsDashboard from '@/pages/LeadAnalyticsDashboard';
import PredictiveInsightsDashboard from '@/pages/PredictiveInsightsDashboard';
import ProtectedRoute from '@/components/ProtectedRoute';
import './App.css';

function App() {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <ConfigProvider
      theme={{
        token: {
          // Bold & Vibrant Primary Colors
          colorPrimary: designTokens.colors.primary.main,
          colorSuccess: designTokens.colors.success,
          colorWarning: designTokens.colors.warning,
          colorError: designTokens.colors.error,
          colorInfo: designTokens.colors.info,

          // Typography
          fontFamily: designTokens.typography.fontFamily.primary,
          fontSize: 14,
          fontWeightStrong: designTokens.typography.fontWeight.bold,

          // Spacing & Sizing
          borderRadius: parseInt(designTokens.borderRadius.md),
          controlPadding: '8px 16px',
          controlHeight: 36,

          // Colors for various states
          colorBgContainer: designTokens.colors.background.primary,
          colorBgElevated: designTokens.colors.background.secondary,
          colorBorder: designTokens.colors.border.light,
          colorText: designTokens.colors.text.primary,
          colorTextSecondary: designTokens.colors.text.secondary,

          // Motion
          motionUnit: 0.1,
          motionBase: 0,
        },
        algorithm: undefined, // Will use default dark/light detection
      }}
    >
      <BrowserRouter>
        <Routes>
          {/* Auth Routes */}
          <Route path="/login/:tenantId" element={<Login />} />
          <Route path="/signup/:tenantId" element={<SignUp />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard/:tenantId"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* CRM Routes */}
          <Route
            path="/crm/accounts"
            element={
              <ProtectedRoute>
                <AccountsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/crm/leads"
            element={
              <ProtectedRoute>
                <LeadsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/crm/contacts"
            element={
              <ProtectedRoute>
                <ContactsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/crm/opportunities"
            element={
              <ProtectedRoute>
                <OpportunitiesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/crm/activities"
            element={
              <ProtectedRoute>
                <CRMPage moduleName="Activities" />
              </ProtectedRoute>
            }
          />

          {/* Accounting Routes */}
          <Route
            path="/accounting/invoices"
            element={
              <ProtectedRoute>
                <InvoicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounting/reports"
            element={
              <ProtectedRoute>
                <AccountingPage moduleName="Financial Reports" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounting/accounts"
            element={
              <ProtectedRoute>
                <ChartOfAccountsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accounting/ledger"
            element={
              <ProtectedRoute>
                <GLLedgerPage />
              </ProtectedRoute>
            }
          />

          {/* Analytics Routes */}
          <Route
            path="/analytics/revenue"
            element={
              <ProtectedRoute>
                <RevenueAnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics/customers"
            element={
              <ProtectedRoute>
                <CustomerAnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics/pipeline"
            element={
              <ProtectedRoute>
                <PipelineAnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics/financial"
            element={
              <ProtectedRoute>
                <FinancialAnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics/leads"
            element={
              <ProtectedRoute>
                <LeadAnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics/predictive"
            element={
              <ProtectedRoute>
                <PredictiveInsightsDashboard />
              </ProtectedRoute>
            }
          />

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/login/demo-company" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
