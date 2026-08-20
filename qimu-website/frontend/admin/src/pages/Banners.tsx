/**
 * 首页轮播图管理（UIUX §5.6 renderBanners L430）：图片/文案/链接/排序/启用
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，图片占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Switch, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Banner } from '@shared/types';
import { bannersApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

const STATUS_OPTIONS = [
  { value: 'online', label: '上线' },
  { value: 'offline', label: '下线' },
];

const COL_2 = { xs: 24, md: 12 };

export default function Banners() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Banner | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-banners'], queryFn: bannersApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-banners'] });

  const save = useMutation({
    mutationFn: (values: Partial<Banner>) =>
      editing ? bannersApi.update(editing.id, values) : bannersApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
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

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: 'online', enabled: true, sort_order: 0 });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: Banner) => {
    setEditing(row);
    form.setFieldsValue(row);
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

  // ============ 页面内联表单（替代弹窗） ============
  const renderForm = () => (
    <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
      <Divider orientation="left" orientationMargin={0} plain style={{ marginTop: 0 }}>
        文案内容
      </Divider>
      <Row gutter={16}>
        <Col {...COL_2}>
          <Form.Item name="title_zh" label="标题（中文）">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="title_en" label="Title（English）">
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="sub_zh" label="副文案（中文）">
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="sub_en" label="Subtitle（English）">
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="link" label="查看详情跳转链接">
            <Input placeholder="/products/center 或 /recruit" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="enabled" label="参与轮播" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>背景图</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="image" label="背景图（可选，无图用渐变）">
            <ImageUploadField fallback="#4A3225" onChange={(url) => form.setFieldValue('image', url)} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="tone" label="渐变/色值（无图时兜底）">
            <Input placeholder="linear-gradient(135deg,#4A3225,#6B4A35)" />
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
      title={view === 'form' ? (editing ? `编辑轮播图：${editing.title_zh || `#${editing.id}`}` : '新增轮播图') : '首页轮播图'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增轮播</Button>
        )
      }
    >
      {view === 'form' ? (
        renderForm()
      ) : (
        <Table rowKey="id" loading={isLoading} columns={columns} dataSource={data} pagination={false} />
      )}
    </Card>
  );
}
