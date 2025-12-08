import React from 'react';
import { Layout, Button, Space, Typography, Card, Row, Col, Statistic, Menu } from 'antd';
import { LogoutOutlined, UserOutlined, DashboardOutlined, ShoppingOutlined, FileTextOutlined, TeamOutlined, CreditCardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { designTokens } from '@/styles/design-tokens';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = React.useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login/demo-company');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleMenuClick = (path: string) => {
    navigate(path);
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{
          background: `linear-gradient(180deg, ${designTokens.colors.primary.main} 0%, ${designTokens.colors.primary.dark} 100%)`,
        }}
      >
        <div
          style={{
            height: 64,
            background: 'rgba(255, 255, 255, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontSize: 20,
            fontWeight: 'bold',
            backdropFilter: 'blur(8px)',
            transition: 'all 0.25s ease-in-out',
          }}
        >
          {!collapsed && 'Logicus'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          defaultSelectedKeys={['1']}
          style={{ borderRight: 0, marginTop: '16px' }}
          items={[
            {
              key: '1',
              icon: <DashboardOutlined />,
              label: 'Dashboard',
              onClick: () => handleMenuClick('/dashboard/demo-company'),
            },
            {
              key: 'crm',
              icon: <TeamOutlined />,
              label: 'CRM',
              children: [
                {
                  key: 'crm-accounts',
                  label: 'Accounts',
                  onClick: () => handleMenuClick('/crm/accounts'),
                },
                {
                  key: 'crm-leads',
                  label: 'Leads',
                  onClick: () => handleMenuClick('/crm/leads'),
                },
                {
                  key: 'crm-contacts',
                  label: 'Contacts',
                  onClick: () => handleMenuClick('/crm/contacts'),
                },
                {
                  key: 'crm-opportunities',
                  label: 'Opportunities',
                  onClick: () => handleMenuClick('/crm/opportunities'),
                },
                {
                  key: 'crm-activities',
                  label: 'Activities',
                  onClick: () => handleMenuClick('/crm/activities'),
                },
              ],
            },
            {
              key: 'accounting',
              icon: <CreditCardOutlined />,
              label: 'Accounting',
              children: [
                {
                  key: 'acc-invoices',
                  label: 'Invoices',
                  onClick: () => handleMenuClick('/accounting/invoices'),
                },
                {
                  key: 'acc-reports',
                  label: 'Financial Reports',
                  onClick: () => handleMenuClick('/accounting/reports'),
                },
                {
                  key: 'acc-accounts',
                  label: 'Chart of Accounts',
                  onClick: () => handleMenuClick('/accounting/accounts'),
                },
                {
                  key: 'acc-ledger',
                  label: 'GL Ledger',
                  onClick: () => handleMenuClick('/accounting/ledger'),
                },
              ],
            },
          ]}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            padding: '0 24px',
            background: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.1)',
            borderBottom: `2px solid ${designTokens.colors.primary.lighter}`,
          }}
        >
          <Space>
            <DashboardOutlined style={{ fontSize: '20px' }} />
            <Title level={3} style={{ margin: 0 }}>
              Dashboard
            </Title>
          </Space>

          <Space>
            <Space>
              <UserOutlined />
              <Text>{user?.email}</Text>
            </Space>
            <Button
              type="primary"
              danger
              icon={<LogoutOutlined />}
              onClick={handleLogout}
            >
              Logout
            </Button>
          </Space>
        </Header>

        <Content style={{ padding: '24px', background: designTokens.colors.background.secondary }}>
          <Card
            style={{
              borderRadius: '12px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Welcome, {user?.firstName}!</Title>
                <Text type="secondary">
                  This is your Logicus Core ERP Dashboard. Feature modules are coming soon.
                </Text>
              </div>

              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Total Invoices"
                      value={0}
                      prefix="$"
                      precision={2}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Pending Orders"
                      value={0}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Active Customers"
                      value={0}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Inventory Items"
                      value={0}
                    />
                  </Card>
                </Col>
              </Row>

              <Card>
                <Title level={4}>User Information</Title>
                <Space direction="vertical">
                  <div>
                    <Text strong>Email:</Text> {user?.email}
                  </div>
                  <div>
                    <Text strong>Name:</Text> {user?.firstName} {user?.lastName}
                  </div>
                  <div>
                    <Text strong>Roles:</Text> {user?.roles?.join(', ') || 'None'}
                  </div>
                </Space>
              </Card>
            </Space>
          </Card>
        </Content>
      </Layout>
    </Layout>
  );
};

export default Dashboard;
