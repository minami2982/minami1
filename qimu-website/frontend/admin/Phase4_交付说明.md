# Phase 4 后台管理系统 — 交付说明

## 完成内容

后台 React 应用（Ant Design 5）开发完成：16 个页面 + 权限路由守卫 + 401 静默刷新，构建通过，与后端联调正常。

## 交付清单

### 4A 基础设施
| 文件 | 说明 |
|---|---|
| `api/auth.ts` | token/用户 localStorage 持久化 + MODULE_KEYS 权限映射（对齐技术文档 §7.3） |
| `api/client.ts` | axios 拦截器：Bearer 注入 + **401 静默刷新重试一次** + 业务错误消息提取 + uploadFile |
| `api/index.ts` | 16 个模块 API 封装（对齐 54 个后端路由） |
| `layouts/AdminLayout.tsx` | 深色侧栏 w-56 + 顶栏 h-14 + **菜单按角色过滤** + 面包屑 + 退出 |
| `App.tsx` | RequireAuth 守卫 + RequireModule 模块级权限路由 |

### 4B 通用组件
| 组件 | 说明 |
|---|---|
| `StatusTag` | 6 色状态标签（green/gold/red/blue/cyan/gray，对齐 UIUX §5.8） |
| `ImageUploadField` | 单图上传：预览 + 移除 + 色值兜底 |
| `MultiImageField` | 产品多图（≤9 张）：缩略图网格 + 悬停删除 + 计数 |

### 4C 页面（16 个）
| 页面 | 关键功能 |
|---|---|
| 登录页 | 深色渐变 + 白卡 + 演示账号提示 + 限流错误透传 |
| 仪表盘 | 8 张统计卡 + 快捷入口 + 最近预约/应聘 |
| 空间分类 | CRUD + 封面上传 + slug 唯一 + 状态 |
| 产品管理 | CRUD + **多图 ≤9** + 参数 JSON + 编号 + 置顶 + 分类筛选 + 搜索 |
| 案例管理 | CRUD + 封面上传 + 上下线 |
| 新闻管理 | CRUD + 双分类 + **定时发布/截止时间（DatePicker）** + 状态推导（草稿/定时中/已发布/已过期） |
| 职位管理 | CRUD + 类型/状态 + 职位配图 |
| 应聘管理 | 列表筛选 + **状态下拉即时保存** + **简历鉴权下载** |
| 预约管理 | 列表筛选 + 状态下拉即时保存 |
| 首页轮播图 | CRUD + 图片上传 + 渐变兜底 + 启用开关 |
| 关于栖木/品牌介绍 | 板块表单（中英 + 配图） |
| 发展历程 | 节点 CRUD + 年份 + 配图 |
| 荣誉资质 | 图片墙 CRUD |
| 站点设置 | 6 组键值表单（联系/页脚/首页标题/品牌数据/优势文案） |
| 管理员账号 | CRUD + 重置密码 + 角色分配 + 停用 |
| 角色权限 | 权限矩阵只读展示 |

## 验证结果

| 项 | 结果 |
|---|---|
| `tsc -b` 编译 | ✅ 通过（清理 11 处未使用 import） |
| `vite build` | ✅ 1,347 kB JS（含 AntD 全量，可后续代码分割） |
| 登录页 `/login` | ✅ 200 |
| 登录 API（代理） | ✅ 返回 access_token |
| 无 token 访问管理 API | ✅ 401 |
| 带 token 仪表盘 | ✅ 200 返回真实数据（产品 19/案例 2/企业新闻 3） |
| `/admin` SPA 路由 | ✅ 200 |

## 运行方式

```bash
# 终端 1：后端
cd backend && source .venv/Scripts/activate && uvicorn app.main:app --reload --port 8000
# 终端 2：后台 → http://localhost:5174（如端口占用自动切换，注意看终端提示）
cd frontend/admin && pnpm dev --port 5174
```

演示账号：admin/admin123（super_admin）、editor/editor123（editor）、hr/hr123（hr）

## 已知说明

1. 5173/5174 端口可能存在残留进程占用，dev server 会自动切换端口并打印实际地址
2. 后台 chunk 1.35MB（AntD 全量打包）——Phase 5 联调后可做代码分割优化
3. 富文本使用 textarea 占位（技术文档建议 TipTap，可后续升级，字段已存 HTML）

## 下一步（Phase 5 联调与优化）

- 前后端全链路联调（前台 15 页 + 后台 16 页走真实 API）
- 三角色权限矩阵交叉验证
- 双语回退验证、响应式验证、空状态/异常验证
- 上传约束、性能、安全验证
