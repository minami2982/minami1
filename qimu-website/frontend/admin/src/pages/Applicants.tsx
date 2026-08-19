/**
 * 应聘管理（UIUX §5.6 renderApplicants L402）：状态下拉即时保存 + 简历鉴权下载
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Select, Table, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { applicantsApi, type ApplicantRow } from '../api';
import { errMsg } from '../api/client';

const STATUS_OPTIONS = [
  { value: 'pending', label: '待处理' },
  { value: 'contacted', label: '已联系' },
  { value: 'hired', label: '已入职' },
  { value: 'rejected', label: '不合适' },
];

export default function Applicants() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-applicants', page, status],
    queryFn: () => applicantsApi.list({ page, page_size: 20, status }),
  });

  const setStatusMut = useMutation({
    mutationFn: ({ id, s }: { id: number; s: string }) => applicantsApi.setStatus(id, s),
    onSuccess: () => {
      message.success('状态已更新');
      qc.invalidateQueries({ queryKey: ['admin-applicants'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const columns = [
    { title: '姓名', dataIndex: 'name', width: 100 },
    { title: '职位', dataIndex: 'job_title', width: 180, render: (v: string | null) => v || '—' },
    { title: '电话', dataIndex: 'phone', width: 140 },
    { title: '邮箱', dataIndex: 'email', width: 180, render: (v: string | null) => v || '—' },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: string | null) => v || '—' },
    { title: '提交时间', dataIndex: 'created_date', width: 160, render: (v: string) => v.slice(0, 16).replace('T', ' ') },
    {
      title: '状态',
      dataIndex: 'status',
      width: 130,
      render: (s: string, r: ApplicantRow) => (
        <Select
          size="small"
          value={s}
          style={{ width: 110 }}
          options={STATUS_OPTIONS}
          onChange={(v) => setStatusMut.mutate({ id: r.id, s: v })}
        />
      ),
    },
    {
      title: '简历',
      width: 90,
      render: (_: unknown, r: ApplicantRow) =>
        r.resume_url ? (
          <a href={applicantsApi.resumeUrl(r.id)} target="_blank" rel="noreferrer">
            <Button size="small" icon={<DownloadOutlined />}>下载</Button>
          </a>
        ) : (
          <span className="text-muted text-xs">无</span>
        ),
    },
  ];

  return (
    <Card
      title="应聘管理"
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
        locale={{ emptyText: '暂无简历投递' }}
      />
    </Card>
  );
}
