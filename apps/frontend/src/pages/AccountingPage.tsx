import React from 'react';
import { Layout, Button, Space, Typography, Card } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface AccountingPageProps {
  moduleName: string;
}

export const AccountingPage: React.FC<AccountingPageProps> = ({ moduleName }) => {
  const navigate = useNavigate();
  const { tenantId } = useParams();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          padding: '0 24px',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        }}
      >
        <Space>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(`/dashboard/${tenantId}`)}
          >
            Back
          </Button>
          <Title level={3} style={{ margin: 0 }}>
            {moduleName}
          </Title>
        </Space>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <div>
              <Title level={2}>{moduleName}</Title>
              <Text type="secondary">
                This module is being developed. Backend APIs are available and ready to use.
              </Text>
            </div>

            <Card type="inner">
              <Title level={4}>Backend API Available</Title>
              <Text type="secondary" style={{ display: 'block', marginBottom: '8px' }}>
                The backend has full support for this module with multiple endpoints.
                The frontend UI is coming soon.
              </Text>
              <Text code>GET /api/accounting/* endpoints are ready</Text>
            </Card>
          </Space>
        </Card>
      </Content>
    </Layout>
  );
};

export default AccountingPage;
