/**
 * 后台外壳布局（UIUX §5.2）：深色侧栏（w-56）+ 顶栏（h-14）+ 内容区
 * 菜单按角色权限过滤（技术文档 §7.3 / 权限矩阵）
 */
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { auth, canAccess } from '../api/auth';
import { logout } from '../api';
import ChangePasswordModal from '../components/ChangePasswordModal';
import {
  AppstoreOutlined,
  CalendarOutlined,
  DashboardOutlined,
  FileTextOutlined,
  KeyOutlined,
  LogoutOutlined,
  MessageOutlined,
  PictureOutlined,
  ProfileOutlined,
  SafetyOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useState, type ReactNode } from 'react';

interface MenuItem {
  key: string; // 权限模块
  label: string;
  icon?: ReactNode;
  to?: string;
  children?: MenuItem[];
}

const MENUS: MenuItem[] = [
  { key: 'dashboard', label: '仪表盘', icon: <DashboardOutlined />, to: '/' },
  {
    key: 'products',
    label: '产品管理',
    icon: <AppstoreOutlined />,
    children: [
      { key: 'products', label: '空间分类', to: '/categories' },
      { key: 'products', label: '产品管理', to: '/products' },
    ],
  },
  { key: 'cases', label: '案例管理', icon: <PictureOutlined />, to: '/cases' },
  { key: 'news', label: '新闻管理', icon: <FileTextOutlined />, to: '/news' },
  {
    key: 'jobs',
    label: '招聘管理',
    icon: <TeamOutlined />,
    children: [
      { key: 'jobs', label: '职位管理', to: '/jobs' },
      { key: 'jobs', label: '应聘管理', to: '/applicants' },
    ],
  },
  { key: 'bookings', label: '预约管理', icon: <CalendarOutlined />, to: '/bookings' },
  { key: 'bookings', label: '客户反馈', icon: <MessageOutlined />, to: '/feedbacks' },
  {
    key: 'pages',
    label: '页面内容',
    icon: <ProfileOutlined />,
    children: [
      { key: 'pages', label: '首页轮播图', to: '/banners' },
      { key: 'pages', label: '关于栖木', to: '/pages/about' },
      { key: 'pages', label: '品牌介绍', to: '/pages/brand' },
      { key: 'pages', label: '发展历程', to: '/milestones' },
      { key: 'pages', label: '荣誉资质', to: '/honors' },
      { key: 'pages', label: '站点设置', to: '/settings' },
    ],
  },
  {
    key: 'users',
    label: '系统管理',
    icon: <SafetyOutlined />,
    children: [
      { key: 'users', label: '管理员账号', to: '/users' },
      { key: 'users', label: '角色权限', to: '/roles' },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/admin': '仪表盘',
  '/admin/categories': '空间分类',
  '/admin/products': '产品管理',
  '/admin/cases': '案例管理',
  '/admin/news': '新闻管理',
  '/admin/jobs': '职位管理',
  '/admin/applicants': '应聘管理',
  '/admin/bookings': '预约管理',
  '/admin/feedbacks': '客户反馈',
  '/admin/banners': '首页轮播图',
  '/admin/pages/about': '关于栖木',
  '/admin/pages/brand': '品牌介绍',
  '/admin/milestones': '发展历程',
  '/admin/honors': '荣誉资质',
  '/admin/settings': '站点设置',
  '/admin/users': '管理员账号',
  '/admin/roles': '角色权限',
};

function filterMenu(items: MenuItem[], role: string): MenuItem[] {
  return items
    .filter((m) => m.key === 'dashboard' || canAccess(m.key, role))
    .map((m) => (m.children ? { ...m, children: m.children.filter((c) => canAccess(c.key, role)) } : m))
    .filter((m) => !m.children || m.children.length > 0);
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = auth.getUser();
  const role = user?.role || '';
  const [pwdOpen, setPwdOpen] = useState(false);

  const menus = filterMenu(MENUS, role);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const currentTitle = PAGE_TITLES[location.pathname] || '后台管理';
  const roleLabel: Record<string, string> = { super_admin: '超级管理员', editor: '内容运营', hr: 'HR 运营' };

  return (
    <div className="flex min-h-screen bg-probg">
      {/* 侧栏 */}
      <aside className="w-56 bg-pro text-white flex flex-col shrink-0">
        <div className="h-14 flex items-center gap-2 px-4 border-b border-white/10">
          <span className="w-8 h-8 rounded bg-primary text-white flex items-center justify-center font-serif text-lg">栖</span>
          <span className="font-medium">栖木家居后台</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {menus.map((menu) =>
            menu.to ? (
              <NavLink
                key={menu.label}
                to={menu.to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                    isActive ? 'bg-primary text-white' : 'text-white/70 hover:bg-white/10'
                  }`
                }
              >
                {menu.icon}
                {menu.label}
              </NavLink>
            ) : (
              <div key={menu.label} className="mb-1">
                <div className="px-4 pt-3 pb-1.5 text-[11px] uppercase tracking-wider text-white/35">
                  {menu.label}
                </div>
                {menu.children!.map((child) => (
                  <NavLink
                    key={child.to}
                    to={child.to!}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 pl-7 pr-4 py-2.5 text-sm transition-colors ${
                        isActive ? 'bg-primary text-white' : 'text-white/70 hover:bg-white/10'
                      }`
                    }
                  >
                    {child.label}
                  </NavLink>
                ))}
              </div>
            ),
          )}
        </nav>
        <div className="px-4 py-3 text-xs text-white/35 border-t border-white/10">v0.1.0</div>
      </aside>

      {/* 主区 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 顶栏 */}
        <header className="h-14 bg-white border-b flex items-center px-5 gap-3 shrink-0">
          <span className="text-muted text-sm">
            首页 <span className="mx-1">/</span>
            <span className="text-ink">{currentTitle}</span>
          </span>
          <div className="ml-auto flex items-center gap-4">
            <span className="text-xs text-muted hidden md:block">{roleLabel[role] || role}</span>
            <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <UserOutlined />
            </span>
            <span className="text-sm text-ink">{user?.name || user?.username}</span>
            <button
              onClick={() => setPwdOpen(true)}
              className="flex items-center gap-1 text-sm text-muted hover:text-primary"
              title="修改密码"
            >
              <KeyOutlined />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-sm text-muted hover:text-primary"
              title="退出登录"
            >
              <LogoutOutlined />
            </button>
          </div>
        </header>

        {/* 修改密码弹窗 */}
        <ChangePasswordModal open={pwdOpen} onClose={() => setPwdOpen(false)} />

        {/* 内容区 */}
        <main className="flex-1 p-5 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
