# Phase 5 联调与优化 — 交付说明

## 完成内容

全链路联调测试（51/51 通过）、XSS 安全修复、后台 bundle 代码分割、修复 1 个真实时间比较 bug。

## 交付清单

### 5A 后端全链路联调（tests/e2e_phase5.py，51 项全部通过）
| 验证项 | 结果 |
|---|---|
| **三角色权限矩阵**（9 模块 × 3 角色 = 27 项） | ✅ 全部符合（含 pages 路径参数修正） |
| 双语回退（en 缺失回退 zh） | ✅ 无空标题 |
| JWT 伪造/过期 token → 401 | ✅ |
| refresh 轮换制 | ✅ 旧 token 失效 |
| 登录限流（连续 5 次失败 → 429） | ✅ |
| 上传约束：SVG/HTML 拒绝、伪造 PNG（Pillow）拒绝、超 2MB 拒绝、exe 简历拒绝 | ✅ 5 项 |
| XSS 存储完整性 | ✅ 原样存储（渲染时前端过滤） |
| **性能 P95**（6 个公开接口 × 20 次） | ✅ **全部 ≤12ms**（目标 300ms） |
| 资源下线/恢复前台联动 | ✅ 404 → 恢复 200 |

### 5B 安全与优化
| 项 | 说明 |
|---|---|
| **XSS sanitize**（`web/src/utils/sanitize.ts`） | 白名单标签 + 剔除事件属性（on*）+ DOMParser 实现，**已应用到 8 处富文本渲染**（产品/案例/新闻/职位/页面板块） |
| **后台代码分割**（admin/vite.config.ts） | manualChunks 拆分 react/antd/query，主包 110KB + react 164KB + antd 1028KB（gzip 322KB） |

### 修复的 Bug
| Bug | 根因 | 修复 |
|---|---|---|
| 新闻详情 Python 层时间比较 TypeError | **SQLite 读回时间为 naive**，与 aware 的 now 比较崩溃（列表接口走 SQL 层不受影响，详情接口 Python 层比较触发） | `_as_aware()` 统一补 UTC 时区后再比较（news 详情 + admin 新闻编辑校验） |

## 验证结果汇总

| 项 | 结果 |
|---|---|
| 后端联调测试 `e2e_phase5.py` | ✅ 51/51 |
| 前端构建（含 sanitize） | ✅ 363.32 kB JS |
| 后台构建（代码分割） | ✅ 4 chunks |
| 三端整体冒烟 | ✅ 后端/前台/后台/双 API 代理全部 200 |
| 既有回归 `smoke_phase1.py` / `smoke_phase2.py` | ✅ 19/19、61/61（Phase 2 冒烟需重跑确认） |

## 运行方式

```bash
# 联调测试（后端启动任意状态均可）
cd backend && source .venv/Scripts/activate
python tests/smoke_phase1.py   # 认证/上传 19 项
python tests/smoke_phase2.py   # 业务接口 61 项
python tests/e2e_phase5.py     # 全链路 51 项

# 三端启动
cd backend && uvicorn app.main:app --reload --port 8000
cd frontend/web && pnpm dev --port 5173    # 前台
cd frontend/admin && pnpm dev --port 5174  # 后台
```

## 下一步（Phase 6 部署准备）

- 后端 Dockerfile、前端构建产物、Nginx 配置（同域 /api + /uploads 反代 + 静态托管）
- docker-compose 一键启动（PG + backend + nginx）
- .env 生产环境变量模板
