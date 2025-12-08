import React, { useState, useEffect } from 'react';
import { useAuth } from '../store/auth.store';
import { Modal } from '../components/Modal';
import { FormInput } from '../components/FormInput';

interface Opportunity {
  id: string;
  name: string;
  accountId: string;
  accountName: string;
  amount: number;
  probability: number;
  stage: string;
  closeDate: string;
  expectedRevenue: number;
  createdAt: string;
}

interface OpportunityFormData {
  name: string;
  accountId: string;
  amount: number;
  probability: number;
  stage: string;
  closeDate: string;
}

const STAGES = [
  { id: 'PROSPECTING', name: 'Prospecting', color: 'bg-gray-400' },
  { id: 'QUALIFICATION', name: 'Qualification', color: 'bg-blue-400' },
  { id: 'PROPOSAL', name: 'Proposal', color: 'bg-yellow-400' },
  { id: 'NEGOTIATION', name: 'Negotiation', color: 'bg-orange-400' },
  { id: 'CLOSED_WON', name: 'Closed Won', color: 'bg-green-400' },
  { id: 'CLOSED_LOST', name: 'Closed Lost', color: 'bg-red-400' },
];

export const OpportunityManagement: React.FC = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [formData, setFormData] = useState<OpportunityFormData>({
    name: '',
    accountId: '',
    amount: 0,
    probability: 50,
    stage: 'PROSPECTING',
    closeDate: '',
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/crm/opportunities?take=100&skip=0`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setOpportunities(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching opportunities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'amount' || name === 'probability' ? parseFloat(value) : value
    }));
  };

  const handleOpenModal = (opportunity?: Opportunity) => {
    if (opportunity) {
      setSelectedOpportunity(opportunity);
      setFormData({
        name: opportunity.name,
        accountId: opportunity.accountId,
        amount: opportunity.amount,
        probability: opportunity.probability,
        stage: opportunity.stage,
        closeDate: opportunity.closeDate,
      });
    } else {
      setSelectedOpportunity(null);
      setFormData({
        name: '',
        accountId: '',
        amount: 0,
        probability: 50,
        stage: 'PROSPECTING',
        closeDate: '',
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);

    try {
      const token = localStorage.getItem('authToken');
      const method = selectedOpportunity ? 'PUT' : 'POST';
      const url = selectedOpportunity
        ? `${import.meta.env.VITE_API_URL}/crm/opportunities/${selectedOpportunity.id}`
        : `${import.meta.env.VITE_API_URL}/crm/opportunities`;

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
        if (selectedOpportunity) {
          setOpportunities(opportunities.map(o => o.id === selectedOpportunity.id ? result : o));
        } else {
          setOpportunities([result, ...opportunities]);
        }
        setIsModalOpen(false);
        setFormData({
          name: '',
          accountId: '',
          amount: 0,
          probability: 50,
          stage: 'PROSPECTING',
          closeDate: '',
        });
      }
    } catch (error) {
      console.error('Error saving opportunity:', error);
    } finally {
      setSubmitLoading(false);
    }
  };

  const opportunitiesByStage = STAGES.map(stage => ({
    ...stage,
    opportunities: opportunities.filter(o => o.stage === stage.id)
  }));

  const totalPipelineValue = opportunities.reduce((sum, opp) => sum + opp.expectedRevenue, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Opportunities...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Pipeline Management</h1>
            <p className="text-gray-600 mt-2">Track sales opportunities through the pipeline</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            + New Opportunity
          </button>
        </div>

        {/* Pipeline Summary */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-gray-600 text-sm">Total Opportunities</p>
              <p className="text-2xl font-bold text-gray-900">{opportunities.length}</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Pipeline Value</p>
              <p className="text-2xl font-bold text-green-600">${(totalPipelineValue / 1000).toFixed(0)}K</p>
            </div>
            <div>
              <p className="text-gray-600 text-sm">Avg Probability</p>
              <p className="text-2xl font-bold text-blue-600">
                {opportunities.length > 0
                  ? (opportunities.reduce((sum, o) => sum + o.probability, 0) / opportunities.length).toFixed(0)
                  : 0}%
              </p>
            </div>
          </div>
        </div>

        {/* Kanban Board */}
        <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          {opportunitiesByStage.map(stage => (
            <div key={stage.id} className="bg-white rounded-lg shadow p-4">
              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 text-sm flex items-center">
                  <div className={`w-3 h-3 ${stage.color} rounded-full mr-2`}></div>
                  {stage.name}
                </h3>
                <p className="text-gray-600 text-xs mt-1">{stage.opportunities.length} deals</p>
                {stage.opportunities.length > 0 && (
                  <p className="text-gray-600 text-xs mt-1">
                    ${(stage.opportunities.reduce((sum, o) => sum + o.expectedRevenue, 0) / 1000).toFixed(0)}K
                  </p>
                )}
              </div>
              <div className="space-y-3 min-h-[400px]">
                {stage.opportunities.map(opp => (
                  <div
                    key={opp.id}
                    onClick={() => handleOpenModal(opp)}
                    className="bg-gray-50 border border-gray-200 rounded p-3 cursor-pointer hover:bg-blue-50 transition"
                  >
                    <h4 className="font-medium text-gray-900 text-sm truncate">{opp.name}</h4>
                    <p className="text-gray-600 text-xs mt-1 truncate">{opp.accountName}</p>
                    <div className="mt-2 space-y-1">
                      <p className="text-gray-900 font-semibold text-xs">${(opp.amount / 1000).toFixed(0)}K</p>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600 text-xs">Probability</span>
                        <span className="text-gray-900 font-medium text-xs">{opp.probability}%</span>
                      </div>
                      <div className="w-full bg-gray-300 rounded-full h-1.5">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full"
                          style={{ width: `${opp.probability}%` }}
                        ></div>
                      </div>
                    </div>
                    <p className="text-gray-500 text-xs mt-2">{new Date(opp.closeDate).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Opportunity Form Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={selectedOpportunity ? `Edit Opportunity: ${selectedOpportunity.name}` : 'Create New Opportunity'}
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
                {submitLoading ? 'Saving...' : 'Save Opportunity'}
              </button>
            </>
          }
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
              label="Opportunity Name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Deal name..."
              required
            />
            <FormInput
              label="Account"
              name="accountId"
              value={formData.accountId}
              onChange={handleInputChange}
              placeholder="Account ID"
              required
            />
            <FormInput
              label="Amount"
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleInputChange}
              required
            />
            <FormInput
              label="Probability (%)"
              type="number"
              name="probability"
              value={formData.probability}
              onChange={handleInputChange}
              min="0"
              max="100"
              required
            />
            <FormInput
              label="Stage"
              name="stage"
              value={formData.stage}
              onChange={handleInputChange}
              as="select"
              options={STAGES.map(s => ({ label: s.name, value: s.id }))}
            />
            <FormInput
              label="Close Date"
              type="date"
              name="closeDate"
              value={formData.closeDate}
              onChange={handleInputChange}
              required
            />
          </form>
        </Modal>
      </div>
    </div>
  );
};

export default OpportunityManagement;
