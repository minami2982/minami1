# 【功能备注】本脚本将 FastAPI 导出的 openapi.json 转换为人工可读的中文 API 文档（qimu-website/API.md）。
# 目的：保证 API 文档与实际代码完全一致，避免手工罗列出错；输出含分组目录、鉴权/角色、参数表、请求体、响应示例、错误码。

import json
from pathlib import Path

# 【功能备注】定位后端目录与产物路径：openapi.json 为输入，API.md 为输出。
BACKEND = Path(__file__).resolve().parent
OPENAPI = BACKEND / "openapi.json"
OUT = BACKEND.parent / "API.md"  # 输出到 qimu-website/ 根目录

# 【功能备注】直接从 FastAPI 应用导出 OpenAPI，避免依赖手工维护的 JSON，保证文档与代码一致。
import sys
sys.path.insert(0, str(BACKEND))  # 将 backend 加入 sys.path，使 `import app` 可用
from app.main import app
spec = app.openapi()
# 同时落盘 openapi.json 作为备份与 Swagger 同源产物
OPENAPI.write_text(json.dumps(spec, ensure_ascii=False, indent=2), encoding="utf-8")
paths = spec.get("paths", {})
components = spec.get("components", {})
schemas = components.get("schemas", {})


# 【功能备注】$ref 解析：把 "#/components/schemas/Xxx" 还原为组件内的 schema 定义。
def resolve(ref: str) -> dict:
    name = ref.split("/")[-1]
    return schemas.get(name, {})


# 【功能备注】把单个 schema 渲染为类型字符串；处理 $ref / array / 基础类型，并附带 enum 取值。
def type_str(schema: dict) -> str:
    if "$ref" in schema:
        return schema["$ref"].split("/")[-1]
    t = schema.get("type")
    if t == "array":
        # 数组：展示为 array<元素类型>
        return "array<" + type_str(schema.get("items", {})) + ">"
    if t == "object":
        return "object"
    s = t or "any"
    # 枚举值直接内联展示，便于审核字段可取值
    if "enum" in schema:
        s += "（" + " | ".join(str(e) for e in schema["enum"]) + "）"
    return s


# 【功能备注】展开 object schema 的字段列表，返回 [(字段名, 类型, 是否必填, 说明)]，仅展开一层（嵌套对象只显示类型）。
def fields_of(schema: dict):
    if "$ref" in schema:
        schema = resolve(schema["$ref"])
    props = schema.get("properties", {})
    required = set(schema.get("required", []))
    rows = []
    for name, sub in props.items():
        rows.append((name, type_str(sub), name in required, sub.get("description", "")))
    return rows


# 【功能备注】根据路径前缀 + OpenAPI 是否声明 security，推导"鉴权方式"与"所需角色"。
# 角色常量：SA=super_admin, ED=editor, HR=hr；公开接口无需登录。
def auth_role(path: str, has_security: bool):
    special = {
        "/api/admin/login": ("公开", "用户名 + 密码"),
        "/api/admin/refresh": ("刷新令牌", "请求体 refresh_token（任意角色）"),
        "/api/admin/logout": ("Bearer JWT", "全部已登录"),
        "/api/admin/me": ("Bearer JWT", "全部已登录"),
        "/api/admin/roles": ("公开", "无鉴权"),
    }
    if path in special:
        return special[path]
    if not has_security:
        return ("公开", "—")
    if path.startswith("/api/admin/dashboard"):
        return ("Bearer JWT", "全部已登录")
    if path.startswith("/api/admin/upload/image"):
        return ("Bearer JWT", "SA / ED")
    if path.startswith("/api/admin/upload/resume"):
        return ("Bearer JWT", "SA / HR")
    if path.startswith("/api/admin/users"):
        return ("Bearer JWT", "SA")
    if path.startswith((
        "/api/admin/categories", "/api/admin/cases", "/api/admin/news",
        "/api/admin/products", "/api/admin/banners", "/api/admin/settings", "/api/admin/pages",
    )):
        return ("Bearer JWT", "SA / ED")
    if path.startswith(("/api/admin/applicants", "/api/admin/bookings", "/api/admin/jobs")):
        return ("Bearer JWT", "SA / HR")
    return ("Bearer JWT", "全部已登录")


# 【功能备注】标签排序：系统/认证在前，公开接口居中，管理接口在后，便于阅读顺序。
def tag_order(tag: str):
    if tag == "system":
        return (0, "系统")
    if tag == "认证":
        return (1, tag)
    if tag.startswith("公开"):
        return (2, tag)
    if tag.startswith("管理"):
        return (3, tag)
    if tag == "文件上传":
        return (4, tag)
    return (5, tag)


# 【功能备注】生成字段表格（Markdown），无字段时返回提示文案。
def field_table(rows):
    if not rows:
        return "_无_"
    head = "| 字段 | 类型 | 必填 | 说明 |\n| --- | --- | --- | --- |"
    lines = [head]
    for name, t, req, desc in rows:
        lines.append(f"| `{name}` | {t} | {'是' if req else '否'} | {desc or '—'} |")
    return "\n".join(lines)


# 【功能备注】收集所有端点，按 tag 分组，组内按 method+path 排序。
groups = {}
for path, methods in paths.items():
    for method, op in methods.items():
        if method not in ("get", "post", "put", "delete"):
            continue
        tag = (op.get("tags") or ["其他"])[0]
        groups.setdefault(tag, []).append((method.upper(), path, op))

# 【功能备注】按既定顺序生成文档正文。
out = []
out.append("# 栖木家居 API 接口文档\n")
out.append("> 本文档由后端 `app.openapi()` 自动导出并人工整理，与代码实现保持一致。\n")
out.append("> 基础路径：`/api` ｜ 在线 Swagger：`GET /docs`\n")

# 通用说明
out.append("## 通用说明\n")
out.append("### 鉴权\n")
out.append("- 管理/认证接口需在请求头携带 `Authorization: Bearer <access_token>`。\n")
out.append("- 公开接口（前台读取）无需登录。\n")
out.append("- 登录失败 5 次锁定 15 分钟（内存限流，生产建议换 Redis）。\n")
out.append("\n### 统一错误响应\n")
out.append("业务异常返回统一信封：\n")
out.append("```json\n{ \"code\": 40100, \"message\": \"未登录或登录已过期\", \"detail\": {} }\n```\n")
# 【功能备注】错误码表必须连续成块（行之间不能有空行），否则 Markdown 会拆散表格。
error_rows = [
    "| HTTP | 业务码 | 含义 |",
    "| --- | --- | --- |",
    "| 400 | 40000 | 参数错误（bad_request） |",
    "| 400 | 40001 | 业务规则拒绝（biz_reject） |",
    "| 401 | 40100 | 未登录/令牌无效（默认） |",
    "| 401 | 40101 | 用户名或密码错误 |",
    "| 401 | 40102 | 账号已停用 |",
    "| 403 | 40300 | 权限不足（角色不匹配） |",
    "| 404 | 40400 | 资源不存在或已下线 |",
    "| 409 | 40900 | 冲突（如编号重复） |",
    "| 422 | 42200 | 文件校验失败（类型/大小） |",
    "| 422 | - | 请求体校验错误（FastAPI：detail 为字段级错误数组） |",
    "| 429 | 42900 | 登录失败过多，账号锁定 |",
]
out.append("\n".join(error_rows) + "\n")

# 目录
out.append("\n## 接口目录\n")
for tag in sorted(groups, key=tag_order):
    anchor = "#" + tag.replace(" ", "-")
    out.append(f"- **{tag}**：{len(groups[tag])} 个接口")
out.append("")

# 各分组详情
for tag in sorted(groups, key=tag_order):
    out.append(f"\n## {tag}\n")
    for method, path, op in sorted(groups[tag], key=lambda x: (x[0], x[1])):
        auth, role = auth_role(path, bool(op.get("security")))
        out.append(f"### `{method} {path}`\n")
        out.append(f"- **功能**：{op.get('summary', '')}\n")
        out.append(f"- **鉴权**：{auth}\n")
        out.append(f"- **角色**：{role}\n")

        # 路径参数与查询参数
        params = op.get("parameters", [])
        path_params = [p for p in params if p.get("in") == "path"]
        query_params = [p for p in params if p.get("in") == "query"]
        if path_params:
            out.append("- **路径参数**\n")
            out.append(field_table([(p["name"], type_str(p.get("schema", {})), p.get("required", False), p.get("description", "")) for p in path_params]) + "\n")
        if query_params:
            out.append("- **查询参数**\n")
            out.append(field_table([(p["name"], type_str(p.get("schema", {})), p.get("required", False), p.get("description", "")) for p in query_params]) + "\n")

        # 请求体：遍历实际 content 类型（application/json / multipart/form-data 等），
        # 不可硬编码 application/json，否则上传接口（multipart/form-data）的 file 字段会丢失。
        rb = op.get("requestBody")
        if rb:
            content = rb.get("content", {})
            for ctype, cbody in content.items():
                js = cbody.get("schema", {})
                out.append(f"- **请求体**（{ctype}）\n")
                out.append(f"  - 结构：`{type_str(js)}`\n")
                rows = fields_of(js)
                if rows:
                    out.append(field_table(rows) + "\n")

        # 响应（仅列 2xx 成功响应 + 通用错误提示）
        resp = op.get("responses", {})
        ok = next((k for k in resp if k.startswith("2")), None)
        if ok:
            rj = resp[ok].get("content", {}).get("application/json", {}).get("schema", {})
            desc = resp[ok].get("description", "")
            out.append(f"- **响应 {ok}**：{desc}\n")
            out.append(f"  - 结构：`{type_str(rj)}`\n")
            rows = fields_of(rj)
            if rows:
                out.append(field_table(rows) + "\n")
        out.append("- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。\n")
        out.append("")

OUT.write_text("\n".join(out), encoding="utf-8")
print("已生成", OUT, "字符数", len("\n".join(out)))
