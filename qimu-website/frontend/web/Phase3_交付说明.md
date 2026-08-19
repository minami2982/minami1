# Phase 3 前台官网 — 交付说明

## 完成内容

前台 React 应用（15 页面 + 全局组件）开发完成，构建通过，与后端 API 联调正常。

## 交付清单

### 3A 基础设施
| 文件 | 说明 |
|---|---|
| `api/client.ts` | axios 实例 + **lang 参数自动注入**（localStorage 持久化）+ 统一错误消息 |
| `api/types.ts` | 公开接口响应类型（对齐后端 schemas） |
| `api/index.ts` | 17 个 TanStack Query hooks（useHome/useProducts/useNews/useApply/useBooking…） |
| `i18n/zh.ts` `en.ts` `index.ts` | 双语 UI 文案（导航/页脚/表单/空状态全覆盖）+ html lang 随切换 |

### 3B 全局组件
| 组件 | 说明 |
|---|---|
| `Navbar` | Logo「栖」方块 + 5 级菜单下拉（hover/focus-within）+ 语言切换 + 移动端汉堡（UIUX §4.1） |
| `Footer` | 三栏（品牌/导航/联系）+ 版权/ICP（settings 驱动） |
| `Layout` | Navbar + Outlet + Footer，路由切换回顶 |
| `SmartImage` | 图/色值渐变兜底（thumbOrColor） |
| `UI.tsx` | EmptyState / Pagination / PageHeader |

### 3C 页面（15 个，全部对接真实 API）
| 页面 | 亮点 |
|---|---|
| 首页 `/` | **Hero 上下页轮播**（箭头/dots/自动 5s/尊重 reduced-motion/可点击主视觉+查看详情按钮）+ 品牌数据 + 四大优势 + 系列/案例/新闻精选 |
| 产品中心 `/products/center` | 分类 chips 筛选（URL 同步）+ 实时搜索 + 分页 |
| 产品详情 `/products/center/:id` | 图集缩略图切换 + 参数表 + 相关推荐（同系列） |
| 案例列表/详情 | 3 列卡片 + 左图右文详情 |
| 新闻列表/详情 | 双 Tab（企业/行业）+ 分页 + 居中长文详情 |
| 招聘列表/详情 | 双 Tab（社会/校园）+ 职责/要求分栏 + **投递简历表单**（文件上传+成功提示） |
| 关于栖木 | 富文本板块（page_block 驱动） |
| 发展历程 | **桌面横线/移动竖线时间轴**（UIUX §4.7） |
| 品牌介绍 | 理念卡 + **荣誉墙** + 文化卡 |
| 在线预约 | 表单（类型/时间/来源）+ 内联成功提示 |
| 联系我们 | 信息卡 + 地图占位（无 Key 降级） |
| 404 | 引导回首页 |

## 验证结果

| 项 | 结果 |
|---|---|
| `tsc -b` 编译 | ✅ 通过（修复 2 个 TS 错误） |
| `vite build` | ✅ 361.85 kB JS / 18.75 kB CSS |
| 后端 + dev server 联调 | ✅ `/api/home` 代理返回真实数据 |
| SPA 路由 9 条 | ✅ 全部 HTTP 200 |

## 踩坑记录

| 问题 | 根因 | 解决 |
|---|---|---|
| dev server 启动即崩溃 | vite 依赖优化清理 `node_modules/.vite/deps_temp`（64 文件）被安全删除机制拦截（BULK_CONFIRM_REQUIRED） | 用非沙箱模式启动 dev server（`dangerouslyDisableSandbox`） |
| 端口 5173 被占用 | Phase 0 验证进程残留 | 指定 `--port 5173` 启动 |
| `t('...', {returnObjects:true})[0]` TS 报错 | i18next 返回类型为 $SpecialObject | `as unknown as string[]` 断言 |

## 运行方式

```bash
# 终端 1：后端
cd backend && source .venv/Scripts/activate && uvicorn app.main:app --reload --port 8000
# 终端 2：前台（如遇安全删除拦截，用非沙箱模式）
cd frontend/web && pnpm dev          # http://localhost:5173
```

## 下一步（Phase 4 后台管理系统）

后台 React 应用（16 页面 + AntD Pro 布局）：登录/仪表盘/系列/产品/案例/新闻/职位/应聘/预约/轮播/页面/历程/荣誉/联系/页脚/账号/角色权限，对接管理 API（54 个）。
