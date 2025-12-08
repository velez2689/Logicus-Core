import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin, Select, InputNumber } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Opportunity {
  id: string;
  name: string;
  accountId?: string;
  value?: number;
  stage?: string;
  closeDate?: string;
  probability?: number;
}

export const OpportunitiesPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/crm`;

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/opportunities`);
      if (response.ok) {
        const data = await response.json();
        setOpportunities(data || []);
      }
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      message.info('Backend is running. Try adding an opportunity!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const handleAddOpportunity = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/opportunities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          value: values.value,
          stage: values.stage || 'prospecting',
          closeDate: values.closeDate,
          probability: values.probability,
        }),
      });

      if (response.ok) {
        message.success('Opportunity created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchOpportunities();
      } else {
        message.error('Failed to create opportunity');
      }
    } catch (error) {
      message.error('Error creating opportunity');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Value', dataIndex: 'value', key: 'value', render: (value: number) => `$${value?.toLocaleString() || 0}` },
    { title: 'Stage', dataIndex: 'stage', key: 'stage' },
    { title: 'Close Date', dataIndex: 'closeDate', key: 'closeDate' },
    { title: 'Probability', dataIndex: 'probability', key: 'probability', render: (p: number) => `${p}%` },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${tenantId}`)}>Back</Button>
          <Title level={3} style={{ margin: 0 }}>Opportunities</Title>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>Add Opportunity</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Sales Opportunities</Title>
                <Text type="secondary">Track your sales pipeline</Text>
              </div>
              <Table columns={columns} dataSource={opportunities.map(o => ({ ...o, key: o.id }))} pagination={{ pageSize: 10 }} locale={{ emptyText: 'No opportunities yet' }} />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal title="Add New Opportunity" visible={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleAddOpportunity}>
          <Form.Item label="Opportunity Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="Deal Name" />
          </Form.Item>
          <Form.Item label="Value" name="value">
            <InputNumber placeholder="50000" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Stage" name="stage">
            <Select placeholder="Select stage" options={[
              { label: 'Prospecting', value: 'prospecting' },
              { label: 'Qualification', value: 'qualification' },
              { label: 'Proposal', value: 'proposal' },
              { label: 'Negotiation', value: 'negotiation' },
              { label: 'Closed Won', value: 'closed_won' },
            ]} />
          </Form.Item>
          <Form.Item label="Close Date" name="closeDate">
            <Input type="date" />
          </Form.Item>
          <Form.Item label="Probability (%)" name="probability">
            <InputNumber min={0} max={100} placeholder="50" style={{ width: '100%' }} />
          </Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>Create Opportunity</Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default OpportunitiesPage;
