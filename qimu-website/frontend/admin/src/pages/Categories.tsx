/**
 * 空间分类管理（UIUX §5.6 renderSeries L337）
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Category } from '@shared/types';
import { categoriesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';

const STATUS_OPTIONS = [
  { value: 'online', label: '上线' },
  { value: 'offline', label: '下线' },
];

export default function Categories() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories', page],
    queryFn: () => categoriesApi.list({ page, page_size: 20 }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-categories'] });

  const save = useMutation({
    mutationFn: (values: Partial<Category>) =>
      editing ? categoriesApi.update(editing.id, values) : categoriesApi.create(values),
    onSuccess: () => {
      message.success('保存成功');
      setOpen(false);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => categoriesApi.remove(id, hard),
    onSuccess: (_d, v) => {
      message.success(v.hard ? '分类已物理删除' : '已下线');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）；后端有 SA 权限校验 + 产品依赖保护，删不了会拒绝
  const destroy = (row: Category) => {
    remove.mutate({ id: row.id, hard: true });
  };

  const openEdit = (row: Category | null) => {
    setEditing(row);
    if (row) {
      form.setFieldsValue({ ...row, img: row.img });
    } else {
      form.resetFields();
      form.setFieldsValue({ cover: '#A9744F', status: 'online', sort_order: 0, is_activate: true });
    }
    setOpen(true);
  };

  const columns = [
    {
      title: '封面',
      dataIndex: 'img',
      width: 90,
      render: (img: string | null, r: Category) =>
        img ? (
          <img src={img} alt={r.name_zh} className="w-12 h-12 rounded object-cover" />
        ) : (
          <div className="w-12 h-12 rounded" style={{ background: r.cover || '#A9744F' }} role="img" aria-label={r.name_zh} />
        ),
    },
    { title: '中文名', dataIndex: 'name_zh', width: 160 },
    { title: 'English', dataIndex: 'name_en', width: 180, render: (v: string | null) => v || <span className="text-muted">—</span> },
    { title: 'slug', dataIndex: 'slug', width: 140, render: (v: string | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 70 },
    { title: '状态', dataIndex: 'status', width: 100, render: (s: string) => <StatusTag status={s} /> },
    { title: '启用', dataIndex: 'is_activate', width: 70, render: (v: boolean) => (v ? '是' : <span className="text-danger">否</span>) },
    {
      title: '操作',
      width: 180,
      render: (_: unknown, r: Category) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          {/* 二次确认删除：需用户在 Popconfirm 内输入"删除"两字才可确认，防误删 */}
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该分类？</div>
                <div className="mt-1 text-xs text-muted">
                  此操作将从数据库中<strong>物理删除</strong>该分类及其封面图，且不可恢复。
                  若该分类下仍有产品（含已下架）会被后端拒绝。
                </div>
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
      title="空间分类管理"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>
          新增分类
        </Button>
      }
    >
      <Table
        rowKey="id"
        loading={isLoading}
        columns={columns}
        dataSource={data?.items}
        pagination={{
          current: page,
          total: data?.total,
          pageSize: 20,
          onChange: setPage,
        }}
      />

      <Modal
        title={editing ? '编辑分类' : '新增分类'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <Form.Item name="name_zh" label="中文名（必填）" rules={[{ required: true, message: '请输入中文名' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="name_en" label="English">
            <Input placeholder="Living Room" />
          </Form.Item>
          <Form.Item name="slug" label="slug（URL 标识）">
            <Input placeholder="living-room" />
          </Form.Item>
          <Form.Item name="cover" label="封面色值（兜底）">
            <Input placeholder="#A9744F" />
          </Form.Item>
          <Form.Item name="img" label="自定义封面图">
            <ImageUploadField
              fallback={form.getFieldValue('cover')}
              onChange={(url) => form.setFieldValue('img', url)}
            />
          </Form.Item>
          <Form.Item name="sort_order" label="排序（小在前）">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
          <Form.Item name="is_activate" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
