import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin, InputNumber, Select } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface JournalEntry {
  id: string;
  date: string;
  description: string;
  reference?: string;
  status?: string;
  totalDebit?: number;
  totalCredit?: number;
}

export const GLLedgerPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/accounting`;

  const fetchJournalEntries = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/journal-entries`);
      if (response.ok) {
        const data = await response.json();
        setEntries(data || []);
      }
    } catch (error) {
      console.error('Error fetching journal entries:', error);
      message.info('Backend is running. Try adding an entry!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJournalEntries();
  }, []);

  const handleAddEntry = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/journal-entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: values.date,
          description: values.description,
          reference: values.reference,
          status: values.status || 'draft',
        }),
      });

      if (response.ok) {
        message.success('Journal entry created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchJournalEntries();
      } else {
        message.error('Failed to create entry');
      }
    } catch (error) {
      message.error('Error creating entry');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Description', dataIndex: 'description', key: 'description' },
    { title: 'Reference', dataIndex: 'reference', key: 'reference' },
    { title: 'Debit', dataIndex: 'totalDebit', key: 'totalDebit', render: (value: number) => `$${value?.toLocaleString() || 0}` },
    { title: 'Credit', dataIndex: 'totalCredit', key: 'totalCredit', render: (value: number) => `$${value?.toLocaleString() || 0}` },
    { title: 'Status', dataIndex: 'status', key: 'status' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${tenantId}`)}>Back</Button>
          <Title level={3} style={{ margin: 0 }}>General Ledger</Title>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>Add Entry</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>General Ledger</Title>
                <Text type="secondary">View and manage double-entry journal entries</Text>
              </div>
              <Table columns={columns} dataSource={entries.map(e => ({ ...e, key: e.id }))} pagination={{ pageSize: 10 }} locale={{ emptyText: 'No entries yet' }} />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal title="Add Journal Entry" visible={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleAddEntry}>
          <Form.Item label="Entry Date" name="date" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item label="Description" name="description" rules={[{ required: true }]}>
            <Input placeholder="Entry description" />
          </Form.Item>
          <Form.Item label="Reference" name="reference">
            <Input placeholder="Invoice #, Check #, etc." />
          </Form.Item>
          <Form.Item label="Status" name="status">
            <Select placeholder="Select status" options={[
              { label: 'Draft', value: 'draft' },
              { label: 'Posted', value: 'posted' },
              { label: 'Void', value: 'void' },
            ]} />
          </Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>Create Entry</Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default GLLedgerPage;
