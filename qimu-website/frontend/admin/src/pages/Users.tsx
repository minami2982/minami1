/**
 * 管理员账号管理（UIUX §5.6 renderAdmins L485，仅 SA）
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { AdminUserRow } from '../api';
import { fetchRoles, usersApi } from '../api';
import { errMsg } from '../api/client';

const ROLE_LABEL: Record<string, string> = { super_admin: '超级管理员', editor: '内容运营', hr: 'HR 运营' };

export default function Users() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-users', page], queryFn: () => usersApi.list({ page, page_size: 20 }) });
  const { data: roles } = useQuery({ queryKey: ['admin-roles'], queryFn: fetchRoles });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-users'] });

  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      editing ? usersApi.update(editing.id, values) : usersApi.create(values as Parameters<typeof usersApi.create>[0]),
    onSuccess: () => { message.success('保存成功'); setOpen(false); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const resetPwd = useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) => usersApi.resetPassword(id, password),
    onSuccess: (_d, v) => message.success(`已重置密码：${v.password}`),
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: () => { message.success('账号已停用'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const openEdit = (row: AdminUserRow | null) => {
    setEditing(row);
    if (row) form.setFieldsValue(row);
    else {
      form.resetFields();
      form.setFieldsValue({ is_activate: true, gender: 'unknown' });
    }
    setOpen(true);
  };

  const columns = [
    { title: '用户名', dataIndex: 'username', width: 130 },
    { title: '姓名', dataIndex: 'name', width: 100, render: (v: string | null) => v || '—' },
    { title: '昵称', dataIndex: 'nickname', width: 100, render: (v: string | null) => v || '—' },
    { title: '角色', dataIndex: 'role_name', width: 110, render: (v: string | null) => (v ? ROLE_LABEL[v] || v : '—') },
    { title: '部门', dataIndex: 'department_name', width: 100, render: (v: string | null) => v || '—' },
    { title: '电话', dataIndex: 'phone', width: 130, render: (v: string | null) => v || '—' },
    {
      title: '启用',
      dataIndex: 'is_activate',
      width: 70,
      render: (v: boolean) => (v ? '是' : <span className="text-danger">否</span>),
    },
    {
      title: '操作',
      width: 220,
      render: (_: unknown, r: AdminUserRow) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Button size="small" onClick={() => resetPwd.mutate({ id: r.id, password: '12345678' })}>
            重置密码
          </Button>
          <Popconfirm title="确认停用该账号？" onConfirm={() => remove.mutate(r.id)}>
            <Button size="small" danger>停用</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="管理员账号"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>新增账号</Button>}
    >
      <Table
        rowKey="id"
        loading={isLoading}
        columns={columns}
        dataSource={data?.items}
        pagination={{ current: page, total: data?.total, pageSize: 20, onChange: setPage }}
      />

      <Modal
        title={editing ? '编辑账号' : '新增账号'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        width={560}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item
              name="username"
              label="登录名（必填）"
              rules={[{ required: true, message: '请输入登录名' }, { pattern: /^[a-zA-Z0-9_]{3,50}$/, message: '3-50 位字母数字下划线' }]}
            >
              <Input disabled={!!editing} />
            </Form.Item>
            {!editing && (
              <Form.Item name="password" label="初始密码（必填，≥8 位）" rules={[{ required: true, min: 8, message: '至少 8 位' }]}>
                <Input.Password />
              </Form.Item>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="name" label="姓名">
              <Input />
            </Form.Item>
            <Form.Item name="nickname" label="昵称">
              <Input />
            </Form.Item>
            <Form.Item name="role_id" label="角色（必填）" rules={[{ required: true, message: '请选择角色' }]}>
              <Select options={(roles || []).map((r) => ({ value: r.id, label: ROLE_LABEL[r.name] || r.name }))} />
            </Form.Item>
            <Form.Item name="department_id" label="部门 ID">
              <InputNumber min={1} className="w-full" placeholder="可空" />
            </Form.Item>
            <Form.Item name="phone" label="手机号">
              <Input />
            </Form.Item>
            <Form.Item name="email" label="邮箱">
              <Input />
            </Form.Item>
            <Form.Item name="position" label="岗位">
              <Input />
            </Form.Item>
            <Form.Item name="gender" label="性别">
              <Select options={[{ value: 'male', label: '男' }, { value: 'female', label: '女' }, { value: 'unknown', label: '未知' }]} />
            </Form.Item>
          </div>
          <Form.Item name="is_activate" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
