/**
 * 预约管理（UIUX §5.6 renderBookings L416）：状态下拉即时保存
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, Select, Table, message } from 'antd';
import type { Booking } from '@shared/types';
import { bookingsApi } from '../api';
import { errMsg } from '../api/client';

const STATUS_OPTIONS = [
  { value: 'pending', label: '待跟进' },
  { value: 'followed', label: '已跟进' },
  { value: 'converted', label: '已转化' },
  { value: 'invalid', label: '无效' },
];

const BTYPE_LABEL: Record<string, string> = { visit: '到店体验', consult: '方案咨询', cooperate: '合作洽谈' };

export default function Bookings() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-bookings', page, status],
    queryFn: () => bookingsApi.list({ page, page_size: 20, status }),
  });

  const setStatusMut = useMutation({
    mutationFn: ({ id, s }: { id: number; s: string }) => bookingsApi.setStatus(id, s),
    onSuccess: () => {
      message.success('状态已更新');
      qc.invalidateQueries({ queryKey: ['admin-bookings'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const columns = [
    { title: '姓名', dataIndex: 'name', width: 100 },
    { title: '电话', dataIndex: 'phone', width: 140 },
    { title: '邮箱', dataIndex: 'email', width: 180, render: (v: string | null) => v || '—' },
    { title: '类型', dataIndex: 'btype', width: 110, render: (t: string) => BTYPE_LABEL[t] || t },
    {
      title: '期望时间',
      dataIndex: 'expect_at',
      width: 160,
      render: (v: string | null) => (v ? v.slice(0, 16).replace('T', ' ') : '—'),
    },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: string | null) => v || '—' },
    { title: '提交时间', dataIndex: 'created_date', width: 160, render: (v: string) => v.slice(0, 16).replace('T', ' ') },
    {
      title: '状态',
      dataIndex: 'status',
      width: 130,
      render: (s: string, r: Booking) => (
        <Select
          size="small"
          value={s}
          style={{ width: 110 }}
          options={STATUS_OPTIONS}
          onChange={(v) => setStatusMut.mutate({ id: r.id, s: v })}
        />
      ),
    },
  ];

  return (
    <Card
      title="预约管理"
      extra={
        <Select
          placeholder="按状态筛选"
          allowClear
          className="w-36"
          options={STATUS_OPTIONS}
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
        locale={{ emptyText: '暂无预约线索' }}
      />
    </Card>
  );
}
