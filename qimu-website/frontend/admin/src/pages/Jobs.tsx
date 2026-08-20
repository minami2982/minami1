/**
 * 职位管理（UIUX §5.6 renderJobs L389，SA/HR）
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，职责/要求等长内容占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Job } from '@shared/types';
import { jobsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';

const TYPE_OPTIONS = [
  { value: 'social', label: '社会招聘' },
  { value: 'campus', label: '校园招聘' },
];
const STATUS_OPTIONS = [
  { value: 'recruiting', label: '招聘中' },
  { value: 'offline', label: '已下线' },
];

const COL_2 = { xs: 24, md: 12 };

export default function Jobs() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [type, setType] = useState<string | undefined>();
  const [editing, setEditing] = useState<Job | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-jobs', page, type],
    queryFn: () => jobsApi.list({ page, page_size: 20, type }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-jobs'] });

  const save = useMutation({
    mutationFn: (values: Partial<Job>) =>
      editing ? jobsApi.update(editing.id, values) : jobsApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => jobsApi.remove(id, hard),
    onSuccess: (_d, v) => { message.success(v.hard ? '职位已物理删除' : '已下线'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）
  const destroy = (row: Job) => {
    remove.mutate({ id: row.id, hard: true });
  };

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ type: 'social', status: 'recruiting', sort_order: 0, is_activate: true });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: Job) => {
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
    { title: '职位', dataIndex: 'title_zh', width: 180 },
    { title: 'English', dataIndex: 'title_en', width: 160, render: (v: string | null) => v || '—' },
    { title: '类型', dataIndex: 'type', width: 100, render: (t: string) => (t === 'social' ? '社会' : '校园') },
    { title: '部门', dataIndex: 'dept', width: 100, render: (v: string | null) => v || '—' },
    { title: '地点', dataIndex: 'location', width: 100, render: (v: string | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    { title: '状态', dataIndex: 'status', width: 90, render: (s: string) => <StatusTag status={s} /> },
    {
      title: '操作',
      width: 170,
      render: (_: unknown, r: Job) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该职位？</div>
                <div className="mt-1 text-xs text-muted">此操作将<strong>物理删除</strong>该职位，且不可恢复。</div>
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
          <Form.Item name="type" label="类型" rules={[{ required: true }]}>
            <Select options={TYPE_OPTIONS} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="status" label="状态">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_zh" label="职位名（必填）" rules={[{ required: true, message: '请输入职位名' }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_en" label="English">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="dept" label="部门">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="location" label="工作地点">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>职位配图</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="img" label="职位配图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('img', url)} />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>岗位详情</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="duty_zh" label="岗位职责（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="duty_en" label="Responsibilities（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="req_zh" label="任职要求（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="req_en" label="Requirements（English）">
            <Input.TextArea rows={3} />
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
      title={view === 'form' ? (editing ? `编辑职位：${editing.title_zh}` : '新增职位') : '职位管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Space>
            <Select placeholder="按类型筛选" allowClear className="w-36" options={TYPE_OPTIONS} onChange={(v) => { setType(v); setPage(1); }} />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增职位</Button>
          </Space>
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
