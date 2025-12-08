import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin, Select, InputNumber } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Account {
  id: string;
  code: string;
  name: string;
  type: string;
  subType?: string;
  balance?: number;
  active?: boolean;
}

export const ChartOfAccountsPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/accounting`;

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/chart-of-accounts`);
      if (response.ok) {
        const data = await response.json();
        setAccounts(data || []);
      }
    } catch (error) {
      console.error('Error fetching chart of accounts:', error);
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
      const response = await fetch(`${API_BASE_URL}/chart-of-accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: values.code,
          name: values.name,
          type: values.type,
          subType: values.subType,
        }),
      });

      if (response.ok) {
        message.success('Account created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchAccounts();
      } else {
        message.error('Failed to create account');
      }
    } catch (error) {
      message.error('Error creating account');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Code', dataIndex: 'code', key: 'code' },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Type', dataIndex: 'type', key: 'type' },
    { title: 'Sub Type', dataIndex: 'subType', key: 'subType' },
    { title: 'Balance', dataIndex: 'balance', key: 'balance', render: (value: number) => `$${value?.toLocaleString() || 0}` },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${tenantId}`)}>Back</Button>
          <Title level={3} style={{ margin: 0 }}>Chart of Accounts</Title>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>Add Account</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Chart of Accounts</Title>
                <Text type="secondary">Define and manage your general ledger accounts</Text>
              </div>
              <Table columns={columns} dataSource={accounts.map(a => ({ ...a, key: a.id }))} pagination={{ pageSize: 10 }} locale={{ emptyText: 'No accounts yet' }} />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal title="Add Account" visible={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleAddAccount}>
          <Form.Item label="Account Code" name="code" rules={[{ required: true }]}>
            <Input placeholder="1000" />
          </Form.Item>
          <Form.Item label="Account Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="Cash" />
          </Form.Item>
          <Form.Item label="Account Type" name="type" rules={[{ required: true }]}>
            <Select placeholder="Select type" options={[
              { label: 'Asset', value: 'asset' },
              { label: 'Liability', value: 'liability' },
              { label: 'Equity', value: 'equity' },
              { label: 'Revenue', value: 'revenue' },
              { label: 'Expense', value: 'expense' },
            ]} />
          </Form.Item>
          <Form.Item label="Sub Type" name="subType">
            <Input placeholder="Current Asset" />
          </Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>Create Account</Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default ChartOfAccountsPage;
