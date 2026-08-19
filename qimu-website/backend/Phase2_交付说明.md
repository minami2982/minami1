# Phase 2 后端业务接口 — 交付说明

## 完成内容

全部业务 API 完成：**54 个路由**（13 组公开接口 + 12 模块管理接口），冒烟测试 **61/61 通过**。

## 交付清单

### 2A 公开接口（前台读取，无需登录）
| 接口 | 说明 |
|---|---|
| `GET /api/home` | 首页聚合：banners/stats/advantages/categories/cases/news/settings 一次返回 |
| `GET /api/categories` | 空间分类（online + is_activate） |
| `GET /api/products` `/:id` | 列表（分类筛选/关键词搜索/分页/置顶排序）+ 详情（图集/参数/相关推荐同系列） |
| `GET /api/cases` `/:id` | 案例列表/详情 |
| `GET /api/news` `/:id` | 新闻双分类 + **时间窗过滤**（定时发布/过期下线）+ 详情同样校验 |
| `GET /api/jobs` `/:id` | 职位列表（social/campus）/详情 |
| `POST /api/jobs/:id/apply` | 投递简历（multipart，pdf/doc/docx ≤10MB） |
| `POST /api/booking` | 在线预约（写 booking，pending） |
| `GET /api/pages/:key` `milestones` `honors` `banners` `settings` | 页面板块/历程/荣誉/轮播（三重可见）/设置 |

### 2B 管理接口（12 模块，需鉴权 + 角色）
| 模块 | 能力 |
|---|---|
| 分类 CRUD | 双语、slug 唯一、**软下架/硬删除保护**（有产品拒绝） |
| 产品 CRUD | 双语、编号唯一（409）、**多图 ≤9 张**、编辑**图片整体替换+物理清理**、硬删清图 |
| 案例 CRUD | 封面上传、上下线、硬删保护 |
| 新闻 CRUD | 双分类、**定时发布/过期下线**、end_time ≥ publish_time 校验 |
| 职位 CRUD | social/campus、职位配图、recruiting/offline（SA/HR） |
| 应聘管理 | 列表（按职位/类型/状态筛选）、状态 4 态、**简历鉴权下载**（SA/HR） |
| 预约管理 | 列表、状态 4 态（SA/HR） |
| 页面内容 | about/brand 板块（单板块/整页覆盖）、发展历程 CRUD（节点配图）、荣誉 CRUD（图片墙） |
| 轮播图 CRUD | 图片替换清理、下线 enabled=false、三重可见 |
| 站点设置 | 批量更新（键值双语） |
| 账号管理 | CRUD + 重置密码 + **保护**（不能停用自己/不能降级最后一个 SA/用户名唯一） |
| 仪表盘 | 7 项统计 + 近 7 天更新 + 最近预约/应聘 |

### 2C 关键业务逻辑
- ✅ 双语回退（`schemas/common.py pick()`：en 缺失回退 zh，前台无空白）
- ✅ 软下架/硬删除（默认软下架；hard=true 仅 SA）
- ✅ 分类删除保护（有产品 → 40001 拒绝）
- ✅ 产品图片联动清理（编辑替换对比删除 + 硬删全清）
- ✅ 新闻时间窗（SQL 层过滤，无 cron）
- ✅ banner 三重可见（status + enabled + is_activate）

## 验证结果（tests/smoke_phase2.py，61/61 ✅）

- 公开接口 12 项 + 首页聚合
- 双语：en 有值切换 / en 缺失回退 zh
- 新闻时间窗：定时（明天发布）新闻前台不可见
- CRUD：分类软删→前台不可见→恢复；产品编号冲突 409；多图上传→编辑替换→**旧图物理文件删除**；产品软删→前台 404；分类硬删保护
- 应聘/预约全流程：投递→列表→简历下载（含 403 越权）→状态标记
- 权限矩阵 10 项：editor/hr 越权全部 403
- 账号：新增/重复 409/重置密码/登录/停用/停用后拒绝/不能停用自己
- 页面/轮播/设置/仪表盘：更新→前台即时生效

## 踩坑修复记录

| 问题 | 根因 | 修复 |
|---|---|---|
| 产品图片替换后旧文件未删 | **Windows 下 UploadFile 句柄未释放 → unlink 被占用文件失败**（TestClient 请求多时复现） | 上传接口 finally 显式 `file.file.close()`；storage.delete 失败记录日志不再静默 |

## 路由统计

54 个路由：认证 5 + 上传 2 + 公开 17 + 管理 30。

## 运行方式

```bash
cd backend && source .venv/Scripts/activate
python tests/smoke_phase2.py     # 61 项冒烟（可重复运行）
uvicorn app.main:app --reload --port 8000
```

## 下一步（Phase 3 前台官网 + Phase 4 后台管理，可并行）

- Phase 3：前台 React 应用（15 页 + 全局组件，Tailwind 暖木风）→ 对接上述公开 API
- Phase 4：后台 React 应用（16 页 + AntD 组件）→ 对接上述管理 API
