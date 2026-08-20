/**
 * 客户反馈管理（前台联系页提交 → 后台处理）
 * 列表 + 状态标记（pending/handled/ignored）+ 删除 + 详情展开
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, Popconfirm, Select, Table, Tag, Typography, message } from 'antd';
import { feedbacksApi, type FeedbackRow } from '../api';
import { errMsg } from '../api/client';

const STATUS_OPTIONS = [
  { value: 'pending', label: '待处理', color: 'orange' },
  { value: 'handled', label: '已处理', color: 'green' },
  { value: 'ignored', label: '已忽略', color: 'default' },
];

const CATEGORY_LABEL: Record<string, string> = {
  product: '产品建议',
  service: '服务反馈',
  cooperate: '合作咨询',
  general: '其他',
};

export default function Feedbacks() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-feedbacks', page, status],
    queryFn: () => feedbacksApi.list({ page, page_size: 20, status }),
  });

  const setStatusMut = useMutation({
    mutationFn: ({ id, s }: { id: number; s: string }) => feedbacksApi.setStatus(id, s),
    onSuccess: () => {
      message.success('状态已更新');
      qc.invalidateQueries({ queryKey: ['admin-feedbacks'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const removeMut = useMutation({
    mutationFn: (id: number) => feedbacksApi.remove(id),
    onSuccess: () => {
      message.success('反馈已删除');
      qc.invalidateQueries({ queryKey: ['admin-feedbacks'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const columns = [
    { title: '姓名', dataIndex: 'name', width: 90 },
    { title: '联系方式', dataIndex: 'contact', width: 160 },
    {
      title: '类型',
      dataIndex: 'category',
      width: 100,
      render: (c: string) => <Tag color="blue">{CATEGORY_LABEL[c] || c}</Tag>,
    },
    {
      title: '反馈内容',
      dataIndex: 'content',
      ellipsis: true,
      render: (v: string) => <Typography.Text ellipsis={{ tooltip: v }}>{v}</Typography.Text>,
    },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: string | null) => v || '—' },
    { title: '提交时间', dataIndex: 'created_date', width: 150, render: (v: string) => v.slice(0, 16).replace('T', ' ') },
    {
      title: '状态',
      dataIndex: 'status',
      width: 130,
      render: (s: string, r: FeedbackRow) => (
        <Select
          size="small"
          value={s}
          style={{ width: 110 }}
          options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
          onChange={(v) => setStatusMut.mutate({ id: r.id, s: v })}
        />
      ),
    },
    {
      title: '操作',
      width: 80,
      render: (_: unknown, r: FeedbackRow) => (
        <Popconfirm title="确认删除该反馈？" onConfirm={() => removeMut.mutate(r.id)}>
          <a className="text-danger">删除</a>
        </Popconfirm>
      ),
    },
  ];

  return (
    <Card
      title="客户反馈"
      extra={
        <Select
          placeholder="按状态筛选"
          allowClear
          className="w-36"
          options={STATUS_OPTIONS.map(({ value, label }) => ({ value, label }))}
          onChange={(v) => { setStatus(v); setPage(1); }}
        />
      }
    >
      <Table
        rowKey="id"
        loading={isLoading}
        columns={columns}
        dataSource={data?.items}
        pagination={{ current: page, total: data?.total, pageSize: 20, onChange: setPage }}
        locale={{ emptyText: '暂无反馈' }}
      />
    </Card>
  );
}
