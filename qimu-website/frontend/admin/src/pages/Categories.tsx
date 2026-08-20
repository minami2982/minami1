/**
 * 空间分类管理（UIUX §5.6 renderSeries L337）
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，图片/长内容占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Switch, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Category } from '@shared/types';
import { categoriesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';

const STATUS_OPTIONS = [
  { value: 'online', label: '上线' },
  { value: 'offline', label: '下线' },
];

const COL_2 = { xs: 24, md: 12 };

export default function Categories() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Category | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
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
      setView('list');
      setEditing(null);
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

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ cover: '#A9744F', status: 'online', sort_order: 0, is_activate: true });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: Category) => {
    setEditing(row);
    form.setFieldsValue({ ...row, img: row.img });
    setView('form');
  };

  // 返回列表（丢弃未保存内容）
  const backToList = () => {
    setView('list');
    setEditing(null);
    form.resetFields();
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

  // ============ 页面内联表单（替代弹窗） ============
  const renderForm = () => (
    <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
      <Divider orientation="left" orientationMargin={0} plain style={{ marginTop: 0 }}>
        基本信息
      </Divider>
      <Row gutter={16}>
        <Col {...COL_2}>
          <Form.Item name="name_zh" label="中文名（必填）" rules={[{ required: true, message: '请输入中文名' }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="name_en" label="English">
            <Input placeholder="Living Room" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="slug" label="slug（URL 标识）">
            <Input placeholder="living-room" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="cover" label="封面色值（兜底）">
            <Input placeholder="#A9744F" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序（小在前）">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="is_activate" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>封面</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="img" label="自定义封面图">
            <ImageUploadField
              fallback={form.getFieldValue('cover')}
              onChange={(url) => form.setFieldValue('img', url)}
            />
          </Form.Item>
        </Col>
      </Row>

      {/* 操作区 */}
      <div className="mt-2 flex gap-3">
        <Button
          type="primary"
          icon={<SaveOutlined />}
          loading={save.isPending}
          onClick={() => form.submit()}
          style={{ height: 40, paddingInline: 28 }}
        >
          保存
        </Button>
        <Button icon={<ArrowLeftOutlined />} onClick={backToList} style={{ height: 40, paddingInline: 24 }}>
          返回列表
        </Button>
      </div>
    </Form>
  );

  return (
    <Card
      title={view === 'form' ? (editing ? `编辑分类：${editing.name_zh}` : '新增分类') : '空间分类管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增分类</Button>
        )
      }
    >
      {view === 'form' ? (
        renderForm()
      ) : (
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
      )}
    </Card>
  );
}
