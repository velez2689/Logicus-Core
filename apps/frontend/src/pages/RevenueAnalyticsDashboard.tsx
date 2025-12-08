import React, { useEffect, useState } from 'react';
import { Row, Col, Table, Spin, message } from 'antd';
import { DollarOutlined, LineChartOutlined, ShoppingOutlined } from '@ant-design/icons';
import { AnalyticsDashboard, StatBox, ChartContainer } from '@/components/AnalyticsDashboard';
import { designTokens } from '@/styles/design-tokens';

interface RevenueMetrics {
  totalRevenue: number;
  paidRevenue: number;
  pendingRevenue: number;
  invoiceCount: number;
  averageInvoiceValue: number;
}

interface MonthlyTrend {
  month: string;
  revenue: number;
  invoices: number;
}

interface TopCustomer {
  customerId: string;
  customerName: string;
  totalRevenue: number;
  invoiceCount: number;
}

const RevenueAnalyticsDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<RevenueMetrics | null>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrend[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRevenueData();
  }, []);

  const loadRevenueData = async () => {
    try {
      setLoading(true);
      const tenantId = 'demo-company'; // In real app, get from auth context

      const [metricsRes, trendRes, customersRes] = await Promise.all([
        fetch(`http://localhost:3000/api/analytics/${tenantId}/revenue/overview`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/revenue/monthly-trend`),
        fetch(`http://localhost:3000/api/analytics/${tenantId}/revenue/top-customers`),
      ]);

      if (metricsRes.ok) {
        const data = await metricsRes.json();
        setMetrics(data);
      }

      if (trendRes.ok) {
        const data = await trendRes.json();
        setMonthlyTrend(data);
      }

      if (customersRes.ok) {
        const data = await customersRes.json();
        setTopCustomers(data);
      }
    } catch (error) {
      message.error('Failed to load revenue analytics');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Customer',
      dataIndex: 'customerName',
      key: 'customerName',
      render: (text: string) => (
        <span style={{ fontWeight: 500, color: designTokens.colors.text.primary }}>
          {text}
        </span>
      ),
    },
    {
      title: 'Total Revenue',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.success, fontWeight: 600 }}>
          ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      ),
      sorter: (a: TopCustomer, b: TopCustomer) => a.totalRevenue - b.totalRevenue,
    },
    {
      title: 'Invoices',
      dataIndex: 'invoiceCount',
      key: 'invoiceCount',
      render: (value: number) => (
        <span style={{ color: designTokens.colors.primary.main }}>
          {value}
        </span>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <AnalyticsDashboard
        title="Revenue Analytics"
        description="Monitor your revenue performance, trends, and top customers"
      >
        {/* Key Metrics */}
        <Row gutter={[16, 16]} style={{ marginBottom: designTokens.spacing[5] }}>
          {metrics && (
            <>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Total Revenue"
                  value={metrics.totalRevenue}
                  suffix="$"
                  icon={<DollarOutlined />}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Paid Revenue"
                  value={metrics.paidRevenue}
                  suffix="$"
                  trend="up"
                  trendPercent={15}
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Pending Revenue"
                  value={metrics.pendingRevenue}
                  suffix="$"
                />
              </Col>
              <Col xs={24} sm={12} md={6}>
                <StatBox
                  title="Avg Invoice Value"
                  value={metrics.averageInvoiceValue}
                  suffix="$"
                  icon={<ShoppingOutlined />}
                />
              </Col>
            </>
          )}
        </Row>

        {/* Monthly Trend */}
        <ChartContainer
          title="Monthly Revenue Trend"
          icon={<LineChartOutlined />}
        >
          <Table
            dataSource={monthlyTrend}
            columns={[
              {
                title: 'Month',
                dataIndex: 'month',
                key: 'month',
                render: (text: string) => (
                  <span style={{ fontWeight: 500 }}>
                    {new Date(text + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                ),
              },
              {
                title: 'Revenue',
                dataIndex: 'revenue',
                key: 'revenue',
                render: (value: number) => (
                  <span style={{ color: designTokens.colors.success, fontWeight: 600 }}>
                    ${value.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </span>
                ),
                sorter: (a: MonthlyTrend, b: MonthlyTrend) => a.revenue - b.revenue,
              },
              {
                title: 'Invoices',
                dataIndex: 'invoices',
                key: 'invoices',
                render: (value: number) => (
                  <span style={{ color: designTokens.colors.info }}>
                    {value}
                  </span>
                ),
              },
            ]}
            pagination={false}
            rowKey="month"
          />
        </ChartContainer>

        {/* Top Customers */}
        <ChartContainer
          title="Top Customers by Revenue"
          icon={<ShoppingOutlined />}
        >
          <Table
            dataSource={topCustomers}
            columns={columns}
            pagination={{ pageSize: 10 }}
            rowKey="customerId"
          />
        </ChartContainer>
      </AnalyticsDashboard>
    </Spin>
  );
};

export default RevenueAnalyticsDashboard;
