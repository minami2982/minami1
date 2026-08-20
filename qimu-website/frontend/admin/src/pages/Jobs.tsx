/**
 * 职位管理（UIUX §5.6 renderJobs L389，SA/HR）
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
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

export default function Jobs() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [type, setType] = useState<string | undefined>();
  const [editing, setEditing] = useState<Job | null>(null);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-jobs', page, type],
    queryFn: () => jobsApi.list({ page, page_size: 20, type }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-jobs'] });

  const save = useMutation({
    mutationFn: (values: Partial<Job>) =>
      editing ? jobsApi.update(editing.id, values) : jobsApi.create(values),
    onSuccess: () => { message.success('保存成功'); setOpen(false); invalidate(); },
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

  const openEdit = (row: Job | null) => {
    setEditing(row);
    if (row) form.setFieldsValue(row);
    else {
      form.resetFields();
      form.setFieldsValue({ type: 'social', status: 'recruiting', sort_order: 0, is_activate: true });
    }
    setOpen(true);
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

  return (
    <Card
      title="职位管理"
      extra={
        <Space>
          <Select placeholder="按类型筛选" allowClear className="w-36" options={TYPE_OPTIONS} onChange={(v) => { setType(v); setPage(1); }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>新增职位</Button>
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
        title={editing ? '编辑职位' : '新增职位'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={save.isPending}
        width={640}
      >
        <Form form={form} layout="vertical" onFinish={(v) => save.mutate(v)}>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="type" label="类型" rules={[{ required: true }]}>
              <Select options={TYPE_OPTIONS} />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </div>
          <Form.Item name="title_zh" label="职位名（必填）" rules={[{ required: true, message: '请输入职位名' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="title_en" label="English">
            <Input />
          </Form.Item>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="dept" label="部门">
              <Input />
            </Form.Item>
            <Form.Item name="location" label="工作地点">
              <Input />
            </Form.Item>
          </div>
          <Form.Item name="img" label="职位配图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('img', url)} />
          </Form.Item>
          <Form.Item name="duty_zh" label="岗位职责（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="duty_en" label="Responsibilities（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="req_zh" label="任职要求（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="req_en" label="Requirements（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
