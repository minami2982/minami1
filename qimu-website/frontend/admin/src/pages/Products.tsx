/**
 * 产品管理（UIUX §5.6 renderProducts L353）：多图 ≤9、参数、中英双语、三态状态
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { Category, Product } from '@shared/types';
import { categoriesApi, productsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField, MultiImageField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';

const STATUS_OPTIONS = [
  { value: 'online', label: '上架' },
  { value: 'offline', label: '下架' },
  { value: 'draft', label: '草稿' },
];

export default function Products() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [editing, setEditing] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data: categories } = useQuery({ queryKey: ['admin-categories-all'], queryFn: () => categoriesApi.list({ page_size: 100 }) });
  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, q, categoryId],
    queryFn: () => productsApi.list({ page, page_size: 20, q: q || undefined, category_id: categoryId }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-products'] });

  const save = useMutation({
    mutationFn: (values: Partial<Product>) =>
      editing ? productsApi.update(editing.id, values) : productsApi.create(values),
    onSuccess: () => {
      message.success('保存成功');
      setOpen(false);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => productsApi.remove(id, hard),
    onSuccess: (_d, v) => {
      message.success(v.hard ? '产品已物理删除（图片已清理）' : '已下架');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）；后端有 SA 权限校验，删除即清理封面/多图
  const destroy = (row: Product) => {
    remove.mutate({ id: row.id, hard: true });
  };

  const openEdit = (row: Product | null) => {
    setEditing(row);
    if (row) {
      form.setFieldsValue({ ...row, images: row.images || [], params: row.params ? JSON.stringify(row.params) : undefined });
    } else {
      form.resetFields();
      form.setFieldsValue({ status: 'draft', sort_order: 0, is_top: false, images: [] });
    }
    setOpen(true);
  };

  const onFinish = (v: Record<string, unknown>) => {
    let params: unknown = v.params;
    if (typeof v.params === 'string' && v.params.trim()) {
      try {
        params = JSON.parse(v.params as string);
      } catch {
        message.error('参数格式不正确，请使用 JSON 数组，如 [{"k":"材质","v":"白蜡木"}]');
        return;
      }
    } else if (typeof v.params === 'string') {
      params = undefined;
    }
    save.mutate({ ...v, params: params as never } as Partial<Product>);
  };

  const columns = [
    {
      title: '封面',
      dataIndex: 'cover_url',
      width: 90,
      render: (cover: string | null, r: Product) => {
        const src = cover || (r.images && r.images[0]);
        return src ? (
          <img src={src} alt={r.name_zh} className="w-12 h-12 rounded object-cover" />
        ) : (
          <div className="w-12 h-12 rounded bg-gradient-to-br from-walnut to-wood" role="img" aria-label={r.name_zh} />
        );
      },
    },
    { title: '产品名', dataIndex: 'name_zh', width: 160 },
    { title: 'English', dataIndex: 'name_en', width: 150, render: (v: string | null) => v || '—' },
    { title: '系列', dataIndex: 'series', width: 90, render: (v: string | null) => v || '—' },
    { title: '编号', dataIndex: 'product_no', width: 130, render: (v: string | null) => v || '—' },
    {
      title: '价格',
      dataIndex: 'price',
      width: 110,
      render: (v: number | null) => (v != null ? `¥ ${v.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}` : '—'),
    },
    { title: '图片', dataIndex: 'images', width: 70, render: (v: string[] | null) => (v?.length ?? 0) },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    { title: '置顶', dataIndex: 'is_top', width: 60, render: (v: boolean) => (v ? '★' : '') },
    { title: '状态', dataIndex: 'status', width: 90, render: (s: string) => <StatusTag status={s} /> },
    {
      title: '操作',
      width: 160,
      render: (_: unknown, r: Product) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该产品？</div>
                <div className="mt-1 text-xs text-muted">
                  此操作将从数据库中<strong>物理删除</strong>该产品及封面/多图，且不可恢复。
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
      title="产品管理"
      extra={
        <Space>
          <Input.Search
            placeholder="搜索名称/编号/系列"
            allowClear
            className="w-56"
            onSearch={(v) => { setQ(v); setPage(1); }}
          />
          <Select
            placeholder="按分类筛选"
            allowClear
            className="w-36"
            options={(categories?.items || []).map((c: Category) => ({ value: c.id, label: c.name_zh }))}
            onChange={(v) => { setCategoryId(v); setPage(1); }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>
            新增产品
          </Button>
        </Space>
      }
    >
      <Table
        rowKey="id"
        loading={isLoading}
        columns={columns}
        dataSource={data?.items}
        pagination={{ current: page, total: data?.total, pageSize: 20, onChange: setPage }}
      />

      <Modal
        title={editing ? '编辑产品' : '新增产品'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="name_zh" label="产品名（必填）" rules={[{ required: true, message: '请输入产品名' }]}>
              <Input />
            </Form.Item>
            <Form.Item name="name_en" label="English">
              <Input />
            </Form.Item>
            <Form.Item name="series" label="所属系列">
              <Input placeholder="原木 / 实木 / 北欧" />
            </Form.Item>
            <Form.Item name="product_no" label="产品编号（唯一）">
              <Input placeholder="QM-2026-0001" />
            </Form.Item>
            <Form.Item name="category_id" label="空间分类（必填）" rules={[{ required: true, message: '请选择分类' }]}>
              <Select options={(categories?.items || []).map((c: Category) => ({ value: c.id, label: c.name_zh }))} />
            </Form.Item>
            <Form.Item name="price" label="价格（元）">
              <InputNumber min={0} precision={2} className="w-full" placeholder="如 8999.00" />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </div>
          <Form.Item name="cover_url" label="封面图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('cover_url', url)} />
          </Form.Item>
          <Form.Item name="images" label={`其它图片（≤9 张）`}>
            <MultiImageField max={9} onChange={(urls) => form.setFieldValue('images', urls)} />
          </Form.Item>
          <Form.Item name="params" label="规格参数（JSON 数组）">
            <Input.TextArea rows={3} placeholder='[{"k":"材质","v":"北美白蜡木"},{"k":"尺寸","v":"2100×900×750"}]' />
          </Form.Item>
          <Form.Item name="desc_zh" label="介绍（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="desc_en" label="Description（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="sort_order" label="排序">
              <InputNumber min={0} className="w-full" />
            </Form.Item>
            <Form.Item name="is_top" label="置顶" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </Card>
  );
}
