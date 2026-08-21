/**
 * 产品管理（UIUX §5.6 renderProducts L353）：多图 ≤9、参数、中英双语、三态状态
 *
 * v2：新增/编辑改为「页面内联表单」（点击后当前页面切换为表单，非弹窗）。
 * 布局按字段长短自适应：
 *   - 短字段（名称/系列/编号/分类/价格/状态/排序/置顶）一行 2 个
 *   - 长字段（封面/多图/参数/介绍）占一整行
 */
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button, Card, Col, Divider, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Switch, Table, message,
} from 'antd';
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import type { Category, Product } from '@shared/types';
import { categoriesApi, productsApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField, MultiImageField } from '../components/ImageUpload';
import StatusTag from '../components/StatusTag';
import RichTextEditor from '../components/RichTextEditor';

const STATUS_OPTIONS = [
  { value: 'online', label: '上架' },
  { value: 'offline', label: '下架' },
  { value: 'draft', label: '草稿' },
];

// 字段栅格：xs=1 列、md=2 列；长字段用 full 独占整行
const COL_2 = { xs: 24, md: 12 };

export default function Products() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [editing, setEditing] = useState<Product | null>(null);
  // 视图切换：list=列表 / form=新增或编辑表单（页面内联，替代弹窗）
  const [view, setView] = useState<'list' | 'form'>('list');
  const [form] = Form.useForm();

  const { data: categories } = useQuery({ queryKey: ['admin-categories-all'], queryFn: () => categoriesApi.list({ page_size: 100 }) });
  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, q, categoryId],
    queryFn: () => productsApi.list({ page, page_size: 20, q: q || undefined, category_id: categoryId }),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-products'] });

  const save = useMutation({
    mutationFn: (values: Partial<Product>) =>
      editing ? productsApi.update(editing.id, values) : productsApi.create(values),
    onSuccess: () => {
      message.success('保存成功');
      setView('list');
      setEditing(null);
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const remove = useMutation({
    mutationFn: ({ id, hard }: { id: number; hard: boolean }) => productsApi.remove(id, hard),
    onSuccess: (_d, v) => {
      message.success(v.hard ? '产品已物理删除（图片已清理）' : '已下架');
      invalidate();
    },
    onError: (e) => message.error(errMsg(e)),
  });

  // 真删除：物理删除（hard=true）；后端有 SA 权限校验，删除即清理封面/多图
  const destroy = (row: Product) => {
    remove.mutate({ id: row.id, hard: true });
  };

  // 进入新增：清空表单并切到表单视图
  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: 'draft', sort_order: 0, is_top: false, images: [] });
    setView('form');
  };

  // 进入编辑：回填数据并切到表单视图
  const openEdit = (row: Product) => {
    setEditing(row);
    form.setFieldsValue({ ...row, images: row.images || [], params: row.params ? JSON.stringify(row.params) : undefined });
    setView('form');
  };

  // 返回列表（丢弃未保存内容）
  const backToList = () => {
    setView('list');
    setEditing(null);
    form.resetFields();
  };

  const onFinish = (v: Record<string, unknown>) => {
    let params: unknown = v.params;
    if (typeof v.params === 'string' && v.params.trim()) {
      try {
        params = JSON.parse(v.params as string);
      } catch {
        message.error('参数格式不正确，请使用 JSON 数组，如 [{"k":"材质","v":"白蜡木"}]');
        return;
      }
    } else if (typeof v.params === 'string') {
      params = undefined;
    }
    save.mutate({ ...v, params: params as never } as Partial<Product>);
  };

  const columns = [
    {
      title: '封面',
      dataIndex: 'cover_url',
      width: 90,
      render: (cover: string | null, r: Product) => {
        const src = cover || (r.images && r.images[0]);
        return src ? (
          <img src={src} alt={r.name_zh} className="w-12 h-12 rounded object-cover" />
        ) : (
          <div className="w-12 h-12 rounded bg-gradient-to-br from-walnut to-wood" role="img" aria-label={r.name_zh} />
        );
      },
    },
    { title: '产品名', dataIndex: 'name_zh', width: 200 },
    { title: '系列', dataIndex: 'series', width: 90, render: (v: string | null) => v || '—' },
    { title: '编号', dataIndex: 'product_no', width: 130, render: (v: string | null) => v || '—' },
    {
      title: '价格',
      dataIndex: 'price',
      width: 110,
      render: (v: number | null) => (v != null ? `¥ ${v.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}` : '—'),
    },
    { title: '图片', dataIndex: 'images', width: 70, render: (v: string[] | null) => (v?.length ?? 0) },
    { title: '排序', dataIndex: 'sort_order', width: 60 },
    { title: '置顶', dataIndex: 'is_top', width: 60, render: (v: boolean) => (v ? '★' : '') },
    { title: '状态', dataIndex: 'status', width: 90, render: (s: string) => <StatusTag status={s} /> },
    {
      title: '操作',
      width: 160,
      render: (_: unknown, r: Product) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm
            title={
              <div>
                <div className="font-medium text-danger">确认删除该产品？</div>
                <div className="mt-1 text-xs text-muted">
                  此操作将从数据库中<strong>物理删除</strong>该产品及封面/多图，且不可恢复。
                </div>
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
      {/* 基本信息：短字段一行 2 个 */}
      <Divider orientation="left" orientationMargin={0} plain style={{ marginTop: 0 }}>
        基本信息
      </Divider>
      <Row gutter={16}>
        <Col {...COL_2}>
          <Form.Item name="name_zh" label="产品名（必填）" rules={[{ required: true, message: '请输入产品名' }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="series" label="所属系列">
            <Input placeholder="原木 / 实木 / 北欧" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="product_no" label="产品编号（唯一）">
            <Input placeholder="QM-2026-0001" />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="category_id" label="空间分类（必填）" rules={[{ required: true, message: '请选择分类' }]}>
            <Select options={(categories?.items || []).map((c: Category) => ({ value: c.id, label: c.name_zh }))} />
          </Form.Item>
        </Col>
        <Col {...COL_2}>
          <Form.Item name="price" label="价格（元）">
            <InputNumber min={0} precision={2} className="w-full" placeholder="如 8999.00" />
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
        <Col {...COL_2}>
          <Form.Item name="is_top" label="置顶" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      {/* 图片：内容多，占整行 */}
      <Divider orientation="left" orientationMargin={0} plain>图片</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="cover_url" label="封面图">
            <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('cover_url', url)} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="images" label={`其它图片（≤9 张）`}>
            <MultiImageField max={9} onChange={(urls) => form.setFieldValue('images', urls)} />
          </Form.Item>
        </Col>
      </Row>

      {/* 内容详情：整行 */}
      <Divider orientation="left" orientationMargin={0} plain>内容详情</Divider>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="params" label="规格参数（JSON 数组）">
            <Input.TextArea rows={3} placeholder='[{"k":"材质","v":"北美白蜡木"},{"k":"尺寸","v":"2100×900×750"}]' />
          </Form.Item>
        </Col>
        <Col span={24}>
          {/*
            描述：让「描述」紧贴富文本编辑器上方成为一个整体
            - Form.Item 内置 label 设置为 null（不渲染 antd 的独立 label 节点），由 RichTextEditor 接管 label 显示
            - 这样 label 与 编辑器之间只有 6px（space-y 风格），不再有 antd Form 默认的 label/wrapper 间距 + Form.Item 外 margin
            - minHeight=160 / editorMinHeight=110 比默认 280/260 更紧凑：产品描述通常较短（200-400 字），
              不强行撑出大段留白；长文编辑页（案例/职位/新闻等）保留 RichTextEditor 默认值不受影响
            - 这两个值必须同时设置：单独的 minHeight 会被 ck-editor__editable_inline(默认 260) 撑高；
              单独的 editorMinHeight 会让外层塌缩；两者协同才能让整个 .ck-editor 容器紧凑
            - 仍走 Form 受控：RichTextEditor 通过 onChange 回写 HTML，提交时由 form 收集 desc_zh
            - key 策略：editing 变化时强制重挂载以回填内容（ClassicEditor 不支持多次 setData）
          */}
          <Form.Item
            name="desc_zh"
            label={null}
            colon={false}
            style={{ marginBottom: 16 }}
          >
            <RichTextEditor
              key={editing ? `edit-${editing.id}` : 'create'}
              label="描述"
              minHeight={160}
              editorMinHeight={110}
            />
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
      title={view === 'form' ? (editing ? `编辑产品：${editing.name_zh}` : '新增产品') : '产品管理'}
      extra={
        view === 'form' ? (
          <Button icon={<ArrowLeftOutlined />} onClick={backToList}>
            返回列表
          </Button>
        ) : (
          <Space>
            <Input.Search
              placeholder="搜索名称/编号/系列"
              allowClear
              className="w-56"
              onSearch={(v) => { setQ(v); setPage(1); }}
            />
            <Select
              placeholder="按分类筛选"
              allowClear
              className="w-36"
              options={(categories?.items || []).map((c: Category) => ({ value: c.id, label: c.name_zh }))}
              onChange={(v) => { setCategoryId(v); setPage(1); }}
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              新增产品
            </Button>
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
