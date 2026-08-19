# Phase 1 后端基础 — 交付说明

## 完成内容

16 表数据库模型、Alembic 正式迁移、幂等种子脚本、JWT 认证（含限流与刷新轮换）、文件上传（本地存储 + OSS 预留）、通用 Pydantic Schema 完成。

## 交付清单

### 1A 数据库层 ✅
| 项 | 说明 |
|---|---|
| ORM 模型 | 16 张表 3 文件：`models/content.py`（7 表）、`models/site.py`（5 表）、`models/rbac.py`（4 表） |
| 公共字段 | `AuditMixin`：id/is_activate/created_at(创建人)/created_date/updated_at(修改人)/updated_date |
| 跨方言主键 | `BigInt = BigInteger().with_variant(Integer, "sqlite")`（SQLite 必须 INTEGER 才能自增） |
| 外键行为 | product.category_id / applicant.job_id RESTRICT；admin_user.department_id/role_id RESTRICT；created_at/updated_at SET NULL；department.parent_id SET NULL |
| CHECK 约束 | product.status、news.category、job.type |
| SQLite 外键 | `PRAGMA foreign_keys=ON`（engine 事件） |
| Alembic | `migrations/versions/c1c0e87c1fd8_init_16_tables_schema.py`，已 `upgrade head` |
| 种子脚本 | `app/seed.py`：3 角色/4 部门/3 账号/30 设置/3 分类/4 产品/2 案例/5 新闻/4 职位/3 banner/4 历程/3 荣誉/3 板块；**幂等验证通过** |

### 1B 认证与安全 ✅
| 项 | 实现 |
|---|---|
| JWT | `core/security.py`：Access 2h + Refresh 7d + jti + type 区分；**直接使用 bcrypt 库**（规避 passlib 兼容问题） |
| 登录限流 | `core/rate_limit.py`：连续 5 次失败锁定 15 分钟（内存实现，42900） |
| 统一错误 | `core/errors.py`：BizError + 8 个错误码构造函数 + 全局 handler |
| 权限常量 | `core/permissions.py`：ROLE_MODULES + CONTENT_ROLES/HR_ROLES/ADMIN_ONLY |
| 依赖注入 | `api/deps.py`：get_current_user（校验启用态）+ require_role（以 role.name 判定） |
| 接口 | login / refresh（轮换制）/ logout（吊销 jti）/ me / roles |

### 1C 文件上传 ✅
| 项 | 实现 |
|---|---|
| 存储适配层 | `storage/base.py`：LocalStorage（save/delete/url）+ OSSStorage 预留 + 防路径穿越 |
| 图片上传 | `POST /api/admin/upload/image`：jpg/png/webp ≤2MB，MIME+扩展名+Pillow 三重校验 |
| 简历上传 | `POST /api/admin/upload/resume`：pdf/doc/docx ≤10MB，仅 HR/SA |
| 路径规则 | `uploads/{images|resumes}/{YYYYMMDD}/{uuid}.{ext}` |

### 1D Pydantic Schema（部分）
- 已完成：`common.py`（PageResult[T]/ORMModel/pick 双语回退）、`auth.py`（登录/令牌/用户）
- 业务模块 Schema 随 **Phase 2 各模块接口同步编写**（schema 与接口强绑定，避免脱节）

## 验证结果（tests/smoke_phase1.py）

```
✅ 通过 19 项 / 失败 0 项
- 登录成功/错误密码拒绝/角色返回
- 连续 5 次失败 → 429 锁定，锁定期间拒绝
- me 鉴权、无 token 401
- refresh 轮换（旧 token 失效）
- 上传 PNG 成功、SVG 拒绝、超 2MB 拒绝
- editor 传图 OK / hr 传图 403；hr 传简历 OK / editor 传简历 403
- 上传图片经 /uploads 静态访问 200
```

## 已注册路由（8 个）

```
/api/health
/api/admin/login /refresh /logout /me /roles
/api/admin/upload/image /resume
```

## 关键工程决策

1. **bcrypt 直用**：passlib 1.7.4 与 bcrypt 5.0 存在 `__about__` 兼容问题，`core/security.py` 直接封装 bcrypt hashpw/checkpw（cost=12）
2. **BigInt 变体**：SQLite 下 `BIGINT PRIMARY KEY` 不自增，必须 `Integer` 变体
3. **AuditMixin 继承 Base**：Mixin 必须继承 DeclarativeBase（`__abstract__=True`）才能注册模型
4. **relationship 显式 foreign_keys**：公共字段自引用 FK 造成多路径歧义，role/department/users 关系均显式声明
5. **refresh 吊销**：内存 dict 存 jti（登出/轮换时标记），生产可换 Redis

## 运行方式

```bash
cd backend && source .venv/Scripts/activate
alembic upgrade head        # 建表（已执行）
python -m app.seed          # 种子（已执行，幂等）
uvicorn app.main:app --reload --port 8000   # Swagger: /docs
```

## 下一步（Phase 2 后端业务接口）

2A 公开接口（/api/home、categories、products、cases、news、jobs、apply、booking、pages、milestones、honors、banners、settings）
→ 2B 管理接口（分类/产品/案例/新闻/职位/应聘/预约/页面/轮播/设置/账号/仪表盘，共 12 模块 CRUD）
→ 2C 关键业务逻辑（双语回退、软下架/硬删除、分类删除保护、图片联动清理、新闻时间窗、banner 三重可见）
