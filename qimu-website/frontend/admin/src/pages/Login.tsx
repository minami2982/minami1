/**
 * 后台登录页（UIUX §5.1）：深色渐变 + 白卡 + 演示账号提示
 */
import { useState } from 'react';
import { Button, Form, Input, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('登录成功');
      navigate('/admin', { replace: true });
    } catch (e) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const msg = (e as any)?.response?.data?.message || '登录失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg,#001529,#002140)' }}
    >
      <div className="w-[380px] max-w-full bg-white rounded-xl p-8 shadow-lg">
        <div className="flex flex-col items-center mb-6">
          <span className="w-12 h-12 rounded-lg bg-primary text-white flex items-center justify-center font-serif text-2xl">
            栖
          </span>
          <h1 className="mt-3 text-lg font-medium text-ink">栖木家居 · 后台管理</h1>
          <p className="mt-1 text-xs text-muted">企业官网内容管理系统</p>
        </div>

        <Form onFinish={onFinish} size="large">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" autoComplete="username" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" autoComplete="current-password" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading} style={{ height: 40 }}>
              登 录
            </Button>
          </Form.Item>
        </Form>

        <div className="mt-4 rounded bg-probg p-3 text-xs text-muted leading-relaxed">
          演示账号（连续失败 5 次锁定 15 分钟）：
          <br />· 超级管理员：admin / admin123
          <br />· 内容运营：editor / editor123
          <br />· HR 运营：hr / hr123
        </div>
      </div>
    </div>
  );
}
