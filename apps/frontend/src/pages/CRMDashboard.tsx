import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useAuth } from '../store/auth.store';

interface CRMMetrics {
  totalAccounts: number;
  totalLeads: number;
  totalOpportunities: number;
  pipelineValue: number;
  conversionRate: number;
  averageHealthScore: number;
  thisMonthRevenue: number;
}

interface LeadData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  score: number;
  grade: string;
  status: string;
}

interface OpportunityData {
  id: string;
  name: string;
  accountId: string;
  amount: number;
  probability: number;
  stage: string;
  closeDate: string;
}

interface AccountData {
  id: string;
  accountName: string;
  status: string;
  totalRevenue: number;
  healthScore: number;
  relationshipScore: number;
}

export const CRMDashboard: React.FC = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<CRMMetrics>({
    totalAccounts: 0,
    totalLeads: 0,
    totalOpportunities: 0,
    pipelineValue: 0,
    conversionRate: 0,
    averageHealthScore: 0,
    thisMonthRevenue: 0,
  });

  const [leads, setLeads] = useState<LeadData[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityData[]>([]);
  const [accounts, setAccounts] = useState<AccountData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCRMData();
  }, []);

  const fetchCRMData = async () => {
    try {
      const token = localStorage.getItem('authToken');

      // Fetch metrics
      const metricsRes = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/dashboard/metrics`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (metricsRes.ok) {
        setMetrics(await metricsRes.json());
      }

      // Fetch recent leads
      const leadsRes = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/leads?take=5&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (leadsRes.ok) {
        const data = await leadsRes.json();
        setLeads(data.data || []);
      }

      // Fetch opportunities
      const oppsRes = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/opportunities?take=5&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (oppsRes.ok) {
        const data = await oppsRes.json();
        setOpportunities(data.data || []);
      }

      // Fetch accounts
      const accountsRes = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/accounts?take=5&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (accountsRes.ok) {
        const data = await accountsRes.json();
        setAccounts(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching CRM data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading CRM Dashboard...</p>
        </div>
      </div>
    );
  }

  const leadGradeData = [
    { name: 'Grade A', value: leads.filter(l => l.grade === 'A').length },
    { name: 'Grade B', value: leads.filter(l => l.grade === 'B').length },
    { name: 'Grade C', value: leads.filter(l => l.grade === 'C').length },
    { name: 'Grade D', value: leads.filter(l => l.grade === 'D').length },
  ];

  const opportunityStatusData = [
    { name: 'OPEN', value: opportunities.filter(o => o.stage === 'OPEN').length },
    { name: 'WON', value: opportunities.filter(o => o.stage === 'WON').length },
    { name: 'LOST', value: opportunities.filter(o => o.stage === 'LOST').length },
  ];

  const pipelineData = [
    { name: 'Jan', value: Math.floor(Math.random() * 100000) },
    { name: 'Feb', value: Math.floor(Math.random() * 100000) },
    { name: 'Mar', value: Math.floor(Math.random() * 100000) },
    { name: 'Apr', value: Math.floor(Math.random() * 100000) },
    { name: 'May', value: Math.floor(Math.random() * 100000) },
    { name: 'Jun', value: Math.floor(Math.random() * 100000) },
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">CRM Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {user?.email}</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Accounts</p>
                <p className="text-2xl font-bold text-gray-900">{metrics.totalAccounts}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-blue-600 text-xl">👥</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Leads</p>
                <p className="text-2xl font-bold text-gray-900">{metrics.totalLeads}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <span className="text-green-600 text-xl">🎯</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Pipeline Value</p>
                <p className="text-2xl font-bold text-gray-900">${(metrics.pipelineValue / 1000).toFixed(0)}K</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <span className="text-purple-600 text-xl">💰</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Avg Health Score</p>
                <p className="text-2xl font-bold text-gray-900">{Math.round(metrics.averageHealthScore)}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <span className="text-red-600 text-xl">❤️</span>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Pipeline Trend */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Pipeline Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={pipelineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Lead Grades Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Lead Grades</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={leadGradeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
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

        {/* Opportunities Status */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Opportunities by Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={opportunityStatusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Data Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Leads */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Leads</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Name</th>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Score</th>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {leads.slice(0, 5).map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{lead.firstName} {lead.lastName}</p>
                          <p className="text-gray-600 text-xs">{lead.company}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-900 font-medium">{lead.score}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          lead.grade === 'A' ? 'bg-green-100 text-green-800' :
                          lead.grade === 'B' ? 'bg-blue-100 text-blue-800' :
                          lead.grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {lead.grade}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Opportunities */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Opportunities</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Deal Name</th>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Amount</th>
                    <th className="px-4 py-3 text-left text-gray-700 font-semibold">Prob.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {opportunities.slice(0, 5).map((opp) => (
                    <tr key={opp.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{opp.name}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-900 font-medium">${(opp.amount / 1000).toFixed(0)}K</td>
                      <td className="px-4 py-3 text-gray-900">{opp.probability}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CRMDashboard;
