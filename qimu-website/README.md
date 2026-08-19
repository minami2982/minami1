# 栖木家居官网与后台管理系统

> 纯展示型企业官网 + 内容后台管理系统。中英双语，前后端分离。
> 本 README 为项目总说明；接口细节见 [`API.md`](./API.md)，需求与设计方案见 `../数据/`。

---

## 一、项目简介

栖木家居面向**访客/求职者**（前台官网）与**运营/HR/管理员**（后台 CMS）两类用户：

- **前台官网**：品牌展示、产品与案例、新闻动态、招聘投递、在线预约、联系我们，共 **15 个页面**，暖木风视觉。
- **后台管理**：内容 CRUD、账号与角色权限、仪表盘聚合，共 **16 个页面**，Ant Design Pro 风格。
- **后端 API**：FastAPI 提供 **54 条路径 / 73 个端点**，含公开读取、后台鉴权 CRUD、认证与文件上传。

数据规模：**16 张数据库表**，**3 个角色**（super_admin / editor / hr）。

---

## 二、技术栈

| 层 | 技术 | 版本 | 说明 |
| --- | --- | --- | --- |
| 后端框架 | FastAPI | 0.115+ | 异步、自动 OpenAPI（`/docs`） |
| ORM | SQLAlchemy | 2.0.x | 声明式 2.0 风格 |
| 校验/序列化 | Pydantic | 2.x | v2 语法 |
| 数据库 | PostgreSQL（生产）/ SQLite（开发） | PG 16 | 通过 `DATABASE_URL` 切换 |
| 迁移 | Alembic | 1.13+ | 版本化建表 |
| 鉴权 | python-jose + bcrypt | — | JWT Access(2h) + Refresh(7d 轮换) |
| 前台 | React 18 + Vite + Tailwind CSS | React18/TS5/Vite5 | 暖木风自研组件 |
| 后台 | React 18 + Vite + Ant Design 5 | AntD 5.x | Pro 风格 |
| 多语言 | react-i18next | 14.x | 静态文案 + 字段级双语 |
| 数据层 | TanStack Query + axios | 5.x / 1.x | 服务端状态缓存 |
| 包管理 | pnpm workspaces | 9.x | Monorepo 多包 |

---

## 三、功能概览

**前台（公开访问，无需登录）**
- 首页聚合（Hero 轮播 / 统计 / 精选入口）、产品中心（列表筛选+搜索+分页 / 详情含图集+参数+相关推荐）
- 案例（列表/详情）、新闻（双 Tab + 定时发布/过期下线）、招聘（双 Tab + 投递简历）
- 关于栖木 / 发展历程时间轴 / 品牌介绍荣誉墙 / 在线预约 / 联系我们 / 404

**后台（需登录，按角色过滤菜单）**
- 系列/产品/案例/新闻 CRUD（含多图、双语、软下架、定时发布）
- 职位管理 + 应聘查看/简历下载/状态、预约线索
- 首页轮播、页面内容、发展历程、荣誉、联系我们、页脚配置
- 管理员账号（角色分配/重置密码）、角色权限矩阵、仪表盘聚合

---

## 四、目录结构（Monorepo）

```
qimu-website/
├── backend/                     # FastAPI 后端
│   ├── app/
│   │   ├── main.py              # 应用入口（/api/health、CORS、异常、仅 /uploads/images 公开挂载）
│   │   ├── config.py            # 环境配置（pydantic-settings，读 .env）
│   │   ├── database.py          # SQLAlchemy engine / SessionLocal
│   │   ├── models/              # ORM 模型（16 张表）
│   │   ├── schemas/             # Pydantic 请求/响应模型
│   │   ├── api/
│   │   │   ├── deps.py          # 依赖注入（auth / role / db）
│   │   │   ├── public/          # 前台公开路由（无需登录）
│   │   │   └── admin/           # 后台管理路由（鉴权 + 角色）
│   │   ├── core/                # 安全 / 限流 / 权限 / 错误
│   │   ├── storage/             # 本地/OSS 存储适配层
│   │   └── seed.py              # 幂等种子数据（python -m app.seed）
│   ├── migrations/              # Alembic 迁移脚本（alembic.ini 的 script_location）
│   ├── tests/                   # 冒烟 + e2e 测试
│   ├── Dockerfile               # 后端镜像
│   └── .env.example             # 环境变量模板
├── frontend/
│   ├── web/                     # 前台官网（端口 5173）
│   ├── admin/                   # 后台管理（端口 5174）
│   └── shared/                  # 前后台共享：TS 类型 / 枚举 / API 路径常量
├── deploy/                      # Nginx 配置 + 前端构建镜像
│   ├── nginx.conf               # 同域反代 /api、/uploads + 双 SPA fallback
│   └── Dockerfile.nginx         # pnpm workspace 多阶段构建
├── docker-compose.yml           # 一键启动（postgres + backend + nginx）
├── API.md                       # 全套 API 接口文档（本文档配套）
└── README.md                    # 本文件
```

---

## 五、本地开发

### 5.1 后端（Python 3.12+）

```bash
cd backend
python -m venv .venv
# Windows 激活：.venv\Scripts\activate
# macOS/Linux 激活：source .venv/bin/activate
pip install -r requirements.txt

# 1) 建表（Alembic 迁移，幂等可重复执行）
alembic upgrade head

# 2) 写入种子数据（角色/部门/账号/分类/产品/案例/新闻/职位/banner/设置，幂等）
python -m app.seed

# 3) 启动开发服务（热重载）
uvicorn app.main:app --reload --port 8000
# Swagger 文档：http://localhost:8000/docs
```

### 5.2 前端（Node 20+ / pnpm）

```bash
# 根目录安装全部 workspaces 依赖
pnpm install

pnpm dev:web                # 前台官网 → http://localhost:5173
pnpm dev:admin              # 后台管理 → http://localhost:5174
pnpm build                  # 全量生产构建（web + admin）
pnpm build:web              # 仅构建前台
pnpm build:admin            # 仅构建后台
```

> 说明：前端 dev server 通过代理把 `/api` 转发到后端 8000 端口；生产环境由 Nginx 统一反代。

---

## 六、环境变量

复制 `.env.example` 为 `.env`（**仓库根目录 `qimu-website/`**，与 `docker-compose.yml` 同级；`.env` 禁止入库）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DEBUG` | `true` | 调试模式（生产设为 `false`） |
| `DATABASE_URL` | `sqlite:///./app.db` | 数据库连接；生产由 compose 用 `POSTGRES_*` 变量拼接，无需手填 |
| `SECRET_KEY` | `please-change-me-64-characters-random-string` | JWT 签名密钥。**生产必须替换为随机强密钥**：`openssl rand -hex 32`。三重防线：① compose 用 `${SECRET_KEY:?}` 强校验，未设置直接报错退出；② 后端 `DEBUG=false` 时拒绝任何弱密钥（示例值/过短 <32 字节）启动；③ `.env` 禁止入库 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `120` | Access Token 有效期（分钟） |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh Token 有效期（天，轮换制） |
| `UPLOAD_DIR` | `uploads` | 本地上传根目录（仅 `/uploads/images` 子目录公开挂载，简历经鉴权端点下载） |
| `STORAGE_BACKEND` | `local` | 存储后端：`local` / `oss` / `s3`（本期默认 local，预留 OSS 适配） |
| `PUBLIC_ORIGIN` | `http://localhost` | 对外可访问域名/IP，用于 CORS 来源校验（生产填真实域名） |

---

## 七、数据库与种子数据

- **建表**：通过 Alembic 迁移保证可重复、可回滚（`alembic upgrade head` / `alembic downgrade -1`）。
- **种子**：`python -m app.seed` 写入演示数据，已做幂等判断，可反复执行。
- **开发库**：默认 SQLite（`app.db`），零配置即可跑通；生产切换到 PostgreSQL 无需改业务代码。

---

## 八、生产部署（Docker）

仓库已提供容器化配置，可一键启动三件套（PostgreSQL + 后端 + Nginx）：

```bash
# 1) 准备环境变量（生产务必修改 SECRET_KEY 与 POSTGRES_PASSWORD）
cp .env.example .env
# 编辑 .env：SECRET_KEY=随机强密钥（openssl rand -hex 32）、POSTGRES_PASSWORD=强密码
#   （DATABASE_URL 由 compose 用 POSTGRES_* 变量自动拼接，无需手填）

# 2) 在仓库根目录启动（docker-compose.yml 位于 qimu-website/ 根）
docker compose up -d --build
```

部署要点：
- **Nginx**（`deploy/nginx.conf`）：同域反代 `/api` 与 `/uploads/images`，并对前台 `/` 与后台 `/admin/` 做 SPA history fallback。
- **后端镜像**（`backend/Dockerfile`）：基于 Python slim，安装依赖后 `uvicorn app.main:app`（默认单 worker，见下方注意）。
- **前端镜像**（`deploy/Dockerfile.nginx`）：pnpm workspace 多阶段构建，输出静态文件由 Nginx 托管。
- **数据库迁移已自动执行**：后端容器启动命令内置 `alembic upgrade head`；首次部署仅需写入种子：
  `docker compose exec backend python -m app.seed`。

> 注意：登录限流与 Refresh 吊销当前为**内存实现**，多实例/多 worker 部署会失效（锁定阈值翻倍、登出后 refresh 仍可在另一 worker 换发），须迁 Redis；同理 `docker-compose` 单副本下后端默认 `--workers 1`。OSS/S3 存储本期为预留适配层。

---

## 九、角色与权限

| 角色 | 标识 | 可访问模块 |
| --- | --- | --- |
| 超级管理员 | `super_admin` | 全部后台模块 + 管理员账号/角色权限 |
| 内容编辑 | `editor` | 分类/产品/案例/新闻/轮播/页面内容/站点设置/发展历程/荣誉 |
| 人事 | `hr` | 职位/应聘/预约 + 简历上传 |

- 路由守卫双层：登录态校验 + 模块权限校验（`require_role`）。
- 越权请求后端返回 `403 / 40300`。

---

## 十、双语策略

- **字段级双语**：数据库字段以 `_zh` / `_en` 后缀存储；服务端按请求 `?lang=zh|en` 回退（缺失时回退主语言，避免空白）。
- **前端文案**：`react-i18next` 静态字典 + `localStorage` 持久化语言选择（本期不做 `/en/` 路径前缀，因不做 SEO）。
- **富文本**：后台使用 TipTap 编辑，渲染侧经白名单 `sanitize` 防 XSS。

---

## 十一、演示账号（种子数据）

| 账号 | 密码 | 角色 |
| --- | --- | --- |
| admin | admin123 | super_admin |
| editor | editor123 | editor |
| hr | hr123 | hr |

---

## 十二、API 与文档

- **在线 Swagger**：`GET /docs`（后端运行时）
- **全套接口文档**：[`API.md`](./API.md) —— 含分组目录、鉴权/角色、路径与查询参数、请求体字段、响应结构、统一错误码
- **实施方案**：`栖木家居_开发实施方案.md`（Phase 0–6 任务分解）
- **需求与设计**：`../数据/` 下 PRD / UIUX 规范 / 开发技术文档 / 数据库设计文档 / 高保真原型

---

## 十三、开发备注（约定与踩坑）

- **代码注释规范**：编写代码时先备注代码段功能，再为关键逻辑加中文解释，便于人工审核。
- **删除语义**：默认软下架；物理删除仅 `super_admin` 且带 `?hard=true`，并联动清理图片文件。
- **新闻发布**：`is_published` + `publish_time` + `end_time`，由 SQL 时间窗过滤，无需 cron。
- **Windows 文件句柄**：上传接口 `finally` 中显式 `file.file.close()`，避免删除被占用文件失败。
- **SQLite 时区**：读回时间可能为 naive，比较前需补 UTC 时区（`_as_aware`）。
- **测试**：`backend/tests/` 含冒烟（Phase1/2）与 e2e（Phase5）脚本，可重复运行。
