/**
 * 状态标签（UIUX §5.8 statusTag L221-222：green/gold/red/blue/cyan/gray）
 * 状态语义见数据库设计文档附录 A
 */
import { Tag } from 'antd';

const COLOR_MAP: Record<string, string> = {
  // 可见态 / 发布态
  online: 'green',
  recruiting: 'green',
  published: 'green',
  draft: 'gold',
  offline: 'gray',
  // 应聘 4 态
  pending: 'gold',
  contacted: 'blue',
  hired: 'cyan',
  rejected: 'red',
  // 预约 4 态
  followed: 'blue',
  converted: 'cyan',
  invalid: 'red',
};

const LABEL_MAP: Record<string, string> = {
  online: '已上线',
  offline: '已下线',
  draft: '草稿',
  recruiting: '招聘中',
  pending: '待处理',
  contacted: '已联系',
  hired: '已入职',
  rejected: '不合适',
  followed: '已跟进',
  converted: '已转化',
  invalid: '无效',
};

export default function StatusTag({ status }: { status: string }) {
  return <Tag color={COLOR_MAP[status] || 'default'}>{LABEL_MAP[status] || status}</Tag>;
}
