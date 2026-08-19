/**
 * 页面内容管理：关于栖木（about）/ 品牌介绍（brand）板块（UIUX §5.6 L442/L459）
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, Space, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import type { PageBlock } from '@shared/types';
import { pagesApi } from '../api';
import { errMsg } from '../api/client';
import { ImageUploadField } from '../components/ImageUpload';

export default function PageBlocks({ page }: { page: 'about' | 'brand' }) {
  const qc = useQueryClient();
  const { data: blocks, isLoading } = useQuery({
    queryKey: ['admin-blocks', page],
    queryFn: () => pagesApi.getBlocks(page),
  });

  const save = useMutation({
    mutationFn: ({ key, data }: { key: string; data: Partial<PageBlock> }) =>
      pagesApi.updateBlock(page, key, data),
    onSuccess: () => {
      message.success('保存成功');
      qc.invalidateQueries({ queryKey: ['admin-blocks', page] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  const title = page === 'about' ? '关于栖木' : '品牌介绍';
  const defaultKeys = page === 'about' ? ['company_intro'] : ['philosophy', 'culture'];
  const keyLabels: Record<string, string> = {
    company_intro: '企业概况',
    philosophy: '品牌理念',
    culture: '企业文化',
  };

  if (isLoading) return <Card loading />;

  const rows: { block?: PageBlock; key: string }[] = [
    ...(blocks || []).map((b) => ({ block: b, key: b.block_key })),
    ...defaultKeys.filter((k) => !(blocks || []).some((b) => b.block_key === k)).map((k) => ({ key: k })),
  ];

  return (
    <Card title={`${title} · 页面板块管理`}>
      <div className="space-y-6 max-w-2xl">
        {rows.map(({ block, key }) => {
          const key2 = key as string;
          return (
            <BlockForm
              key={key2}
              label={keyLabels[key2] || key2}
              initial={block}
              saving={save.isPending}
              onSave={(data) => save.mutate({ key: key2, data })}
            />
          );
        })}
      </div>
    </Card>
  );
}

function BlockForm({
  label,
  initial,
  onSave,
  saving,
}: {
  label: string;
  initial?: PageBlock;
  onSave: (data: Partial<PageBlock>) => void;
  saving: boolean;
}) {
  const [form] = Form.useForm();
  const values = initial
    ? { title_zh: initial.title_zh, title_en: initial.title_en, content_zh: initial.content_zh, content_en: initial.content_en, image: initial.image }
    : {};

  return (
    <Form form={form} layout="vertical" initialValues={values} onFinish={onSave} className="bg-probg rounded-lg p-4 border border-line">
      <div className="font-medium text-sm mb-3 text-ink">{label}</div>
      <div className="grid grid-cols-2 gap-x-4">
        <Form.Item name="title_zh" label="标题（中文）">
          <Input />
        </Form.Item>
        <Form.Item name="title_en" label="Title（English）">
          <Input />
        </Form.Item>
      </div>
      <Form.Item name="content_zh" label="内容（中文）">
        <Input.TextArea rows={5} />
      </Form.Item>
      <Form.Item name="content_en" label="Content（English）">
        <Input.TextArea rows={5} />
      </Form.Item>
      <Form.Item name="image" label="配图">
        <ImageUploadField fallback="#6B4A35" onChange={(url) => form.setFieldValue('image', url)} />
      </Form.Item>
      <Space>
        <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => form.submit()}>
          保存
        </Button>
      </Space>
    </Form>
  );
}
