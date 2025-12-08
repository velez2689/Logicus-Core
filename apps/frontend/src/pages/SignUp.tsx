import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Form,
  Input,
  Button,
  Card,
  Space,
  Typography,
  Alert,
  Divider,
  Progress,
} from 'antd';
import { MailOutlined, LockOutlined, UserOutlined, LoadingOutlined } from '@ant-design/icons';
import { useAuthStore } from '@/store/auth.store';
import '../styles/auth.css';

const { Title, Text, Link } = Typography;

export const SignUp: React.FC = () => {
  const navigate = useNavigate();
  const { tenantId } = useParams<{ tenantId: string }>();
  const [form] = Form.useForm();

  const { signUp, isLoading, error, clearError } = useAuthStore();
  const [displayError, setDisplayError] = useState<string | null>(null);
  const [passwordStrength, setPasswordStrength] = useState(0);

  useEffect(() => {
    if (error) {
      setDisplayError(error);
    }
  }, [error]);

  const calculatePasswordStrength = (password: string): number => {
    if (!password) return 0;

    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (password.length >= 12) strength += 25;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength += 25;
    if (/\d/.test(password)) strength += 15;
    if (/[@$!%*?&]/.test(password)) strength += 10;

    return Math.min(strength, 100);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const strength = calculatePasswordStrength(e.target.value);
    setPasswordStrength(strength);
  };

  const handleSubmit = async (values: {
    email: string;
    password: string;
    confirmPassword: string;
    firstName: string;
    lastName: string;
  }) => {
    if (!tenantId) {
      setDisplayError('Tenant ID is required');
      return;
    }

    try {
      setDisplayError(null);
      await signUp(
        tenantId,
        values.email,
        values.password,
        values.firstName,
        values.lastName,
      );

      navigate(`/dashboard/${tenantId}`);
    } catch (err) {
      // Error is already set by the store
    }
  };

  const getPasswordStrengthColor = (strength: number): string => {
    if (strength < 30) return '#ff4d4f';
    if (strength < 60) return '#faad14';
    if (strength < 80) return '#52c41a';
    return '#1890ff';
  };

  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        <Card className="auth-card" bordered={false}>
          <Space direction="vertical" size="large" style={{ width: '100%' }}>
            {/* Header */}
            <Space direction="vertical" size="small" style={{ width: '100%', textAlign: 'center' }}>
              <Title level={2} style={{ margin: 0 }}>
                Create Account
              </Title>
              <Text type="secondary">Join Logicus Core ERP</Text>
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

            {/* Sign Up Form */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              autoComplete="off"
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Form.Item
                  name="firstName"
                  label="First Name"
                  rules={[{ required: true, message: 'Please enter your first name' }]}
                >
                  <Input
                    prefix={<UserOutlined />}
                    placeholder="John"
                    size="large"
                    disabled={isLoading}
                  />
                </Form.Item>

                <Form.Item
                  name="lastName"
                  label="Last Name"
                  rules={[{ required: true, message: 'Please enter your last name' }]}
                >
                  <Input
                    prefix={<UserOutlined />}
                    placeholder="Doe"
                    size="large"
                    disabled={isLoading}
                  />
                </Form.Item>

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
                  rules={[
                    { required: true, message: 'Please enter a password' },
                    {
                      min: 8,
                      message: 'Password must be at least 8 characters',
                    },
                    {
                      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                      message:
                        'Password must contain uppercase, lowercase, and numbers',
                    },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="Create a strong password"
                    size="large"
                    disabled={isLoading}
                    autoComplete="new-password"
                    onChange={handlePasswordChange}
                  />
                </Form.Item>

                {passwordStrength > 0 && (
                  <div>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      Password Strength
                    </Text>
                    <Progress
                      percent={passwordStrength}
                      strokeColor={getPasswordStrengthColor(passwordStrength)}
                      showInfo={false}
                      size="small"
                    />
                  </div>
                )}

                <Form.Item
                  name="confirmPassword"
                  label="Confirm Password"
                  rules={[
                    { required: true, message: 'Please confirm your password' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('password') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error('Passwords do not match'),
                        );
                      },
                    }),
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined />}
                    placeholder="Confirm your password"
                    size="large"
                    disabled={isLoading}
                    autoComplete="new-password"
                  />
                </Form.Item>
              </Space>

              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                style={{ marginTop: '24px' }}
                loading={isLoading}
                icon={isLoading ? <LoadingOutlined /> : undefined}
              >
                {isLoading ? 'Creating account...' : 'Create Account'}
              </Button>
            </Form>

            <Divider style={{ margin: '16px 0' }} />

            {/* Footer Link */}
            <Space direction="vertical" size="small" style={{ width: '100%', textAlign: 'center' }}>
              <Text>
                Already have an account?{' '}
                <Link onClick={() => navigate(`/login/${tenantId}`)}>
                  Sign in here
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

export default SignUp;
