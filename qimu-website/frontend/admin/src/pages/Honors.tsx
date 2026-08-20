/**
 * 荣誉资质管理（UIUX §5.6 renderPageBrand L459/L462）：图片墙 CRUD
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 短字段一行 2 个，图片占整行。
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Space, Table, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Honor } from '@shared/types';
import { honorsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

const COL_2 = { xs: 24, md: 12 };

export default function Honors() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Honor | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-honors'], queryFn: honorsApi.list });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-honors'] });

  const save = useMutation({
    mutationFn: (values: Partial<Honor>) =>
      editing ? honorsApi.update(editing.id, values) : honorsApi.create(values),
    onSuccess: () => { message.success('保存成功'); setView('list'); setEditing(null); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => honorsApi.remove(id),
    onSuccess: () => { message.success('已删除'); invalidate(); },
    onError: (e) => message.error(errMsg(e)),
  });

  // 进入新增
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ sort_order: 0 });
    setView('form');
  };

  // 进入编辑
  const openEdit = (row: Honor) => {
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
      title: '图片',
      dataIndex: 'image',
      width: 100,
      render: (img: string | null) =>
        img ? <img src={img} alt="" className="w-12 h-12 rounded object-cover" /> : <span className="text-muted text-xs">无图</span>,
    },
    { title: '荣誉名', dataIndex: 'name_zh', width: 200, render: (v: string | null) => v || '—' },
    { title: 'English', dataIndex: 'name_en', width: 200, render: (v: string | null) => v || '—' },
    { title: '年份', dataIndex: 'year', width: 80, render: (v: number | null) => v || '—' },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, r: Honor) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确认删除该荣誉？" onConfirm={() => remove.mutate(r.id)}>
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
          <Form.Item name="name_zh" label="荣誉名（中文）">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="name_en" label="Name（English）">
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="year" label="获得年份">
            <InputNumber min={1900} max={2100} className="w-full" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="sort_order" label="排序">
            <InputNumber min={0} className="w-full" />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" orientationMargin={0} plain>图片</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="image" label="荣誉图片">
            <ImageUploadField fallback="#A9744F" onChange={(url) => form.setFieldValue('image', url)} />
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
      title={view === 'form' ? (editing ? `编辑荣誉：${editing.name_zh || `#${editing.id}`}` : '新增荣誉') : '荣誉资质（品牌介绍 · 图片墙）'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>返回列表</Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增荣誉</Button>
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
