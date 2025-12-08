import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin, Select } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  source?: string;
  status?: string;
  score?: number;
}

export const LeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/crm`;

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/leads`);
      if (response.ok) {
        const data = await response.json();
        setLeads(data || []);
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
      message.info('Backend is running. Try adding a lead!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleAddLead = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          phone: values.phone,
          company: values.company,
          source: values.source,
          status: values.status || 'new',
        }),
      });

      if (response.ok) {
        message.success('Lead created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchLeads();
      } else {
        message.error('Failed to create lead');
      }
    } catch (error) {
      message.error('Error creating lead');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Name', dataIndex: 'firstName', key: 'firstName', render: (text: string, record: Lead) => `${record.firstName} ${record.lastName}` },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Company', dataIndex: 'company', key: 'company' },
    { title: 'Source', dataIndex: 'source', key: 'source' },
    { title: 'Status', dataIndex: 'status', key: 'status' },
    { title: 'Score', dataIndex: 'score', key: 'score' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${tenantId}`)}>Back</Button>
          <Title level={3} style={{ margin: 0 }}>Leads</Title>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>Add Lead</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Sales Leads</Title>
                <Text type="secondary">Track and manage your sales leads</Text>
              </div>
              <Table columns={columns} dataSource={leads.map(l => ({ ...l, key: l.id }))} pagination={{ pageSize: 10 }} locale={{ emptyText: 'No leads yet' }} />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal title="Add New Lead" visible={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleAddLead}>
          <Form.Item label="First Name" name="firstName" rules={[{ required: true }]}>
            <Input placeholder="John" />
          </Form.Item>
          <Form.Item label="Last Name" name="lastName" rules={[{ required: true }]}>
            <Input placeholder="Doe" />
          </Form.Item>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}>
            <Input placeholder="john@example.com" />
          </Form.Item>
          <Form.Item label="Phone" name="phone">
            <Input placeholder="+1 (555) 000-0000" />
          </Form.Item>
          <Form.Item label="Company" name="company">
            <Input placeholder="Company Name" />
          </Form.Item>
          <Form.Item label="Source" name="source">
            <Select placeholder="Select source" options={[{ label: 'Website', value: 'website' }, { label: 'Referral', value: 'referral' }, { label: 'Cold Call', value: 'cold_call' }]} />
          </Form.Item>
          <Form.Item label="Status" name="status">
            <Select placeholder="Select status" options={[{ label: 'New', value: 'new' }, { label: 'Qualified', value: 'qualified' }, { label: 'Disqualified', value: 'disqualified' }]} />
          </Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>Create Lead</Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default LeadsPage;
