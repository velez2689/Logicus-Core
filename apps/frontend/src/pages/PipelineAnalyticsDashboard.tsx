import React, { useEffect, useState } from 'react';
import { Row, Col, Spin, message, Table, Progress } from 'antd';
import { FunnelPlotOutlined, CheckCircleOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface PipelineOverview {
  totalOpportunities: number;
  totalPipelineValue: number;
  wonValue: number;
  openValue: number;
  winRate: number;
  avgDealSize: number;
}

interface StageData {
  stage: string;
  count: number;
  value: number;
  avgValue: number;
}

const PipelineAnalyticsDashboard: React.FC = () => {
  const [overview, setOverview] = useState<PipelineOverview | null>(null);
  const [stages, setStages] = useState<StageData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPipelineData();
  }, []);

  const loadPipelineData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company';

      const [overviewRes, stagesRes] = await Promise.all([
        fetch(`http://localhost:3000/api/analytics/${tenantId}/pipeline/overview`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/pipeline/by-stage`),
      ]);

      if (overviewRes.ok) {
        const data = await overviewRes.json();
        setOverview(data);
      }

      if (stagesRes.ok) {
        const data = await stagesRes.json();
        setStages(data);
      }
    } catch (error) {
      message.error('Failed to load pipeline analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Stage',
      dataIndex: 'stage',
      key: 'stage',
      render: (text: string) => (
        <span style={{ fontWeight: 500, color: designTokens.colors.primary.main }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Opportunities',
      dataIndex: 'count',
      key: 'count',
      render: (value: number) => (
        <span style={{ fontWeight: 600 }}>{value}</span>
      ),
    },
    {
      title: 'Total Value',
      dataIndex: 'value',
      key: 'value',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.success, fontWeight: 600 }}>
          ${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}
        </span>
      ),
      sorter: (a: StageData, b: StageData) => a.value - b.value,
    },
    {
      title: 'Avg Deal Size',
      dataIndex: 'avgValue',
      key: 'avgValue',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.info }}>
          ${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}
        </span>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Sales Pipeline Analytics"
        description="Track opportunities, conversion rates, and sales forecasts"
      >
        {/* Key Metrics */}
        <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
          {overview && (
            <>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Pipeline Value"
                  value={overview.totalPipelineValue}
                  suffix="$"
                  icon={<FunnelPlotOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Won Value"
                  value={overview.wonValue}
                  suffix="$"
                  trend="up"
                  trendPercent={12}
                  icon={<CheckCircleOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Win Rate"
                  value={`${overview.winRate.toFixed(1)}%`}
                  trend="up"
                  trendPercent={5}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Avg Deal Size"
                  value={overview.avgDealSize}
                  suffix="$"
                  icon={<ShoppingCartOutlined />}
                />
              </Col>
            </>
          )}
        </Row>

        {/* Pipeline Stages */}
        <ChartContainer title="Opportunities by Stage">
          <Table
            dataSource={stages}
            columns={columns}
            pagination={false}
            rowKey="stage"
          />
        </ChartContainer>

        {/* Pipeline Health */}
        {overview && (
          <ChartContainer title="Pipeline Health">
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Pipeline Composition</h4>
                  <div style={{ marginTop: '15px' }}>
                    <p style={{ marginBottom: '8px' }}>
                      <strong>Open:</strong> ${overview.openValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </p>
                    <Progress
                      percent={(overview.openValue / overview.totalPipelineValue) * 100}
                      strokeColor={designTokens.colors.warning}
                    />
                  </div>
                  <div style={{ marginTop: '15px' }}>
                    <p style={{ marginBottom: '8px' }}>
                      <strong>Won:</strong> ${overview.wonValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </p>
                    <Progress
                      percent={(overview.wonValue / overview.totalPipelineValue) * 100}
                      strokeColor={designTokens.colors.success}
                    />
                  </div>
                </div>
              </Col>
              <Col xs={24} md={12}>
                <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                  <h4 style={{ color: designTokens.colors.primary.main }}>Key Metrics</h4>
                  <div style={{ marginTop: '20px' }}>
                    <p style={{ marginBottom: '10px' }}>
                      <span style={{ color: designTokens.colors.text.secondary }}>Total Opportunities:</span>
                      <strong style={{ float: 'right', color: designTokens.colors.primary.main }}>
                        {overview.totalOpportunities}
                      </strong>
                    </p>
                    <p style={{ marginBottom: '10px' }}>
                      <span style={{ color: designTokens.colors.text.secondary }}>Win Rate:</span>
                      <strong style={{ float: 'right', color: designTokens.colors.success }}>
                        {overview.winRate.toFixed(1)}%
                      </strong>
                    </p>
                    <p>
                      <span style={{ color: designTokens.colors.text.secondary }}>Avg Deal Size:</span>
                      <strong style={{ float: 'right', color: designTokens.colors.info }}>
                        ${overview.avgDealSize.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                      </strong>
                    </p>
                  </div>
                </div>
              </Col>
            </Row>
          </ChartContainer>
        )}
      </AnalyticsDashboard>
    </Spin>
  );
};

export default PipelineAnalyticsDashboard;
