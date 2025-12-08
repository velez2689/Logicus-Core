import React, { useEffect, useState } from 'react';
import { Row, Col, Spin, message, Alert, Card } from 'antd';
import { WarningOutlined, ArrowUpOutlined, AlertOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface PredictiveMetrics {
  churnRisk: {
    totalCustomers: number;
    highRiskChurn: number;
    mediumRiskChurn: number;
    lowRiskChurn: number;
    estimatedChurnRate: number;
  };
  upsellOpportunities: number;
  projectedRevenue: number;
  growthMetrics: {
    monthlyCustomerGrowth: number;
    monthlyRevenueGrowth: number;
    activePipelineValue: number;
    totalOpportunities: number;
    winningOpportunitiesValue: number;
  };
}

const PredictiveInsightsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<PredictiveMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPredictiveData();
  }, []);

  const loadPredictiveData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company';

      const res = await fetch(`http://localhost:3000/api/analytics/${tenantId}/predictive/all-metrics`);
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (error) {
      message.error('Failed to load predictive insights');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Predictive Insights"
        description="AI-powered forecasts, churn risk analysis, and growth opportunities"
      >
        {/* Growth Metrics */}
        {metrics && (
          <>
            <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Projected Revenue"
                  value={metrics.projectedRevenue}
                  suffix="$"
                  icon={<ArrowUpOutlined />}
                  trend="up"
                  trendPercent={21}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Monthly Customer Growth"
                  value={metrics.growthMetrics.monthlyCustomerGrowth}
                  trend="up"
                  trendPercent={8}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Monthly Revenue Growth"
                  value={metrics.growthMetrics.monthlyRevenueGrowth}
                  suffix="$"
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Active Pipeline"
                  value={metrics.growthMetrics.activePipelineValue}
                  suffix="$"
                  icon={<ArrowUpOutlined />}
                />
              </Col>
            </Row>

            {/* Churn Risk Analysis */}
            <ChartContainer title="Customer Churn Risk Analysis">
              <Alert
                message={`${metrics.churnRisk.estimatedChurnRate.toFixed(1)}% of customers are at risk of churning in the next 90 days`}
                type={metrics.churnRisk.estimatedChurnRate > 20 ? 'warning' : 'info'}
                showIcon
                icon={<AlertOutlined />}
                style={{ marginBottom: '20px' }}
              />

              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                    <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                      High Risk (6+ months inactive)
                    </h4>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.error }}>
                      {metrics.churnRisk.highRiskChurn}
                    </p>
                    <p style={{ color: designTokens.colors.text.secondary, marginTop: '8px' }}>
                      {metrics.churnRisk.totalCustomers > 0 ? ((metrics.churnRisk.highRiskChurn / metrics.churnRisk.totalCustomers) * 100).toFixed(1) : 0}% of customer base
                    </p>
                    <p style={{ marginTop: '10px', fontSize: '12px', color: designTokens.colors.error }}>
                      Action required: Immediate engagement campaign
                    </p>
                  </div>
                </Col>
                <Col xs={24} md={12}>
                  <div style={{ padding: '20px', background: designTokens.colors.background.tertiary, borderRadius: designTokens.borderRadius.lg }}>
                    <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                      Medium Risk (3-6 months inactive)
                    </h4>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: designTokens.colors.warning }}>
                      {metrics.churnRisk.mediumRiskChurn}
                    </p>
                    <p style={{ color: designTokens.colors.text.secondary, marginTop: '8px' }}>
                      {metrics.churnRisk.totalCustomers > 0 ? ((metrics.churnRisk.mediumRiskChurn / metrics.churnRisk.totalCustomers) * 100).toFixed(1) : 0}% of customer base
                    </p>
                    <p style={{ marginTop: '10px', fontSize: '12px', color: designTokens.colors.warning }}>
                      Recommended: Follow-up communication
                    </p>
                  </div>
                </Col>
              </Row>

              <div style={{ marginTop: '20px', padding: '15px', background: designTokens.colors.success.slice(0, 7) + '15', borderRadius: designTokens.borderRadius.md, borderLeft: `4px solid ${designTokens.colors.success}` }}>
                <p style={{ marginBottom: 0, color: designTokens.colors.text.primary }}>
                  <CheckCircleOutlined style={{ marginRight: '8px', color: designTokens.colors.success }} />
                  <strong>Low Risk:</strong> {metrics.churnRisk.lowRiskChurn} customers are healthy
                </p>
              </div>
            </ChartContainer>

            {/* Upsell Opportunities */}
            <ChartContainer title="Growth Opportunities">
              <Row gutter={[16, 16]}>
                <Col xs={24} md={8}>
                  <Card
                    style={{
                      borderRadius: designTokens.borderRadius.lg,
                      border: `2px solid ${designTokens.colors.secondary.lighter}`,
                      textAlign: 'center',
                    }}
                  >
                    <h4 style={{ color: designTokens.colors.secondary.main }}>Upsell Opportunities</h4>
                    <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.secondary.main }}>
                      {metrics.upsellOpportunities}
                    </p>
                    <p style={{ color: designTokens.colors.text.secondary }}>
                      Customers ready for upsell
                    </p>
                  </Card>
                </Col>
                <Col xs={24} md={8}>
                  <Card
                    style={{
                      borderRadius: designTokens.borderRadius.lg,
                      border: `2px solid ${designTokens.colors.primary.lighter}`,
                      textAlign: 'center',
                    }}
                  >
                    <h4 style={{ color: designTokens.colors.primary.main }}>Active Opportunities</h4>
                    <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.primary.main }}>
                      {metrics.growthMetrics.totalOpportunities}
                    </p>
                    <p style={{ color: designTokens.colors.text.secondary }}>
                      in sales pipeline
                    </p>
                  </Card>
                </Col>
                <Col xs={24} md={8}>
                  <Card
                    style={{
                      borderRadius: designTokens.borderRadius.lg,
                      border: `2px solid ${designTokens.colors.tertiary.lighter}`,
                      textAlign: 'center',
                    }}
                  >
                    <h4 style={{ color: designTokens.colors.tertiary.main }}>Won Deals Value</h4>
                    <p style={{ fontSize: '28px', fontWeight: 'bold', color: designTokens.colors.tertiary.main }}>
                      ${metrics.growthMetrics.winningOpportunitiesValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </p>
                    <p style={{ color: designTokens.colors.text.secondary }}>
                      in closed deals
                    </p>
                  </Card>
                </Col>
              </Row>
            </ChartContainer>

            {/* Recommendations */}
            <ChartContainer title="AI-Powered Recommendations">
              <div style={{ padding: '20px' }}>
                <h4 style={{ color: designTokens.colors.primary.main, marginBottom: '15px' }}>
                  Recommended Actions for Next 30 Days
                </h4>

                <div style={{ marginBottom: '20px', padding: '15px', background: designTokens.colors.primary.lighter, borderRadius: designTokens.borderRadius.lg }}>
                  <p style={{ marginBottom: '5px', fontWeight: 'bold', color: designTokens.colors.primary.dark }}>
                    1. Engage {metrics.churnRisk.highRiskChurn} high-risk customers
                  </p>
                  <p style={{ marginBottom: 0, color: designTokens.colors.primary.dark, fontSize: '12px' }}>
                    Create personalized retention campaigns for inactive customers
                  </p>
                </div>

                <div style={{ marginBottom: '20px', padding: '15px', background: designTokens.colors.secondary.lighter, borderRadius: designTokens.borderRadius.lg }}>
                  <p style={{ marginBottom: '5px', fontWeight: 'bold', color: designTokens.colors.secondary.dark }}>
                    2. Target {metrics.upsellOpportunities} upsell opportunities
                  </p>
                  <p style={{ marginBottom: 0, color: designTokens.colors.secondary.dark, fontSize: '12px' }}>
                    Focus sales efforts on customers with highest upsell potential
                  </p>
                </div>

                <div style={{ padding: '15px', background: designTokens.colors.tertiary.lighter, borderRadius: designTokens.borderRadius.lg }}>
                  <p style={{ marginBottom: '5px', fontWeight: 'bold', color: designTokens.colors.tertiary.dark }}>
                    3. Close {metrics.growthMetrics.totalOpportunities} active opportunities
                  </p>
                  <p style={{ marginBottom: 0, color: designTokens.colors.tertiary.dark, fontSize: '12px' }}>
                    Projected to add ${metrics.projectedRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })} in revenue
                  </p>
                </div>
              </div>
            </ChartContainer>
          </>
        )}
      </AnalyticsDashboard>
    </Spin>
  );
};

export default PredictiveInsightsDashboard;
