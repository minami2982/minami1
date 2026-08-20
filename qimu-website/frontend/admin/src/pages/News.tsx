/**
 * 新闻管理（UIUX §5.6 renderNews L377）：双分类 + 定时发布/过期下线
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，摘要/正文等长内容占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, DatePicker, Divider, Form, Input, Popconfirm, Row, Select, Space, Switch, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { News } from '@shared/types';
import { newsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

const CAT_OPTIONS = [
  { value: 'company', label: '企业新闻' },
  { value: 'industry', label: '行业资讯' },
];

const COL_2 = { xs: 24, md: 12 };

// 新闻状态展示：由 is_published/publish_time/end_time 推导（技术文档 §8.2）
function newsStatus(n: News): string {
  if (!n.is_published) return 'draft';
  const now = dayjs();
  if (n.publish_time && dayjs(n.publish_time).isAfter(now)) return 'pending'; // 定时
  if (n.end_time && dayjs(n.end_time).isBefore(now)) return 'invalid'; // 已过期
  return 'online';
}

export default function NewsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [cat, setCat] = useState<string | undefined>();
  const [editing, setEditing] = useState<News | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-news', page, cat],
    queryFn: () => newsApi.list({ page, page_size: 20, cat }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-news'] });

  const save = useMutation({
    mutationFn: (values: Partial<News>) =>
      editing ? newsApi.update(editing.id, values) : newsApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => newsApi.remove(id, hard),
    onSuccess: (_d, v) => { message.success(v.hard ? '新闻已物理删除' : '已下线'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）
  const destroy = (row: News) => {
    remove.mutate({ id: row.id, hard: true });
  };

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ category: 'company', is_published: false, is_top: false });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: News) => {
    setEditing(row);
    form.setFieldsValue({
      ...row,
      publish_time: row.publish_time ? dayjs(row.publish_time) : undefined,
      end_time: row.end_time ? dayjs(row.end_time) : undefined,
    });
    setView('form');
  };

  // 返回列表（丢弃未保存内容）
  const backToList = () => {
    setView('list');
    setEditing(null);
    form.resetFields();
  };

  const onFinish = (v: Record<string, unknown>) => {
    save.mutate({
      ...v,
      publish_time: v.publish_time ? (v.publish_time as dayjs.Dayjs).toISOString() : null,
      end_time: v.end_time ? (v.end_time as dayjs.Dayjs).toISOString() : null,
    } as Partial<News>);
  };

  const columns = [
    {
      title: '封面',
      dataIndex: 'cover_url',
      width: 90,
      render: (cover: string | null, r: News) =>
        cover ? (
          <img src={cover} alt={r.title_zh} className="w-12 h-12 rounded object-cover" />
        ) : (
          <div className="w-12 h-12 rounded bg-gradient-to-br from-walnut to-wood" />
        ),
    },
    { title: '标题', dataIndex: 'title_zh', width: 240 },
    { title: '分类', dataIndex: 'category', width: 100, render: (c: string) => (c === 'company' ? '企业新闻' : '行业资讯') },
    { title: '发布时间', dataIndex: 'publish_time', width: 140, render: (v: string | null) => (v ? v.slice(0, 10) : '—') },
    { title: '来源', dataIndex: 'source', width: 100, render: (v: string | null) => v || '—' },
    { title: '置顶', dataIndex: 'is_top', width: 60, render: (v: boolean) => (v ? '★' : '') },
    {
      title: '状态',
      width: 110,
      render: (_: unknown, r: News) => {
        const s = newsStatus(r);
        const map: Record<string, { color: string; text: string }> = {
          draft: { color: 'gold', text: '草稿' },
          pending: { color: 'blue', text: '定时中' },
          online: { color: 'green', text: '已发布' },
          invalid: { color: 'red', text: '已过期' },
        };
        const m = map[s] || { color: 'default', text: s };
        return <span style={{ color: m.color === 'green' ? '#52c41a' : m.color === 'gold' ? '#d48806' : m.color === 'blue' ? '#1677ff' : m.color === 'red' ? '#ff4d4f' : undefined }}>{m.text}</span>;
      },
    },
    {
      title: '操作',
      width: 170,
      render: (_: unknown, r: News) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该新闻？</div>
                <div className="mt-1 text-xs text-muted">此操作将<strong>物理删除</strong>该新闻，且不可恢复。</div>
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
    <Form form={form} layout="vertical" onFinish={onFinish}>
      <Divider orientation="left" orientationMargin={0} plain style={{ marginTop: 0 }}>
        基本信息
      </Divider>
      <Row gutter={16}>
        <Col {...COL_2}>
          <Form.Item name="category" label="分类" rules={[{ required: true }]}>
            <Select options={CAT_OPTIONS} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="source" label="来源（转载标注）">
            <Input placeholder="品牌官方 / 行业媒体" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_zh" label="标题（必填）" rules={[{ required: true, message: '请输入标题' }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_en" label="English">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="is_published" label="发布" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="is_top" label="置顶/推荐" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="publish_time" label="发布时间（未来时间=定时发布）">
            <DatePicker showTime className="w-full" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="end_time" label="截止时间（到点自动隐藏）">
            <DatePicker showTime className="w-full" />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>封面</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="cover_url" label="封面图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('cover_url', url)} />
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
      title={view === 'form' ? (editing ? `编辑新闻：${editing.title_zh}` : '新增新闻') : '新闻管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Space>
            <Select
              placeholder="按分类筛选"
              allowClear
              className="w-36"
              options={CAT_OPTIONS}
              onChange={(v) => { setCat(v); setPage(1); }}
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增新闻</Button>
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
