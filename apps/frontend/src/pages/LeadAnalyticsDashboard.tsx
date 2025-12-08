import React, { useEffect, useState } from 'react';
import { Row, Col, Spin, message, Table, Segmented } from 'antd';
import { RiseOutlined, AimOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface LeadMetrics {
  totalLeads: number;
  newLeads: number;
  qualifiedLeads: number;
  convertedLeads: number;
  conversionRate: number;
  qualificationRate: number;
}

interface LeadSource {
  source: string;
  count: number;
  converted: number;
  conversionRate: number;
}

const LeadAnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<LeadMetrics | null>(null);
  const [sources, setSources] = useState<LeadSource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeadData();
  }, []);

  const loadLeadData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company';

      const [metricsRes, sourcesRes] = await Promise.all([
        fetch(`http://localhost:3000/api/analytics/${tenantId}/leads/metrics`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/leads/by-source`),
      ]);

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data);
      }

      if (sourcesRes.ok) {
        const data = await sourcesRes.json();
        setSources(data);
      }
    } catch (error) {
      message.error('Failed to load lead analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Lead Source',
      dataIndex: 'source',
      key: 'source',
      render: (text: string) => (
        <span style={{ fontWeight: 500, color: designTokens.colors.primary.main }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Total Leads',
      dataIndex: 'count',
      key: 'count',
      render: (value: number) => (
        <span style={{ fontWeight: 600 }}>{value}</span>
      ),
      sorter: (a: LeadSource, b: LeadSource) => a.count - b.count,
    },
    {
      title: 'Converted',
      dataIndex: 'converted',
      key: 'converted',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.success, fontWeight: 600 }}>
          {value}
        </span>
      ),
    },
    {
      title: 'Conversion Rate',
      dataIndex: 'conversionRate',
      key: 'conversionRate',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.info }}>
          {value.toFixed(1)}%
        </span>
      ),
      sorter: (a: LeadSource, b: LeadSource) => a.conversionRate - b.conversionRate,
    },
  ];

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Lead Performance"
        description="Track lead sources, conversion rates, and quality"
      >
        {/* Key Metrics */}
        <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
          {metrics && (
            <>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Leads"
                  value={metrics.totalLeads}
                  icon={<UsergroupAddOutlined />}
                  trend="up"
                  trendPercent={14}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Qualified Leads"
                  value={metrics.qualifiedLeads}
                  icon={<AimOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Converted Leads"
                  value={metrics.convertedLeads}
                  trend="up"
                  trendPercent={9}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Conversion Rate"
                  value={`${metrics.conversionRate.toFixed(1)}%`}
                  icon={<RiseOutlined />}
                />
              </Col>
            </>
          )}
        </Row>

        {/* Lead Sources */}
        <ChartContainer title="Lead Sources Performance">
          <Table
            dataSource={sources}
            columns={columns}
            pagination={false}
            rowKey="source"
          />
        </ChartContainer>

        {/* Lead Quality Breakdown */}
        {metrics && (
          <ChartContainer title="Lead Status Breakdown">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={8}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg, textAlign: 'center' }}>
                  <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                    New Leads
                  </h4>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.info }}>
                    {metrics.newLeads}
                  </p>
                  <p style={{ color: designTokens.colors.text.secondary, marginTop: '8px' }}>
                    {metrics.totalLeads > 0 ? ((metrics.newLeads / metrics.totalLeads) * 100).toFixed(1) : 0}% of total
                  </p>
                </div>
              </Col>
              <Col xs={24} md={8}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg, textAlign: 'center' }}>
                  <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                    Qualified
                  </h4>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.warning }}>
                    {metrics.qualifiedLeads}
                  </p>
                  <p style={{ color: designTokens.colors.text.secondary, marginTop: '8px' }}>
                    {metrics.qualificationRate.toFixed(1)}% qualified rate
                  </p>
                </div>
              </Col>
              <Col xs={24} md={8}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg, textAlign: 'center' }}>
                  <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                    Converted
                  </h4>
                  <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.success }}>
                    {metrics.convertedLeads}
                  </p>
                  <p style={{ color: designTokens.colors.text.secondary, marginTop: '8px' }}>
                    {metrics.conversionRate.toFixed(1)}% conversion rate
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

export default LeadAnalyticsDashboard;
