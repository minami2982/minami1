/**
 * 荣誉资质管理（UIUX §5.6 renderPageBrand L459/L462）：图片墙 CRUD
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Honor } from '@shared/types';
import { honorsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

export default function Honors() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Honor | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-honors'], queryFn: honorsApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-honors'] });

  const save = useMutation({
    mutationFn: (values: Partial<Honor>) =>
      editing ? honorsApi.update(editing.id, values) : honorsApi.create(values),
    onSuccess: () => { message.success('保存成功'); setOpen(false); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => honorsApi.remove(id),
    onSuccess: () => { message.success('已删除'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const openEdit = (row: Honor | null) => {
    setEditing(row);
    if (row) form.setFieldsValue(row);
    else {
      form.resetFields();
      form.setFieldsValue({ sort_order: 0 });
    }
    setOpen(true);
  };

  const columns = [
    {
      title: '图片',
      dataIndex: 'image',
      width: 100,
      render: (img: string | null) =>
        img ? <img src={img} alt="" className="w-12 h-12 rounded object-cover" /> : <span className="text-muted text-xs">无图</span>,
    },
    { title: '荣誉名', dataIndex: 'name_zh', width: 200, render: (v: string | null) => v || '—' },
    { title: 'English', dataIndex: 'name_en', width: 200, render: (v: string | null) => v || '—' },
    { title: '年份', dataIndex: 'year', width: 80, render: (v: number | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, r: Honor) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确认删除该荣誉？" onConfirm={() => remove.mutate(r.id)}>
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="荣誉资质（品牌介绍 · 图片墙）"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>新增荣誉</Button>}
    >
      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={data} pagination={false} />

      <Modal
        title={editing ? '编辑荣誉' : '新增荣誉'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="name_zh" label="荣誉名（中文）">
            <Input />
          </Form.Item>
          <Form.Item name="name_en" label="Name（English）">
            <Input />
          </Form.Item>
          <Form.Item name="year" label="获得年份">
            <InputNumber min={1900} max={2100} className="w-full" />
          </Form.Item>
          <Form.Item name="image" label="荣誉图片">
            <ImageUploadField fallback="#A9744F" onChange={(url) => form.setFieldValue('image', url)} />
          </Form.Item>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
