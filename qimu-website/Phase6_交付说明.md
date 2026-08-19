# Phase 6 部署准备 — 交付说明

## 完成内容

Docker 部署全套（后端镜像 / 前端构建+Nginx 镜像 / compose 编排 / 生产环境变量模板）+ 生产配置验证。

## 交付清单

| 文件 | 说明 |
|---|---|
| `backend/Dockerfile` | Python 3.12 slim，启动时自动 `alembic upgrade head` + uvicorn 2 workers |
| `backend/.dockerignore` | 排除 venv/tests/本地库/上传目录 |
| `deploy/nginx.conf` | 同域托管：`/api/` `/uploads/` 反代后端 + `/admin/` 后台 SPA + `/` 前台 SPA（双 SPA fallback） |
| `deploy/Dockerfile.nginx` | 多阶段：pnpm workspace 构建 web+admin → nginx:1.27-alpine |
| `docker-compose.yml` | postgres:16 + backend + nginx 一键编排（健康检查/依赖顺序/volume） |
| `.env.example` | 生产变量模板（DB 账号/JWT 密钥/端口） |
| `requirements.txt` | 修正：移除未使用的 passlib、补 `psycopg[binary]`（PG 驱动） |

## 架构

```
                        ┌─────────────┐
 用户浏览器 ──:80──────▶ │   nginx     │
                        │  / → 前台SPA │
                        │  /admin→后台 │
                        │  /api 反代   │
                        └──────┬──────┘
                               │ :8000
                        ┌──────▼──────┐      ┌──────────────┐
                        │   backend   │─────▶│  postgres:16 │
                        │ (2 workers) │      └──────────────┘
                        └──────┬──────┘
                               │ /app/uploads (volume)
                        ┌──────▼──────┐
                        │  uploads    │
                        └─────────────┘
```

## 部署步骤

### 方式一：Docker Compose（推荐）
```bash
cd qimu-website
cp .env.example .env          # 修改 SECRET_KEY 为强随机串（openssl rand -hex 32）
docker compose up -d --build
# 访问 http://<服务器IP> （前台）、http://<服务器IP>/admin （后台）
# 首次无种子数据：docker compose exec backend python -m app.seed
```

### 方式二：手动部署（无 Docker）
```bash
# 1. 后端
cd backend
python -m venv .venv && source .venv/Scripts/activate  # Linux: .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql+psycopg://qimu:密码@127.0.0.1:5432/qimu
export SECRET_KEY=$(openssl rand -hex 32)
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2

# 2. 前端构建
cd ../frontend && pnpm install && pnpm -r build
# web/dist → /var/www/qimu/web；admin/dist → /var/www/qimu/admin

# 3. Nginx：复制 deploy/nginx.conf，将静态根与 upstream 改为实际路径后加载
```

## 环境变量说明

| 变量 | 默认（开发） | 生产建议 |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./app.db` | `postgresql+psycopg://...`（compose 自动注入） |
| `SECRET_KEY` | 开发占位 | 必改：`openssl rand -hex 32` |
| `DEBUG` | `true` | `false` |
| `CORS_ORIGINS` | 5173/5174 | `["http://你的域名"]`（同域部署可保持默认） |
| `UPLOAD_DIR` | `uploads` | compose 挂载 volume |

## 生产注意事项（依据技术文档 §9）

1. **登录限流/refresh 吊销为内存实现**：单实例可用；多实例/重启会重置，生产可替换 Redis（`core/rate_limit.py`、`api/admin/auth.py` 已抽象接口）
2. **对象存储**：`STORAGE_BACKEND=oss` 预留，图片量大后切换（`storage/base.py` OSSStorage 占位）
3. **JWT 密钥**：必须通过环境变量覆盖，禁止使用默认值
4. **静态文件缓存**：nginx 已对 `/uploads` 设 30d 缓存头
5. **上传限制**：nginx `client_max_body_size 14m` + 后端双重校验（2MB 图 / 10MB 简历）

## 验证结果

| 项 | 结果 |
|---|---|
| 生产模式启动（DEBUG=false + SECRET_KEY 覆盖） | ✅ 健康检查 200、登录 200 |
| PG URL 解析 + Product DDL 在 PG dialect 编译 | ✅ |
| psycopg3 安装 | ✅ 3.3.4 |
| Docker 实际构建 | ⚠️ 本机无 docker，配置为静态审查交付（Dockerfile/compose/nginx 语法已人工核对） |

## 说明

- `httpx2` 是 starlette TestClient 的实际依赖（starlette 1.6 内部 `import httpx2 as httpx`），非笔误，保留
- 种子数据脚本 `python -m app.seed` 幂等，生产可安全重复执行
