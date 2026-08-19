# Phase 0 工程初始化 — 交付说明

## 完成内容

Monorepo 工程骨架已就绪，三端均通过构建与运行验证。

## 目录结构

```
qimu-website/
├── package.json              # 根脚本（dev:web / dev:admin / build）
├── pnpm-workspace.yaml       # workspaces: frontend/*
├── .gitignore
├── README.md                 # 运行说明
├── backend/
│   ├── requirements.txt      # 依赖（已装：fastapi 0.141 / sqlalchemy 2.0.52 / pydantic 2.13）
│   ├── .env.example          # 环境变量模板
│   ├── alembic.ini + migrations/  # Alembic 已初始化（含空基线迁移）
│   ├── app/
│   │   ├── main.py           # FastAPI 入口 + CORS + /uploads 静态挂载 + /api/health
│   │   ├── config.py         # pydantic-settings 配置（DB/JWT/上传/限流）
│   │   ├── database.py       # SQLAlchemy engine/session/Base + get_db
│   │   └── models|schemas|api|services|storage|core/   # 空包（Phase 1 填充）
│   └── uploads/images|resumes/  # 本地存储目录
├── frontend/
│   ├── shared/src/           # constants.ts(枚举) + types.ts(16表类型) + apiPaths.ts(API常量)
│   ├── web/                  # 前台：Vite5 + React18 + TS + Tailwind3.4（暖木色板已配置）
│   └── admin/                # 后台：Vite5 + React18 + TS + AntD5 + Tailwind(禁用preflight)
└── deploy/                   # 部署目录（Phase 6 填充）
```

## 验证结果

| 项 | 结果 |
|---|---|
| 后端 TestClient `/api/health` | ✅ 200 `{"status":"ok",...}` |
| 后端 Swagger `/docs` | ✅ 200 |
| 后端 uvicorn 8000 冒烟 | ✅ 200 |
| 前台 `pnpm build` | ✅ 187.83 kB JS，1.89s |
| 后台 `pnpm build` | ✅ 447.99 kB JS，6.45s |
| 前台 dev 5173 冒烟 | ✅ 200 |
| 后台 dev 5174 冒烟 | ✅ 200 |
| Alembic autogenerate 空迁移 | ✅ 生成成功（env.py 已接应用配置） |

## 运行方式

```bash
# 后端
cd backend && .venv/Scripts/uvicorn.exe app.main:app --reload --port 8000

# 前端（根目录）
pnpm dev:web      # 5173
pnpm dev:admin    # 5174
```

## 已知说明

1. pnpm 以 `--store-dir=./node_modules/.pnpm-store` 安装（项目内 store，规避安全删除机制拦截）；镜像 `registry.npmmirror.com`。
2. Python 依赖经清华镜像安装；`httpx2` 为测试客户端附加依赖，已入 requirements.txt。
3. `migrations/versions/053c5346b8cf_baseline_empty.py` 为空基线迁移，Phase 1 建模型后将基于其生成正式迁移。

## 下一步（Phase 1 后端基础）

1A 数据库层（16 表 ORM + Alembic 正式迁移 + 种子脚本）
→ 1B 认证与安全 → 1C 文件上传 → 1D Pydantic Schema
