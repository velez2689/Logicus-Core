import React, { useState, useEffect } from 'react';
import { useAuth } from '../store/auth.store';
import { DataTable, TableColumn } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { FormInput } from '../components/FormInput';

interface Account {
  id: string;
  accountName: string;
  industry: string;
  status: string;
  totalRevenue: number;
  healthScore: number;
  relationshipScore: number;
  contacts: number;
  opportunities: number;
  createdAt: string;
}

interface AccountFormData {
  accountName: string;
  industry: string;
  status: string;
  description?: string;
}

export const AccountManagement: React.FC = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [formData, setFormData] = useState<AccountFormData>({
    accountName: '',
    industry: '',
    status: 'ACTIVE',
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/accounts?take=50&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleOpenModal = (account?: Account) => {
    if (account) {
      setSelectedAccount(account);
      setFormData({
        accountName: account.accountName,
        industry: '',
        status: account.status,
      });
    } else {
      setSelectedAccount(null);
      setFormData({
        accountName: '',
        industry: '',
        status: 'ACTIVE',
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);

    try {
      const token = localStorage.getItem('authToken');
      const method = selectedAccount ? 'PUT' : 'POST';
      const url = selectedAccount
        ? `${import.meta.env.VITE_API_URL}/crm/accounts/${selectedAccount.id}`
        : `${import.meta.env.VITE_API_URL}/crm/accounts`;

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        const result = await res.json();
        if (selectedAccount) {
          setAccounts(accounts.map(a => a.id === selectedAccount.id ? result : a));
        } else {
          setAccounts([result, ...accounts]);
        }
        setIsModalOpen(false);
        setFormData({
          accountName: '',
          industry: '',
          status: 'ACTIVE',
        });
      }
    } catch (error) {
      console.error('Error saving account:', error);
    } finally {
      setSubmitLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'INACTIVE':
        return 'bg-gray-100 text-gray-800';
      case 'AT_RISK':
        return 'bg-orange-100 text-orange-800';
      case 'CHURNED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const columns: TableColumn<Account>[] = [
    {
      header: 'Account Name',
      accessor: 'accountName',
      sortable: true,
    },
    {
      header: 'Industry',
      accessor: 'industry',
      sortable: true,
    },
    {
      header: 'Revenue',
      accessor: 'totalRevenue',
      render: (value) => `$${(value / 1000).toFixed(0)}K`,
    },
    {
      header: 'Health Score',
      accessor: 'healthScore',
      render: (value) => (
        <div className="flex items-center space-x-2">
          <div className="w-24 bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full"
              style={{ width: `${Math.min(value, 100)}%` }}
            ></div>
          </div>
          <span className={`font-medium ${getHealthScoreColor(value)}`}>{value}</span>
        </div>
      ),
    },
    {
      header: 'Contacts',
      accessor: 'contacts',
      sortable: true,
    },
    {
      header: 'Opportunities',
      accessor: 'opportunities',
      sortable: true,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (value) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(value)}`}>
          {value}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Account Management</h1>
            <p className="text-gray-600 mt-2">Manage customer accounts and track health</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            + New Account
          </button>
        </div>

        {/* Accounts Table */}
        <DataTable
          columns={columns}
          data={accounts}
          loading={loading}
          title={`Accounts (${accounts.length})`}
          onRowClick={(account) => handleOpenModal(account)}
          emptyMessage="No accounts found"
        />

        {/* Account Form Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={selectedAccount ? `Edit Account: ${selectedAccount.accountName}` : 'Create New Account'}
          size="md"
          actions={
            <>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition disabled:opacity-50"
              >
                {submitLoading ? 'Saving...' : 'Save Account'}
              </button>
            </>
          }
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              label="Account Name"
              name="accountName"
              value={formData.accountName}
              onChange={handleInputChange}
              placeholder="Acme Corporation"
              required
            />
            <FormInput
              label="Industry"
              name="industry"
              value={formData.industry}
              onChange={handleInputChange}
              placeholder="Technology"
            />
            <FormInput
              label="Status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              as="select"
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
                { label: 'At Risk', value: 'AT_RISK' },
                { label: 'Churned', value: 'CHURNED' },
              ]}
            />
            <FormInput
              label="Description"
              name="description"
              value={formData.description || ''}
              onChange={handleInputChange}
              as="textarea"
              placeholder="Account description..."
              rows={3}
            />
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default AccountManagement;
