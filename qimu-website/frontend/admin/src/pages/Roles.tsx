/**
 * 角色权限矩阵（UIUX §5.7 renderRoles L496-507）：只读展示
 */
import { Card, Table } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';

const MATRIX: { module: string; super_admin: boolean; editor: boolean; hr: boolean }[] = [
  { module: '产品/分类管理', super_admin: true, editor: true, hr: false },
  { module: '案例管理', super_admin: true, editor: true, hr: false },
  { module: '新闻管理', super_admin: true, editor: true, hr: false },
  { module: '页面内容管理', super_admin: true, editor: true, hr: false },
  { module: '招聘/职位管理', super_admin: true, editor: false, hr: true },
  { module: '应聘管理', super_admin: true, editor: false, hr: true },
  { module: '预约管理', super_admin: true, editor: false, hr: true },
  { module: '管理员账号管理', super_admin: true, editor: false, hr: false },
  { module: '角色/权限配置', super_admin: true, editor: false, hr: false },
];

function Cell({ ok }: { ok: boolean }) {
  return ok ? (
    <CheckOutlined style={{ color: '#52c41a' }} />
  ) : (
    <CloseOutlined style={{ color: 'rgba(0,0,0,.25)' }} />
  );
}

export default function Roles() {
  const columns = [
    { title: '模块', dataIndex: 'module', key: 'module' },
    { title: '超级管理员', key: 'super_admin', render: (_: unknown, r: (typeof MATRIX)[0]) => <Cell ok={r.super_admin} />, align: 'center' as const },
    { title: '内容运营（editor）', key: 'editor', render: (_: unknown, r: (typeof MATRIX)[0]) => <Cell ok={r.editor} />, align: 'center' as const },
    { title: 'HR 运营（hr）', key: 'hr', render: (_: unknown, r: (typeof MATRIX)[0]) => <Cell ok={r.hr} />, align: 'center' as const },
  ];

  return (
    <Card title="角色权限矩阵">
      <Table rowKey="module" columns={columns} dataSource={MATRIX} pagination={false} size="middle" />
      <div className="mt-4 text-xs text-muted leading-relaxed">
        权限说明：角色权限由后端接口强制校验（require_role），本页面为权限矩阵的 UI 展示；菜单可见性随角色自动过滤。
      </div>
    </Card>
  );
}
