import React, { useEffect, useState } from 'react';
import { Row, Col, Spin, message, Table } from 'antd';
import { BarChartOutlined, DollarOutlined, CreditCardOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  grossProfit: number;
  profitMargin: number;
  invoiceCount: number;
  paidInvoices: number;
}

interface CashFlow {
  totalInvoiced: number;
  totalReceived: number;
  totalOutstanding: number;
  collectionRate: number;
  daysOutstanding: number;
}

const FinancialAnalyticsDashboard: React.FC = () => {
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [cashFlow, setCashFlow] = useState<CashFlow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFinancialData();
  }, []);

  const loadFinancialData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company';

      const [summaryRes, cashFlowRes] = await Promise.all([
        fetch(`http://localhost:3000/api/analytics/${tenantId}/financial/summary`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/financial/cash-flow`),
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data);
      }

      if (cashFlowRes.ok) {
        const data = await cashFlowRes.json();
        setCashFlow(data);
      }
    } catch (error) {
      message.error('Failed to load financial analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Financial Performance"
        description="Analyze income, expenses, cash flow, and financial ratios"
      >
        {/* Income Statement Metrics */}
        <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
          {summary && (
            <>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Revenue"
                  value={summary.totalRevenue}
                  suffix="$"
                  icon={<DollarOutlined />}
                  trend="up"
                  trendPercent={18}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Expenses"
                  value={summary.totalExpenses}
                  suffix="$"
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Gross Profit"
                  value={summary.grossProfit}
                  suffix="$"
                  trend="up"
                  trendPercent={22}
                  icon={<BarChartOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Profit Margin"
                  value={`${summary.profitMargin.toFixed(1)}%`}
                />
              </Col>
            </>
          )}
        </Row>

        {/* Cash Flow Metrics */}
        {cashFlow && (
          <ChartContainer title="Cash Flow Analysis">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Outstanding Receivables</h4>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.warning, marginTop: '10px' }}>
                    ${cashFlow.totalOutstanding.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </p>
                  <p style={{ color: designTokens.colors.text.secondary, marginTop: '10px' }}>
                    {cashFlow.daysOutstanding} days outstanding on average
                  </p>
                </div>
              </Col>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Collection Rate</h4>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.success, marginTop: '10px' }}>
                    {cashFlow.collectionRate.toFixed(1)}%
                  </p>
                  <p style={{ color: designTokens.colors.text.secondary, marginTop: '10px' }}>
                    of invoiced amount collected
                  </p>
                </div>
              </Col>
            </Row>
          </ChartContainer>
        )}

        {/* Invoice Summary */}
        {summary && (
          <ChartContainer title="Invoice Summary">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Total Invoices
                  </h3>
                  <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.info }}>
                    {summary.invoiceCount}
                  </p>
                </div>
              </Col>
              <Col xs={24} md={8}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Paid Invoices
                  </h3>
                  <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.success }}>
                    {summary.paidInvoices}
                  </p>
                </div>
              </Col>
              <Col xs={24} md={8}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Pending
                  </h3>
                  <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.warning }}>
                    {summary.invoiceCount - summary.paidInvoices}
                  </p>
                </div>
              </Col>
            </Row>
          </ChartContainer>
        )}
      </AnalyticsDashboard>
    </Spin>
  );
};

export default FinancialAnalyticsDashboard;
