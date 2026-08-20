/**
 * 发展历程管理（UIUX §5.6 renderPageHistory L449）：节点 CRUD + 配图
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，描述等长内容占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Space, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Milestone } from '@shared/types';
import { milestonesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

const COL_2 = { xs: 24, md: 12 };

export default function Milestones() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Milestone | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-milestones'], queryFn: milestonesApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-milestones'] });

  const save = useMutation({
    mutationFn: (values: Partial<Milestone>) =>
      editing ? milestonesApi.update(editing.id, values) : milestonesApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => milestonesApi.remove(id),
    onSuccess: () => { message.success('已删除'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ year: new Date().getFullYear(), sort_order: 0 });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: Milestone) => {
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
    { title: '年份', dataIndex: 'year', width: 100 },
    { title: '标题', dataIndex: 'title_zh', width: 200, render: (v: string | null) => v || '—' },
    { title: 'English', dataIndex: 'title_en', width: 180, render: (v: string | null) => v || '—' },
    { title: '描述', dataIndex: 'desc_zh', ellipsis: true, render: (v: string | null) => v || '—' },
    {
      title: '配图',
      dataIndex: 'img',
      width: 90,
      render: (img: string | null) =>
        img ? <img src={img} alt="" className="w-12 h-8 rounded object-cover" /> : <span className="text-muted text-xs">无</span>,
    },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, r: Milestone) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确认删除该节点？" onConfirm={() => remove.mutate(r.id)}>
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
          <Form.Item name="year" label="年份（必填）" rules={[{ required: true, message: '请输入年份' }]}>
            <InputNumber min={1900} max={2100} className="w-full" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_zh" label="标题（中文）">
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="title_en" label="Title（English）">
            <Input />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="desc_zh" label="描述（中文）">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="desc_en" label="Desc（English）">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>配图</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="img" label="节点配图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('img', url)} />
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
      title={view === 'form' ? (editing ? `编辑节点：${editing.title_zh || editing.year}` : '新增节点') : '发展历程管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增节点</Button>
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
