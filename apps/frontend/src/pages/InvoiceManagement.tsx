import React, { useState, useEffect } from 'react';
import { useAuth } from '../store/auth.store';
import { DataTable, TableColumn } from '../components/DataTable';
import { Modal } from '../components/Modal';
import { FormInput } from '../components/FormInput';

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  tax: number;
  totalAmount: number;
  status: string;
  dueDate: string;
  issuedDate: string;
  daysPastDue: number;
  description?: string;
}

interface InvoiceFormData {
  invoiceNumber: string;
  customerName: string;
  amount: number;
  tax: number;
  dueDate: string;
  issuedDate: string;
  description?: string;
}

export const InvoiceManagement: React.FC = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [formData, setFormData] = useState<InvoiceFormData>({
    invoiceNumber: '',
    customerName: '',
    amount: 0,
    tax: 0,
    dueDate: '',
    issuedDate: new Date().toISOString().split('T')[0],
    description: '',
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/accounting/invoices?take=50&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'amount' || name === 'tax' ? parseFloat(value) : value
    }));
  };

  const handleOpenModal = (invoice?: Invoice) => {
    if (invoice) {
      setSelectedInvoice(invoice);
      setFormData({
        invoiceNumber: invoice.invoiceNumber,
        customerName: invoice.customerName,
        amount: invoice.amount,
        tax: invoice.tax,
        dueDate: invoice.dueDate,
        issuedDate: invoice.issuedDate,
        description: invoice.description || '',
      });
    } else {
      setSelectedInvoice(null);
      setFormData({
        invoiceNumber: '',
        customerName: '',
        amount: 0,
        tax: 0,
        dueDate: '',
        issuedDate: new Date().toISOString().split('T')[0],
        description: '',
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);

    try {
      const token = localStorage.getItem('authToken');
      const method = selectedInvoice ? 'PUT' : 'POST';
      const url = selectedInvoice
        ? `${import.meta.env.VITE_API_URL}/accounting/invoices/${selectedInvoice.id}`
        : `${import.meta.env.VITE_API_URL}/accounting/invoices`;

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
        if (selectedInvoice) {
          setInvoices(invoices.map(i => i.id === selectedInvoice.id ? result : i));
        } else {
          setInvoices([result, ...invoices]);
        }
        setIsModalOpen(false);
        setFormData({
          invoiceNumber: '',
          customerName: '',
          amount: 0,
          tax: 0,
          dueDate: '',
          issuedDate: new Date().toISOString().split('T')[0],
          description: '',
        });
      }
    } catch (error) {
      console.error('Error saving invoice:', error);
    } finally {
      setSubmitLoading(false);
    }
  };

  const getStatusColor = (status: string, daysPastDue: number) => {
    if (status === 'PAID') return 'bg-green-100 text-green-800';
    if (daysPastDue > 0) return 'bg-red-100 text-red-800';
    if (status === 'DRAFT') return 'bg-gray-100 text-gray-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const filteredInvoices = invoices.filter(invoice => {
    if (filterStatus === 'ALL') return true;
    if (filterStatus === 'OVERDUE') return invoice.daysPastDue > 0;
    return invoice.status === filterStatus;
  });

  const columns: TableColumn<Invoice>[] = [
    {
      header: 'Invoice #',
      accessor: 'invoiceNumber',
      sortable: true,
    },
    {
      header: 'Customer',
      accessor: 'customerName',
      sortable: true,
    },
    {
      header: 'Amount',
      accessor: 'totalAmount',
      render: (value) => `$${(value / 1000).toFixed(0)}K`,
    },
    {
      header: 'Issued Date',
      accessor: 'issuedDate',
      render: (value) => new Date(value).toLocaleDateString(),
    },
    {
      header: 'Due Date',
      accessor: 'dueDate',
      render: (value) => new Date(value).toLocaleDateString(),
    },
    {
      header: 'Days Past Due',
      accessor: 'daysPastDue',
      render: (value) => (
        <span className={value > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
          {value > 0 ? `${value}d` : 'Current'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (value, row) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(value, row.daysPastDue)}`}>
          {value}
        </span>
      ),
    },
  ];

  const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidInvoices = filteredInvoices.filter(inv => inv.status === 'PAID').length;
  const overdueInvoices = filteredInvoices.filter(inv => inv.daysPastDue > 0).length;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Invoice Management</h1>
            <p className="text-gray-600 mt-2">Track and manage customer invoices</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            + New Invoice
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Total Revenue</p>
            <p className="text-2xl font-bold text-green-600 mt-2">${(totalRevenue / 1000).toFixed(0)}K</p>
            <p className="text-gray-500 text-xs mt-2">{filteredInvoices.length} invoices</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Paid Invoices</p>
            <p className="text-2xl font-bold text-blue-600 mt-2">{paidInvoices}</p>
            <p className="text-gray-500 text-xs mt-2">{((paidInvoices / filteredInvoices.length) * 100 || 0).toFixed(0)}% collected</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Overdue Invoices</p>
            <p className={`text-2xl font-bold ${overdueInvoices > 0 ? 'text-red-600' : 'text-green-600'} mt-2`}>
              {overdueInvoices}
            </p>
            <p className="text-gray-500 text-xs mt-2">Needs attention</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Outstanding</p>
            <p className="text-2xl font-bold text-orange-600 mt-2">
              ${(filteredInvoices
                .filter(inv => inv.status !== 'PAID')
                .reduce((sum, inv) => sum + inv.totalAmount, 0) / 1000).toFixed(0)}K
            </p>
            <p className="text-gray-500 text-xs mt-2">Awaiting payment</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>
          <div className="flex items-center gap-4">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Invoices</option>
              <option value="DRAFT">Draft</option>
              <option value="SENT">Sent</option>
              <option value="PAID">Paid</option>
              <option value="OVERDUE">Overdue</option>
            </select>
          </div>
        </div>

        {/* Invoices Table */}
        <DataTable
          columns={columns}
          data={filteredInvoices}
          loading={loading}
          title={`Invoices (${filteredInvoices.length})`}
          onRowClick={(invoice) => handleOpenModal(invoice)}
          emptyMessage="No invoices found"
        />

        {/* Invoice Form Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={selectedInvoice ? `Edit Invoice: ${selectedInvoice.invoiceNumber}` : 'Create New Invoice'}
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
                {submitLoading ? 'Saving...' : 'Save Invoice'}
              </button>
            </>
          }
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              label="Invoice Number"
              name="invoiceNumber"
              value={formData.invoiceNumber}
              onChange={handleInputChange}
              placeholder="INV-001"
              required
            />
            <FormInput
              label="Customer Name"
              name="customerName"
              value={formData.customerName}
              onChange={handleInputChange}
              placeholder="Customer name..."
              required
            />
            <FormInput
              label="Amount"
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleInputChange}
              placeholder="0.00"
              required
            />
            <FormInput
              label="Tax"
              type="number"
              name="tax"
              value={formData.tax}
              onChange={handleInputChange}
              placeholder="0.00"
            />
            <FormInput
              label="Issued Date"
              type="date"
              name="issuedDate"
              value={formData.issuedDate}
              onChange={handleInputChange}
              required
            />
            <FormInput
              label="Due Date"
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleInputChange}
              required
            />
            <FormInput
              label="Description"
              name="description"
              value={formData.description || ''}
              onChange={handleInputChange}
              as="textarea"
              placeholder="Invoice description..."
              rows={3}
            />
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default InvoiceManagement;
