import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useAuth } from '../store/auth.store';

interface AccountingMetrics {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  equity: number;
  currentRatio: number;
  quickRatio: number;
  debtToEquity: number;
  profitMargin: number;
  roe: number;
  roa: number;
  outstandingInvoices: number;
  totalTaxLiability: number;
}

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  dueDate: string;
  status: string;
  daysPastDue: number;
}

interface ExpenseData {
  category: string;
  amount: number;
}

export const AccountingDashboard: React.FC = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<AccountingMetrics>({
    totalRevenue: 0,
    totalExpenses: 0,
    netIncome: 0,
    totalAssets: 0,
    totalLiabilities: 0,
    equity: 0,
    currentRatio: 0,
    quickRatio: 0,
    debtToEquity: 0,
    profitMargin: 0,
    roe: 0,
    roa: 0,
    outstandingInvoices: 0,
    totalTaxLiability: 0,
  });

  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [expenses, setExpenses] = useState<ExpenseData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAccountingData();
  }, []);

  const fetchAccountingData = async () => {
    try {
      const token = localStorage.getItem('authToken');

      // Fetch financial metrics
      const metricsRes = await fetch(
        `${import.meta.env.VITE_API_URL}/accounting/reports/consolidated`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data.metrics || {});
        setExpenses(data.expensesByCategory || []);
      }

      // Fetch outstanding invoices
      const invoicesRes = await fetch(
        `${import.meta.env.VITE_API_URL}/accounting/invoices?status=OUTSTANDING&take=5&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (invoicesRes.ok) {
        const data = await invoicesRes.json();
        setInvoices(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching accounting data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Accounting Dashboard...</p>
        </div>
      </div>
    );
  }

  const monthlyRevenueData = [
    { name: 'Jan', revenue: Math.floor(Math.random() * 100000), expenses: Math.floor(Math.random() * 60000) },
    { name: 'Feb', revenue: Math.floor(Math.random() * 120000), expenses: Math.floor(Math.random() * 70000) },
    { name: 'Mar', revenue: Math.floor(Math.random() * 110000), expenses: Math.floor(Math.random() * 65000) },
    { name: 'Apr', revenue: Math.floor(Math.random() * 130000), expenses: Math.floor(Math.random() * 75000) },
    { name: 'May', revenue: Math.floor(Math.random() * 125000), expenses: Math.floor(Math.random() * 72000) },
    { name: 'Jun', revenue: Math.floor(Math.random() * 140000), expenses: Math.floor(Math.random() * 80000) },
  ];

  const balanceSheetData = [
    { name: 'Assets', value: metrics.totalAssets || 0 },
    { name: 'Liabilities', value: metrics.totalLiabilities || 0 },
    { name: 'Equity', value: metrics.equity || 0 },
  ];

  const COLORS = ['#3b82f6', '#ef4444', '#10b981'];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Accounting Dashboard</h1>
          <p className="text-gray-600 mt-2">Financial Overview - {user?.email}</p>
        </div>

        {/* Income Statement Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">${(metrics.totalRevenue / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <span className="text-green-600 text-xl">📈</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Expenses</p>
                <p className="text-2xl font-bold text-red-600">${(metrics.totalExpenses / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <span className="text-red-600 text-xl">💸</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Net Income</p>
                <p className={`text-2xl font-bold ${metrics.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${(metrics.netIncome / 1000).toFixed(0)}K
                </p>
              </div>
              <div className={`w-12 h-12 ${metrics.netIncome >= 0 ? 'bg-green-100' : 'bg-red-100'} rounded-lg flex items-center justify-center`}>
                <span className={`text-xl ${metrics.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>💰</span>
              </div>
            </div>
          </div>
        </div>

        {/* Balance Sheet Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Assets</p>
                <p className="text-2xl font-bold text-blue-600">${(metrics.totalAssets / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 text-xl">🏦</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Liabilities</p>
                <p className="text-2xl font-bold text-orange-600">${(metrics.totalLiabilities / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <span className="text-orange-600 text-xl">📋</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Equity</p>
                <p className="text-2xl font-bold text-purple-600">${(metrics.equity / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <span className="text-purple-600 text-xl">📊</span>
              </div>
            </div>
          </div>
        </div>

        {/* Financial Ratios */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Current Ratio</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{metrics.currentRatio?.toFixed(2)}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Quick Ratio</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{metrics.quickRatio?.toFixed(2)}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Debt-to-Equity</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{metrics.debtToEquity?.toFixed(2)}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Profit Margin</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{(metrics.profitMargin * 100)?.toFixed(1)}%</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">ROE</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{(metrics.roe * 100)?.toFixed(1)}%</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">ROA</p>
            <p className="text-xl font-bold text-gray-900 mt-1">{(metrics.roa * 100)?.toFixed(1)}%</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Revenue vs Expenses Trend */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue vs Expenses Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyRevenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Balance Sheet Composition */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Balance Sheet Composition</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={balanceSheetData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: $${(entry.value / 1000).toFixed(0)}K`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expenses by Category */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Expenses by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={expenses}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="amount" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Outstanding Invoices */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Outstanding Invoices</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Invoice #</th>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Customer</th>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Amount</th>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Due Date</th>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Days Past Due</th>
                  <th className="px-4 py-3 text-left text-gray-700 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{invoice.invoiceNumber}</td>
                    <td className="px-4 py-3 text-gray-600">{invoice.customerName}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">${(invoice.amount / 1000).toFixed(0)}K</td>
                    <td className="px-4 py-3 text-gray-600">{new Date(invoice.dueDate).toLocaleDateString()}</td>
                    <td className={`px-4 py-3 font-medium ${invoice.daysPastDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {invoice.daysPastDue > 0 ? `${invoice.daysPastDue}d` : 'Current'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        invoice.status === 'PAID' ? 'bg-green-100 text-green-800' :
                        invoice.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {invoice.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountingDashboard;
