/**
 * 发展历程管理（UIUX §5.6 renderPageHistory L449）：节点 CRUD + 配图
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Milestone } from '@shared/types';
import { milestonesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

export default function Milestones() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-milestones'], queryFn: milestonesApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-milestones'] });

  const save = useMutation({
    mutationFn: (values: Partial<Milestone>) =>
      editing ? milestonesApi.update(editing.id, values) : milestonesApi.create(values),
    onSuccess: () => { message.success('保存成功'); setOpen(false); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => milestonesApi.remove(id),
    onSuccess: () => { message.success('已删除'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const openEdit = (row: Milestone | null) => {
    setEditing(row);
    if (row) form.setFieldsValue(row);
    else {
      form.resetFields();
      form.setFieldsValue({ year: new Date().getFullYear(), sort_order: 0 });
    }
    setOpen(true);
  };

  const columns = [
    { title: '年份', dataIndex: 'year', width: 100 },
    { title: '标题', dataIndex: 'title_zh', width: 200, render: (v: string | null) => v || '—' },
    { title: 'English', dataIndex: 'title_en', width: 180, render: (v: string | null) => v || '—' },
    { title: '描述', dataIndex: 'desc_zh', ellipsis: true, render: (v: string | null) => v || '—' },
    {
      title: '配图',
      dataIndex: 'img',
      width: 90,
      render: (img: string | null) =>
        img ? <img src={img} alt="" className="w-12 h-8 rounded object-cover" /> : <span className="text-muted text-xs">无</span>,
    },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, r: Milestone) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确认删除该节点？" onConfirm={() => remove.mutate(r.id)}>
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="发展历程管理"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>新增节点</Button>}
    >
      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={data} pagination={false} />

      <Modal
        title={editing ? '编辑节点' : '新增节点'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="year" label="年份（必填）" rules={[{ required: true, message: '请输入年份' }]}>
            <InputNumber min={1900} max={2100} className="w-full" />
          </Form.Item>
          <Form.Item name="title_zh" label="标题（中文）">
            <Input />
          </Form.Item>
          <Form.Item name="title_en" label="Title（English）">
            <Input />
          </Form.Item>
          <Form.Item name="desc_zh" label="描述（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="desc_en" label="Desc（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="img" label="节点配图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('img', url)} />
          </Form.Item>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
