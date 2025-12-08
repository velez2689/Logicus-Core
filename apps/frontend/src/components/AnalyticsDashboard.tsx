import React from 'react';
import { Card, Row, Col, Statistic, Tabs, Empty, Spin, Button, Space } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined, DownloadOutlined } from '@ant-design/icons';
import { designTokens } from '@/styles/design-tokens';

interface StatBoxProps {
  title: string;
  value: number | string;
  suffix?: string;
  trend?: 'up' | 'down';
  trendPercent?: number;
  icon?: React.ReactNode;
}

export const StatBox: React.FC<StatBoxProps> = ({
  title,
  value,
  suffix,
  trend,
  trendPercent,
  icon,
}) => {
  return (
    <Card
      style={{
        borderRadius: designTokens.borderRadius.lg,
        overflow: 'hidden',
        border: `1px solid ${designTokens.colors.border.light}`,
      }}
      hoverable
    >
      <Row justify="space-between" align="middle">
        <Col>
          <Statistic
            title={title}
            value={value}
            suffix={suffix}
            valueStyle={{
              color: designTokens.colors.primary.main,
              fontWeight: 'bold',
            }}
          />
          {trend && trendPercent && (
            <Space size="small" style={{ marginTop: '8px' }}>
              {trend === 'up' ? (
                <ArrowUpOutlined style={{ color: designTokens.colors.success }} />
              ) : (
                <ArrowDownOutlined style={{ color: designTokens.colors.error }} />
              )}
              <span style={{ fontSize: '12px', color: designTokens.colors.text.secondary }}>
                {trendPercent}% vs last period
              </span>
            </Space>
          )}
        </Col>
        {icon && (
          <Col style={{ fontSize: '24px', color: designTokens.colors.secondary.main }}>
            {icon}
          </Col>
        )}
      </Row>
    </Card>
  );
};

interface ChartContainerProps {
  title: string;
  children: React.ReactNode;
  loading?: boolean;
  empty?: boolean;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  children,
  loading = false,
  empty = false,
}) => {
  return (
    <Card
      title={title}
      style={{
        borderRadius: designTokens.borderRadius.lg,
        border: `1px solid ${designTokens.colors.border.light}`,
        marginBottom: designTokens.spacing[5],
      }}
      extra={
        <Button
          type="default"
          size="small"
          icon={<DownloadOutlined />}
          style={{
            borderRadius: designTokens.borderRadius.md,
          }}
        >
          Export
        </Button>
      }
    >
      <Spin spinning={loading}>
        {empty ? (
          <Empty description="No data available" style={{ padding: '20px 0' }} />
        ) : (
          children
        )}
      </Spin>
    </Card>
  );
};

interface AnalyticsDashboardProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  tabs?: Array<{
    key: string;
    label: string;
    children: React.ReactNode;
  }>;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  title,
  description,
  children,
  tabs,
}) => {
  return (
    <div style={{ padding: designTokens.spacing[5], background: designTokens.colors.background.secondary }}>
      {/* Header */}
      <Card
        style={{
          borderRadius: designTokens.borderRadius.lg,
          marginBottom: designTokens.spacing[5],
          background: `linear-gradient(135deg, ${designTokens.colors.primary.lighter} 0%, ${designTokens.colors.secondary.lighter} 100%)`,
          border: 'none',
        }}
      >
        <h1
          style={{
            margin: 0,
            color: designTokens.colors.primary.main,
            fontFamily: designTokens.typography.fontFamily.primary,
            fontWeight: 'bold',
            fontSize: '28px',
          }}
        >
          {title}
        </h1>
        {description && (
          <p
            style={{
              margin: '8px 0 0 0',
              color: designTokens.colors.text.secondary,
            }}
          >
            {description}
          </p>
        )}
      </Card>

      {/* Content with Tabs or Direct Children */}
      {tabs ? (
        <Tabs
          items={tabs}
          tabBarStyle={{
            borderBottomColor: designTokens.colors.border.light,
          }}
        />
      ) : (
        children
      )}
    </div>
  );
};
