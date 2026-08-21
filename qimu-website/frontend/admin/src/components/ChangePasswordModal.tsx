/**
 * 修改密码弹窗（当前登录用户自助改密，POST /api/admin/me/password）
 * 校验：原密码正确 + 新密码 ≥6 位
 */
import { useMutation } from '@tanstack/react-query';
import { Form, Input, Modal, message } from 'antd';
import { passwordApi } from '../api';
import { errMsg } from '../api/client';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({ open, onClose }: Props) {
  const [form] = Form.useForm();

  const changeMut = useMutation({
    mutationFn: ({ oldPassword, newPassword }: { oldPassword: string; newPassword: string }) =>
      passwordApi.change(oldPassword, newPassword),
    onSuccess: () => {
      message.success('密码已修改，下次登录请使用新密码');
      form.resetFields();
      onClose();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      changeMut.mutate({ oldPassword: values.old_password, newPassword: values.new_password });
    } catch {
      /* 校验失败由 Form 提示 */
    }
  };

  return (
    <Modal
      title="修改密码"
      open={open}
      onOk={handleOk}
      onCancel={() => { form.resetFields(); onClose(); }}
      confirmLoading={changeMut.isPending}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" className="pt-2">
        <Form.Item
          label="原密码"
          name="old_password"
          rules={[{ required: true, message: '请输入原密码' }]}
        >
          <Input.Password placeholder="请输入原密码" />
        </Form.Item>
        <Form.Item
          label="新密码"
          name="new_password"
          rules={[
            { required: true, message: '请输入新密码' },
            { min: 6, message: '新密码至少 6 位' },
          ]}
        >
          <Input.Password placeholder="至少 6 位" />
        </Form.Item>
        <Form.Item
          label="确认新密码"
          name="confirm_password"
          dependencies={['new_password']}
          rules={[
            { required: true, message: '请再次输入新密码' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('new_password') === value) return Promise.resolve();
                return Promise.reject(new Error('两次输入的密码不一致'));
              },
            }),
          ]}
        >
          <Input.Password placeholder="再次输入新密码" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
