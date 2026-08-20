/**
 * 案例管理（UIUX §5.6 renderCases L366）
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，摘要/正文等长内容占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { CaseItem } from '@shared/types';
import { casesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';

const STATUS_OPTIONS = [
  { value: 'online', label: '上线' },
  { value: 'offline', label: '下线' },
];

const COL_2 = { xs: 24, md: 12 };

export default function Cases() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CaseItem | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-cases', page],
    queryFn: () => casesApi.list({ page, page_size: 20 }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-cases'] });

  const save = useMutation({
    mutationFn: (values: Partial<CaseItem>) =>
      editing ? casesApi.update(editing.id, values) : casesApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => casesApi.remove(id, hard),
    onSuccess: (_d, v) => { message.success(v.hard ? '案例已物理删除' : '已下线'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）
  const destroy = (row: CaseItem) => {
    remove.mutate({ id: row.id, hard: true });
  };

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ cover: '#6B4A35', status: 'online', sort_order: 0, is_activate: true });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: CaseItem) => {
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
      title: '封面',
      dataIndex: 'img',
      width: 90,
      render: (img: string | null, r: CaseItem) =>
        img ? (
          <img src={img} alt={r.title_zh} className="w-12 h-12 rounded object-cover" />
        ) : (
          <div className="w-12 h-12 rounded" style={{ background: r.cover || '#6B4A35' }} />
        ),
    },
    { title: '标题', dataIndex: 'title_zh', width: 220 },
    { title: 'English', dataIndex: 'title_en', width: 180, render: (v: string | null) => v || '—' },
    { title: '分类', dataIndex: 'cat', width: 110, render: (v: string | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    { title: '状态', dataIndex: 'status', width: 90, render: (s: string) => <StatusTag status={s} /> },
    {
      title: '操作',
      width: 170,
      render: (_: unknown, r: CaseItem) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该案例？</div>
                <div className="mt-1 text-xs text-muted">此操作将<strong>物理删除</strong>该案例，且不可恢复。</div>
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
          <Form.Item name="title_zh" label="标题（必填）" rules={[{ required: true, message: '请输入标题' }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="title_en" label="English">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="cat" label="分类标签">
            <Input placeholder="全屋定制 / 住宅整装" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>封面</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="cover" label="封面色值（兜底）">
            <Input placeholder="#6B4A35" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="img" label="自定义封面图">
            <ImageUploadField fallback={form.getFieldValue('cover')} onChange={(url) => form.setFieldValue('img', url)} />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>内容详情</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="summary_zh" label="摘要（中文）">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="summary_en" label="Summary（English）">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="body_zh" label="正文（中文）">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="body_en" label="Body（English）">
            <Input.TextArea rows={4} />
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
      title={view === 'form' ? (editing ? `编辑案例：${editing.title_zh}` : '新增案例') : '案例管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增案例</Button>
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
          pagination={{ current: page, total: data?.total, pageSize: 20, onChange: setPage }}
        />
      )}
    </Card>
  );
}
