/**
 * 站点设置管理（UIUX §5.6 renderPageContact L468 / renderPageFooter L477）：
 * 基础信息 / 联系我们 / 页脚 / 首页区块标题 / 品牌数据与优势文案
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Form, Input, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { settingsApi } from '../api';
import { errMsg } from '../api/client';

const GROUPS: { title: string; keys: string[] }[] = [
  { title: '基础信息', keys: ['company_name'] },
  {
    title: '联系我们',
    keys: ['address', 'phone', 'email', 'business_hours', 'map_url'],
  },
  { title: '页脚信息', keys: ['copyright', 'icp'] },
  { title: '首页区块标题', keys: ['hero_eyebrow', 'adv_title', 'adv_sub', 'series_title', 'case_title', 'news_title'] },
  { title: '品牌实力数据', keys: ['stat_1_label', 'stat_1_value', 'stat_2_label', 'stat_2_value', 'stat_3_label', 'stat_3_value', 'stat_4_label', 'stat_4_value'] },
  { title: '四大优势文案', keys: ['adv_1_title', 'adv_1_desc', 'adv_2_title', 'adv_2_desc', 'adv_3_title', 'adv_3_desc', 'adv_4_title', 'adv_4_desc'] },
];

const LABELS: Record<string, string> = {
  company_name: '公司名称',
  address: '公司地址',
  phone: '联系电话',
  email: '联系邮箱',
  business_hours: '营业时间',
  map_url: '地图 URL（高德/Google）',
  copyright: '版权声明',
  icp: 'ICP 备案号',
  hero_eyebrow: 'Hero 眉题',
  adv_title: '优势区标题',
  adv_sub: '优势区副标',
  series_title: '系列区块标题',
  case_title: '案例区块标题',
  news_title: '新闻区块标题',
  stat_1_label: '数据1 标签',
  stat_1_value: '数据1 数值',
  stat_2_label: '数据2 标签',
  stat_2_value: '数据2 数值',
  stat_3_label: '数据3 标签',
  stat_3_value: '数据3 数值',
  stat_4_label: '数据4 标签',
  stat_4_value: '数据4 数值',
  adv_1_title: '优势1 标题',
  adv_1_desc: '优势1 描述',
  adv_2_title: '优势2 标题',
  adv_2_desc: '优势2 描述',
  adv_3_title: '优势3 标题',
  adv_3_desc: '优势3 描述',
  adv_4_title: '优势4 标题',
  adv_4_desc: '优势4 描述',
};

export default function Settings() {
  const qc = useQueryClient();
  const [form] = Form.useForm();

  const { data, isLoading } = useQuery({ queryKey: ['admin-settings'], queryFn: settingsApi.get });

  const save = useMutation({
    mutationFn: (values: Record<string, string | null>) =>
      settingsApi.update(
        Object.entries(values)
          .filter(([, v]) => v !== undefined)
          .map(([key, value]) => ({ key, value_zh: value, value_en: value })),
      ),
    onSuccess: () => {
      message.success('设置已保存，前台刷新即生效');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
    onError: (e) => message.error(errMsg(e)),
  });

  if (isLoading) return <Card loading />;

  // 以已存在的设置为初始值（含中英，简单起见中文为主填）
  const initial: Record<string, string> = {};
  data?.forEach((s) => {
    initial[s.key] = s.value_zh ?? s.value_en ?? '';
  });

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initial}
      onFinish={(v) => save.mutate(v as Record<string, string | null>)}
    >
      {GROUPS.map((g) => (
        <Card key={g.title} title={g.title} className="mb-4">
          <div className="grid md:grid-cols-2 gap-x-6">
            {g.keys.map((k) => (
              <Form.Item key={k} name={k} label={LABELS[k] || k}>
                <Input />
              </Form.Item>
            ))}
          </div>
        </Card>
      ))}
      <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={save.isPending}>
        保存全部设置
      </Button>
    </Form>
  );
}
