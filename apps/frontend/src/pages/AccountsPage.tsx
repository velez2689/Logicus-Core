import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Account {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  industry?: string;
  employeeCount?: number;
  annualRevenue?: number;
}

export const AccountsPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/crm`;

  // Fetch accounts from backend
  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/accounts`);
      if (response.ok) {
        const data = await response.json();
        setAccounts(data || []);
      } else {
        message.info('Backend is running but no accounts yet');
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
      message.info('Backend is running. Try adding an account!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleAddAccount = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          website: values.website,
          industry: values.industry,
          employeeCount: values.employeeCount ? parseInt(values.employeeCount) : undefined,
          annualRevenue: values.annualRevenue ? parseFloat(values.annualRevenue) : undefined,
        }),
      });

      if (response.ok) {
        message.success('Account created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchAccounts();
      } else {
        const errorData = await response.json();
        message.error(`Error: ${errorData.message || 'Failed to create account'}`);
      }
    } catch (error) {
      console.error('Error creating account:', error);
      message.error('Failed to create account. Make sure backend is running on port 3000');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: 'Website',
      dataIndex: 'website',
      key: 'website',
    },
    {
      title: 'Industry',
      dataIndex: 'industry',
      key: 'industry',
    },
  ];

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
            Accounts
          </Title>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsModalVisible(true)}
        >
          Add Account
        </Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Accounts</Title>
                <Text type="secondary">
                  Manage your customer accounts and client information.
                </Text>
              </div>

              <Table
                columns={columns}
                dataSource={accounts.map((account) => ({
                  ...account,
                  key: account.id,
                }))}
                pagination={{ pageSize: 10 }}
                locale={{ emptyText: 'No accounts yet. Click "Add Account" to create one!' }}
              />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal
        title="Add New Account"
        visible={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAddAccount}
        >
          <Form.Item
            label="Account Name"
            name="name"
            rules={[{ required: true, message: 'Please enter account name' }]}
          >
            <Input placeholder="e.g., Acme Corp" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ type: 'email', message: 'Invalid email' }]}
          >
            <Input placeholder="contact@example.com" />
          </Form.Item>

          <Form.Item
            label="Phone"
            name="phone"
          >
            <Input placeholder="+1 (555) 000-0000" />
          </Form.Item>

          <Form.Item
            label="Website"
            name="website"
          >
            <Input placeholder="https://example.com" />
          </Form.Item>

          <Form.Item
            label="Industry"
            name="industry"
          >
            <Input placeholder="e.g., Technology" />
          </Form.Item>

          <Form.Item
            label="Employee Count"
            name="employeeCount"
          >
            <Input type="number" placeholder="e.g., 100" />
          </Form.Item>

          <Form.Item
            label="Annual Revenue"
            name="annualRevenue"
          >
            <Input type="number" placeholder="e.g., 1000000" />
          </Form.Item>

          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              Create Account
            </Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default AccountsPage;
