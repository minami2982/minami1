/**
 * 首页轮播图管理（UIUX §5.6 renderBanners L430）：图片/文案/链接/排序/启用
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Banner } from '@shared/types';
import { bannersApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

const STATUS_OPTIONS = [
  { value: 'online', label: '上线' },
  { value: 'offline', label: '下线' },
];

export default function Banners() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Banner | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-banners'], queryFn: bannersApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-banners'] });

  const save = useMutation({
    mutationFn: (values: Partial<Banner>) =>
      editing ? bannersApi.update(editing.id, values) : bannersApi.create(values),
    onSuccess: () => { message.success('保存成功'); setOpen(false); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => bannersApi.remove(id, hard),
    onSuccess: (_d, v) => { message.success(v.hard ? '轮播已物理删除' : '已下线'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true），同时清理背景图
  const destroy = (row: Banner) => {
    remove.mutate({ id: row.id, hard: true });
  };

  const openEdit = (row: Banner | null) => {
    setEditing(row);
    if (row) form.setFieldsValue(row);
    else {
      form.resetFields();
      form.setFieldsValue({ status: 'online', enabled: true, sort_order: 0 });
    }
    setOpen(true);
  };

  const columns = [
    {
      title: '背景图',
      dataIndex: 'image',
      width: 120,
      render: (img: string | null, r: Banner) =>
        img ? (
          <img src={img} alt={r.title_zh || ''} className="w-16 h-9 rounded object-cover" />
        ) : (
          <div className="w-16 h-9 rounded" style={{ background: r.tone || '#6B4A35' }} />
        ),
    },
    { title: '标题', dataIndex: 'title_zh', width: 160, render: (v: string | null) => v || '—' },
    { title: '链接', dataIndex: 'link', width: 140, render: (v: string | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    { title: '状态', dataIndex: 'status', width: 80, render: (s: string) => (s === 'online' ? '上线' : '下线') },
    { title: '参与轮播', dataIndex: 'enabled', width: 90, render: (v: boolean) => (v ? '是' : <span className="text-danger">否</span>) },
    {
      title: '操作',
      width: 170,
      render: (_: unknown, r: Banner) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该轮播？</div>
                <div className="mt-1 text-xs text-muted">此操作将<strong>物理删除</strong>该轮播及背景图，且不可恢复。</div>
              </div>
            }
            okText="确认删除"
            okButtonProps={{ danger: true }}
            cancelText="取消"
            onConfirm={() => destroy(r)}
          >
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="首页轮播图"
      extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>新增轮播</Button>}
    >
      <Table rowKey="id" loading={isLoading} columns={columns} dataSource={data} pagination={false} />

      <Modal
        title={editing ? '编辑轮播图' : '新增轮播图'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="title_zh" label="标题（中文）">
            <Input />
          </Form.Item>
          <Form.Item name="title_en" label="Title（English）">
            <Input />
          </Form.Item>
          <Form.Item name="sub_zh" label="副文案（中文）">
            <Input />
          </Form.Item>
          <Form.Item name="sub_en" label="Subtitle（English）">
            <Input />
          </Form.Item>
          <Form.Item name="link" label="查看详情跳转链接">
            <Input placeholder="/products/center 或 /recruit" />
          </Form.Item>
          <Form.Item name="image" label="背景图（可选，无图用渐变）">
            <ImageUploadField fallback="#4A3225" onChange={(url) => form.setFieldValue('image', url)} />
          </Form.Item>
          <Form.Item name="tone" label="渐变/色值（无图时兜底）">
            <Input placeholder="linear-gradient(135deg,#4A3225,#6B4A35)" />
          </Form.Item>
          <div className="grid grid-cols-3 gap-x-4">
            <Form.Item name="sort_order" label="排序">
              <InputNumber min={0} className="w-full" />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
            <Form.Item name="enabled" label="参与轮播" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </Card>
  );
}
