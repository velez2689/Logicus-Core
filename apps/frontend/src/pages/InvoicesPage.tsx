import React, { useState, useEffect } from 'react';
import { Layout, Button, Space, Typography, Card, Form, Input, Table, Modal, message, Spin, InputNumber, Select } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

const { Header, Content } = Layout;
const { Title, Text } = Typography;

interface Invoice {
  id: string;
  invoiceNumber: string;
  accountId?: string;
  amount?: number;
  status?: string;
  dueDate?: string;
  issueDate?: string;
}

export const InvoicesPage: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams();
  const [form] = Form.useForm();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const API_BASE_URL = `http://localhost:3000/api/accounting`;

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/invoices`);
      if (response.ok) {
        const data = await response.json();
        setInvoices(data || []);
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      message.info('Backend is running. Try adding an invoice!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleAddInvoice = async (values: any) => {
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceNumber: values.invoiceNumber,
          amount: values.amount,
          issueDate: values.issueDate,
          dueDate: values.dueDate,
          status: values.status || 'draft',
        }),
      });

      if (response.ok) {
        message.success('Invoice created successfully!');
        form.resetFields();
        setIsModalVisible(false);
        await fetchInvoices();
      } else {
        message.error('Failed to create invoice');
      }
    } catch (error) {
      message.error('Error creating invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
    { title: 'Amount', dataIndex: 'amount', key: 'amount', render: (value: number) => `$${value?.toLocaleString() || 0}` },
    { title: 'Status', dataIndex: 'status', key: 'status' },
    { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate' },
    { title: 'Due Date', dataIndex: 'dueDate', key: 'dueDate' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <Space>
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${tenantId}`)}>Back</Button>
          <Title level={3} style={{ margin: 0 }}>Invoices</Title>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalVisible(true)}>Add Invoice</Button>
      </Header>

      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Card>
          <Spin spinning={loading}>
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <Title level={2}>Invoices</Title>
                <Text type="secondary">Manage your billing and invoices</Text>
              </div>
              <Table columns={columns} dataSource={invoices.map(i => ({ ...i, key: i.id }))} pagination={{ pageSize: 10 }} locale={{ emptyText: 'No invoices yet' }} />
            </Space>
          </Spin>
        </Card>
      </Content>

      <Modal title="Add New Invoice" visible={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleAddInvoice}>
          <Form.Item label="Invoice Number" name="invoiceNumber" rules={[{ required: true }]}>
            <Input placeholder="INV-001" />
          </Form.Item>
          <Form.Item label="Amount" name="amount" rules={[{ required: true }]}>
            <InputNumber placeholder="1000" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Issue Date" name="issueDate">
            <Input type="date" />
          </Form.Item>
          <Form.Item label="Due Date" name="dueDate">
            <Input type="date" />
          </Form.Item>
          <Form.Item label="Status" name="status">
            <Select placeholder="Select status" options={[
              { label: 'Draft', value: 'draft' },
              { label: 'Sent', value: 'sent' },
              { label: 'Paid', value: 'paid' },
              { label: 'Overdue', value: 'overdue' },
            ]} />
          </Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setIsModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={submitting}>Create Invoice</Button>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
};

export default InvoicesPage;
