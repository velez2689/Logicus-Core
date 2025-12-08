import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Form, Input, Button, Card, Space, Typography, Alert, Divider, Checkbox } from 'antd';
import { MailOutlined, LockOutlined, LoadingOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/auth.store';
import '../styles/auth.css';

const { Title, Text, Link } = Typography;

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams<{ tenantId: string }>();
  const [form] = Form.useForm();

  const { login, isLoading, error, clearError } = useAuthStore();
  const [rememberMe, setRememberMe] = useState(false);
  const [displayError, setDisplayError] = useState<string | null>(null);

  useEffect(() => {
    if (error) {
      setDisplayError(error);
    }
  }, [error]);

  const handleSubmit = async (values: { email: string; password: string }) => {
    if (!tenantId) {
      setDisplayError('Tenant ID is required');
      return;
    }

    try {
      setDisplayError(null);
      await login(tenantId, values.email, values.password);

      if (rememberMe) {
        localStorage.setItem('rememberEmail', values.email);
      } else {
        localStorage.removeItem('rememberEmail');
      }

      navigate(`/dashboard/${tenantId}`);
    } catch (err) {
      // Error is already set by the store
    }
  };

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberEmail');
    if (savedEmail) {
      form.setFieldValue('email', savedEmail);
      setRememberMe(true);
    }
  }, [form]);

  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        <Card className="auth-card" bordered={false}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            {/* Header */}
            <Space direction="vertical" size="small" style={{ width: '100%', textAlign: 'center' }}>
              <Title level={2} style={{ margin: 0 }}>
                Logicus Core ERP
              </Title>
              <Text type="secondary">Sign in to your account</Text>
            </Space>

            <Divider style={{ margin: '16px 0' }} />

            {/* Error Alert */}
            {displayError && (
              <Alert
                message={displayError}
                type="error"
                closable
                onClose={() => {
                  setDisplayError(null);
                  clearError();
                }}
              />
            )}

            {/* Login Form */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              autoComplete="off"
            >
              <Form.Item
                name="email"
                label="Email Address"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  { type: 'email', message: 'Please enter a valid email' },
                ]}
              >
                <Input
                  prefix={<MailOutlined />}
                  placeholder="your@email.com"
                  size="large"
                  disabled={isLoading}
                  autoComplete="email"
                />
              </Form.Item>

              <Form.Item
                name="password"
                label="Password"
                rules={[{ required: true, message: 'Please enter your password' }]}
              >
                <Input.Password
                  prefix={<LockOutlined />}
                  placeholder="Enter your password"
                  size="large"
                  disabled={isLoading}
                  autoComplete="current-password"
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: '16px' }}>
                <Checkbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={isLoading}
                >
                  Remember me
                </Checkbox>
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={isLoading}
                icon={isLoading ? <LoadingOutlined /> : undefined}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Form>

            <Divider style={{ margin: '16px 0' }} />

            {/* Footer Links */}
            <Space direction="vertical" size="small" style={{ width: '100%', textAlign: 'center' }}>
              <Text>
                Don't have an account?{' '}
                <Link onClick={() => navigate(`/signup/${tenantId}`)}>
                  Sign up here
                </Link>
              </Text>
              <Text>
                <Link onClick={() => navigate(`/reset-password/${tenantId}`)}>
                  Forgot your password?
                </Link>
              </Text>
            </Space>
          </Space>
        </Card>

        {/* Branding */}
        <div style={{ marginTop: '32px', textAlign: 'center' }}>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            © 2024 Logicus. All rights reserved.
          </Text>
        </div>
      </div>
    </div>
  );
};

export default Login;
