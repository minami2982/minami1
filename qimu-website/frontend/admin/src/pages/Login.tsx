/**
 * 后台登录页（UIUX §5.1）：深色渐变 + 白卡 + 演示账号提示 + 忘记密码
 */
import { useState } from 'react';
import { Button, Form, Input, Modal, message } from 'antd';
import { LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { login, passwordApi } from '../api';
import { errMsg } from '../api/client';

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotForm] = Form.useForm();
  const [forgotLoading, setForgotLoading] = useState(false);

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    try {
      await login(values.username, values.password);
      message.success('登录成功');
      navigate('/', { replace: true });
    } catch (e) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const msg = (e as any)?.response?.data?.message || '登录失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // 忘记密码：提交账号+邮箱（邮件服务预留，当前返回统一提示防账号枚举）
  const onForgot = async (values: { username: string; email: string }) => {
    setForgotLoading(true);
    try {
      const r = await passwordApi.forgot(values.username, values.email);
      Modal.success({
        title: '已提交申请',
        content: r.message,
      });
      forgotForm.resetFields();
      setForgotOpen(false);
    } catch (e) {
      message.error(errMsg(e));
    } finally {
      setForgotLoading(false);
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

        <div className="flex justify-center mb-4">
          <a
            className="text-xs text-primary hover:underline"
            onClick={() => setForgotOpen(true)}
          >
            忘记密码？
          </a>
        </div>

        <div className="mt-4 rounded bg-probg p-3 text-xs text-muted leading-relaxed">
          演示账号（连续失败 5 次锁定 15 分钟）：
          <br />· 超级管理员：admin / admin123
          <br />· 内容运营：editor / editor123
          <br />· HR 运营：hr / hr123
        </div>
      </div>

      {/* 忘记密码弹窗 */}
      <Modal
        title="找回密码"
        open={forgotOpen}
        onCancel={() => setForgotOpen(false)}
        footer={null}
        destroyOnClose
      >
        <p className="text-sm text-muted mb-4">
          请输入您的用户名与注册邮箱。当前邮件服务尚未接入，提交后将生成重置凭据（预留流程）。
        </p>
        <Form form={forgotForm} layout="vertical" onFinish={onForgot}>
          <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>
          <Form.Item label="注册邮箱" name="email" rules={[{ required: true, type: 'email', message: '请输入正确的邮箱' }]}>
            <Input prefix={<MailOutlined />} placeholder="注册时填写的邮箱" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={forgotLoading} style={{ height: 40 }}>
            提交找回申请
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
