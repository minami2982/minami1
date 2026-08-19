/**
 * 后台认证状态（localStorage 持久化）
 */
export interface AuthUser {
  id: number;
  username: string;
  name: string | null;
  nickname: string | null;
  role: string;
  role_id: number;
  department_id: number | null;
  position: string | null;
}

const KEYS = {
  access: 'qimu_admin_access',
  refresh: 'qimu_admin_refresh',
  user: 'qimu_admin_user',
};

export const auth = {
  getAccess(): string | null {
    return localStorage.getItem(KEYS.access);
  },
  getRefresh(): string | null {
    return localStorage.getItem(KEYS.refresh);
  },
  getUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(KEYS.user);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  },
  save(access: string, refresh: string, user: AuthUser) {
    localStorage.setItem(KEYS.access, access);
    localStorage.setItem(KEYS.refresh, refresh);
    localStorage.setItem(KEYS.user, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
    localStorage.removeItem(KEYS.user);
  },
};

/** 权限模块键（对齐技术文档 §7.3 ROLE_MODULES） */
export const MODULE_KEYS: Record<string, string[]> = {
  super_admin: ['products', 'cases', 'news', 'pages', 'jobs', 'applicants', 'bookings', 'users', 'roles'],
  editor: ['products', 'cases', 'news', 'pages'],
  hr: ['jobs', 'applicants', 'bookings'],
};

export function canAccess(moduleKey: string, role?: string): boolean {
  const r = role || auth.getUser()?.role || '';
  return (MODULE_KEYS[r] || []).includes(moduleKey);
}
