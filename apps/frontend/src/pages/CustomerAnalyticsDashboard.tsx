import React, { useEffect, useState } from 'react';
import { Row, Col, Table, Spin, message, Progress } from 'antd';
import { TeamOutlined, UserAddOutlined, CheckOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface CustomerMetrics {
  totalCustomers: number;
  activeCustomers: number;
  dormantCustomers: number;
  totalCustomerValue: number;
  averageCustomerValue: number;
  customersWithMultipleInvoices: number;
}

interface Segmentation {
  premium: number;
  standard: number;
  starter: number;
  inactive: number;
}

const CustomerAnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<CustomerMetrics | null>(null);
  const [segmentation, setSegmentation] = useState<Segmentation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomerData();
  }, []);

  const loadCustomerData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company';

      const [metricsRes, segRes] = await Promise.all([
        fetch(`http://localhost:3000/api/analytics/${tenantId}/customers/metrics`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/customers/segmentation`),
      ]);

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data);
      }

      if (segRes.ok) {
        const data = await segRes.json();
        setSegmentation(data);
      }
    } catch (error) {
      message.error('Failed to load customer analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Customer Analytics"
        description="Understand your customer base, segments, and lifetime value"
      >
        {/* Key Metrics */}
        <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
          {metrics && (
            <>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Customers"
                  value={metrics.totalCustomers}
                  icon={<TeamOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Active Customers"
                  value={metrics.activeCustomers}
                  trend="up"
                  trendPercent={8}
                  icon={<CheckOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Avg Customer Value"
                  value={metrics.averageCustomerValue}
                  suffix="$"
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Customer Value"
                  value={metrics.totalCustomerValue}
                  suffix="$"
                  icon={<UserAddOutlined />}
                />
              </Col>
            </>
          )}
        </Row>

        {/* Customer Segmentation */}
        {segmentation && (
          <ChartContainer title="Customer Segmentation">
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} md={6}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Premium
                  </h3>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.success }}>
                    {segmentation.premium}
                  </p>
                  <Progress
                    type="circle"
                    percent={segmentation.premium > 0 ? 75 : 0}
                    format={() => '>$50K'}
                  />
                </div>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Standard
                  </h3>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.info }}>
                    {segmentation.standard}
                  </p>
                  <Progress
                    type="circle"
                    percent={segmentation.standard > 0 ? 50 : 0}
                    format={() => '$10K-50K'}
                  />
                </div>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Starter
                  </h3>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.warning }}>
                    {segmentation.starter}
                  </p>
                  <Progress
                    type="circle"
                    percent={segmentation.starter > 0 ? 25 : 0}
                    format={() => '<$10K'}
                  />
                </div>
              </Col>
              <Col xs={24} sm={12} md={6}>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <h3 style={{ color: designTokens.colors.primary.main, marginBottom: '10px' }}>
                    Inactive
                  </h3>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.error }}>
                    {segmentation.inactive}
                  </p>
                  <Progress
                    type="circle"
                    percent={segmentation.inactive > 0 ? 100 : 0}
                    format={() => '$0'}
                  />
                </div>
              </Col>
            </Row>
          </ChartContainer>
        )}

        {/* Retention Info */}
        {metrics && (
          <ChartContainer title="Customer Health">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Multi-Invoice Customers</h4>
                  <p style={{ fontSize: '20px', fontWeight: 'bold', color: designTokens.colors.success }}>
                    {metrics.customersWithMultipleInvoices} / {metrics.totalCustomers}
                  </p>
                  <Progress
                    percent={metrics.totalCustomers > 0 ? (metrics.customersWithMultipleInvoices / metrics.totalCustomers) * 100 : 0}
                    strokeColor={designTokens.colors.success}
                  />
                </div>
              </Col>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Active vs Dormant</h4>
                  <p style={{ fontSize: '20px', fontWeight: 'bold', color: designTokens.colors.info }}>
                    {metrics.activeCustomers} Active | {metrics.dormantCustomers} Dormant
                  </p>
                  <Progress
                    percent={metrics.totalCustomers > 0 ? (metrics.activeCustomers / metrics.totalCustomers) * 100 : 0}
                    strokeColor={designTokens.colors.info}
                  />
                </div>
              </Col>
            </Row>
          </ChartContainer>
        )}
      </AnalyticsDashboard>
    </Spin>
  );
};

export default CustomerAnalyticsDashboard;
