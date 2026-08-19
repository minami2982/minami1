# 栖木家居 API 接口文档

> 本文档由后端 `app.openapi()` 自动导出并人工整理，与代码实现保持一致。

> 基础路径：`/api` ｜ 在线 Swagger：`GET /docs`

## 通用说明

### 鉴权

- 管理/认证接口需在请求头携带 `Authorization: Bearer <access_token>`。

- 公开接口（前台读取）无需登录。

- 登录失败 5 次锁定 15 分钟（内存限流，生产建议换 Redis）。


### 统一错误响应

业务异常返回统一信封：

```json
{ "code": 40100, "message": "未登录或登录已过期", "detail": {} }
```

| HTTP | 业务码 | 含义 |
| --- | --- | --- |
| 400 | 40000 | 参数错误（bad_request） |
| 400 | 40001 | 业务规则拒绝（biz_reject） |
| 401 | 40100 | 未登录/令牌无效（默认） |
| 401 | 40101 | 用户名或密码错误 |
| 401 | 40102 | 账号已停用 |
| 403 | 40300 | 权限不足（角色不匹配） |
| 404 | 40400 | 资源不存在或已下线 |
| 409 | 40900 | 冲突（如编号重复） |
| 422 | 42200 | 文件校验失败（类型/大小） |
| 422 | - | 请求体校验错误（FastAPI：detail 为字段级错误数组） |
| 429 | 42900 | 登录失败过多，账号锁定 |


## 接口目录

- **system**：1 个接口
- **认证**：5 个接口
- **公开-分类与产品**：3 个接口
- **公开-招聘**：3 个接口
- **公开-新闻**：2 个接口
- **公开-案例**：2 个接口
- **公开-页面内容**：5 个接口
- **公开-预约**：1 个接口
- **公开-首页**：1 个接口
- **管理-产品**：4 个接口
- **管理-仪表盘**：1 个接口
- **管理-分类**：4 个接口
- **管理-应聘**：3 个接口
- **管理-新闻**：4 个接口
- **管理-案例**：4 个接口
- **管理-站点设置**：2 个接口
- **管理-职位**：4 个接口
- **管理-账号**：5 个接口
- **管理-轮播图**：4 个接口
- **管理-页面内容**：11 个接口
- **管理-预约**：2 个接口
- **文件上传**：2 个接口


## system

### `GET /api/health`

- **功能**：健康检查

- **鉴权**：公开

- **角色**：—

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 认证

### `GET /api/admin/me`

- **功能**：当前用户信息

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **响应 200**：Successful Response

  - 结构：`UserBrief`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `username` | string | 是 | — |
| `name` | any | 否 | — |
| `nickname` | any | 否 | — |
| `role` | string | 是 | — |
| `role_id` | integer | 是 | — |
| `department_id` | any | 否 | — |
| `position` | any | 否 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/roles`

- **功能**：角色列表（供账号管理下拉）

- **鉴权**：公开

- **角色**：无鉴权

- **响应 200**：Successful Response

  - 结构：`array<object>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/login`

- **功能**：登录（JWT）

- **鉴权**：公开

- **角色**：用户名 + 密码

- **请求体**（application/json）

  - 结构：`LoginRequest`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 是 | — |
| `password` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`TokenResponse`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `access_token` | string | 是 | — |
| `refresh_token` | string | 是 | — |
| `token_type` | string | 否 | — |
| `expires_in` | integer | 是 | — |
| `user` | UserBrief | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/logout`

- **功能**：登出（吊销当前 refresh token）

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **请求体**（application/json）

  - 结构：`RefreshRequest`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `refresh_token` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/refresh`

- **功能**：刷新令牌（轮换制）

- **鉴权**：刷新令牌

- **角色**：请求体 refresh_token（任意角色）

- **请求体**（application/json）

  - 结构：`RefreshRequest`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `refresh_token` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`TokenResponse`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `access_token` | string | 是 | — |
| `refresh_token` | string | 是 | — |
| `token_type` | string | 否 | — |
| `expires_in` | integer | 是 | — |
| `user` | UserBrief | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-分类与产品

### `GET /api/categories`

- **功能**：空间分类列表

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`array<PublicCategory>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/products`

- **功能**：产品列表

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |
| `category_id` | any | 否 | 按空间分类筛选 |
| `q` | any | 否 | 关键词搜索（中英文名/描述） |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_PublicProductListItem_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<PublicProductListItem> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/products/{pid}`

- **功能**：产品详情

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PublicProductDetail`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `name` | string | 是 | — |
| `category` | any | 是 | — |
| `series` | any | 是 | — |
| `product_no` | any | 是 | — |
| `cover_url` | any | 是 | — |
| `images` | any | 是 | — |
| `params` | any | 是 | — |
| `desc` | any | 是 | — |
| `is_top` | boolean | 是 | — |
| `related` | array<object> | 否 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-招聘

### `GET /api/jobs`

- **功能**：职位列表（社会/校园）

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |
| `type` | any | 否 | — |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_PublicJobListItem_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<PublicJobListItem> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/jobs/{jid}`

- **功能**：职位详情

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `jid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PublicJobDetail`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `title` | string | 是 | — |
| `dept` | any | 是 | — |
| `location` | any | 是 | — |
| `created_date` | string | 是 | — |
| `duty` | any | 是 | — |
| `req` | any | 是 | — |
| `img` | any | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/jobs/{jid}/apply`

- **功能**：投递简历（multipart，公开）

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `jid` | integer | 是 | — |

- **请求体**（multipart/form-data）

  - 结构：`Body_apply_job_api_jobs__jid__apply_post`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | — |
| `phone` | string | 是 | — |
| `email` | any | 否 | — |
| `message` | any | 否 | — |
| `source` | any | 否 | — |
| `resume` | any | 否 | pdf/doc/docx ≤10MB |

- **响应 201**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-新闻

### `GET /api/news`

- **功能**：新闻列表（双分类）

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |
| `cat` | any | 否 | company/industry |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_PublicNewsListItem_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<PublicNewsListItem> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/news/{nid}`

- **功能**：新闻详情

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `nid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PublicNewsDetail`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `category` | string | 是 | — |
| `title` | string | 是 | — |
| `cover_url` | any | 是 | — |
| `summary` | any | 是 | — |
| `publish_time` | any | 是 | — |
| `is_top` | boolean | 是 | — |
| `source` | any | 是 | — |
| `body` | any | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-案例

### `GET /api/cases`

- **功能**：案例列表

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_PublicCaseListItem_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<PublicCaseListItem> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/cases/{cid}`

- **功能**：案例详情

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PublicCaseDetail`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `title` | string | 是 | — |
| `img` | any | 是 | — |
| `cover` | string | 是 | — |
| `summary` | any | 是 | — |
| `cat` | any | 是 | — |
| `body` | any | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-页面内容

### `GET /api/banners`

- **功能**：首页轮播图

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`array<PublicBanner>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/honors`

- **功能**：荣誉资质列表

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`array<PublicHonor>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/milestones`

- **功能**：发展历程节点

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`array<PublicMilestone>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/pages/{key}`

- **功能**：页面板块（about/brand）

- **鉴权**：公开

- **角色**：—

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `key` | string | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`array<PublicBlock>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/settings`

- **功能**：站点设置键值（联系页/页脚数据源）

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-预约

### `POST /api/booking`

- **功能**：提交在线预约（公开）

- **鉴权**：公开

- **角色**：—

- **请求体**（application/json）

  - 结构：`BookingCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 是 | — |
| `phone` | string | 是 | — |
| `email` | any | 否 | — |
| `btype` | string | 是 | — |
| `expect_at` | any | 否 | — |
| `message` | any | 否 | — |
| `source` | any | 否 | — |

- **响应 201**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 公开-首页

### `GET /api/home`

- **功能**：首页聚合数据

- **鉴权**：公开

- **角色**：—

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `lang` | string | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-产品

### `DELETE /api/admin/products/{pid}`

- **功能**：删除产品（默认软下架；hard=true 物理删除+清图片）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/products`

- **功能**：产品列表（含全部状态）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `category_id` | any | 否 | — |
| `status` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_ProductOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<ProductOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/products`

- **功能**：新增产品

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`ProductCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `category_id` | integer | 是 | — |
| `series` | any | 否 | — |
| `product_no` | any | 否 | — |
| `name_zh` | string | 是 | — |
| `name_en` | any | 否 | — |
| `params` | any | 否 | — |
| `desc_zh` | any | 否 | — |
| `desc_en` | any | 否 | — |
| `cover_url` | any | 否 | — |
| `images` | any | 否 | — |
| `sort_order` | integer | 否 | — |
| `status` | string | 否 | — |
| `is_top` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`ProductOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `category_id` | integer | 是 | — |
| `series` | any | 是 | — |
| `product_no` | any | 是 | — |
| `name_zh` | string | 是 | — |
| `name_en` | any | 是 | — |
| `params` | any | 是 | — |
| `desc_zh` | any | 是 | — |
| `desc_en` | any | 是 | — |
| `cover_url` | any | 是 | — |
| `images` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_top` | boolean | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/products/{pid}`

- **功能**：编辑产品（图片整体替换）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`ProductUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `category_id` | any | 否 | — |
| `series` | any | 否 | — |
| `product_no` | any | 否 | — |
| `name_zh` | any | 否 | — |
| `name_en` | any | 否 | — |
| `params` | any | 否 | — |
| `desc_zh` | any | 否 | — |
| `desc_en` | any | 否 | — |
| `cover_url` | any | 否 | — |
| `images` | any | 否 | — |
| `sort_order` | any | 否 | — |
| `status` | any | 否 | — |
| `is_top` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`ProductOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `category_id` | integer | 是 | — |
| `series` | any | 是 | — |
| `product_no` | any | 是 | — |
| `name_zh` | string | 是 | — |
| `name_en` | any | 是 | — |
| `params` | any | 是 | — |
| `desc_zh` | any | 是 | — |
| `desc_en` | any | 是 | — |
| `cover_url` | any | 是 | — |
| `images` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_top` | boolean | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-仪表盘

### `GET /api/admin/dashboard`

- **功能**：仪表盘聚合

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **响应 200**：Successful Response

  - 结构：`DashboardOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stats` | DashboardStats | 是 | — |
| `recent_bookings` | array<object> | 否 | — |
| `recent_applicants` | array<object> | 否 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-分类

### `DELETE /api/admin/categories/{cid}`

- **功能**：删除分类（默认软下架；hard=true 物理删除）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/categories`

- **功能**：分类列表（含 offline）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_CategoryOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<CategoryOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/categories`

- **功能**：新增分类

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`CategoryCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name_zh` | string | 是 | — |
| `name_en` | any | 否 | — |
| `slug` | any | 否 | — |
| `cover` | string | 否 | — |
| `img` | any | 否 | — |
| `sort_order` | integer | 否 | — |
| `status` | string | 否 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`CategoryOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `name_zh` | string | 是 | — |
| `name_en` | any | 是 | — |
| `slug` | any | 是 | — |
| `cover` | string | 是 | — |
| `img` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/categories/{cid}`

- **功能**：编辑分类

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`CategoryUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name_zh` | any | 否 | — |
| `name_en` | any | 否 | — |
| `slug` | any | 否 | — |
| `cover` | any | 否 | — |
| `img` | any | 否 | — |
| `sort_order` | any | 否 | — |
| `status` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`CategoryOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `name_zh` | string | 是 | — |
| `name_en` | any | 是 | — |
| `slug` | any | 是 | — |
| `cover` | string | 是 | — |
| `img` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-应聘

### `GET /api/admin/applicants`

- **功能**：应聘列表

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `job_id` | any | 否 | — |
| `type` | any | 否 | — |
| `status` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_ApplicantOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<ApplicantOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/applicants/{aid}/resume`

- **功能**：下载简历（鉴权，HR 以上）

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `aid` | integer | 是 | — |

- **响应 200**：Successful Response

  - 结构：`any`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/applicants/{aid}/status`

- **功能**：标记应聘状态（pending/contacted/hired/rejected）

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `aid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`StatusUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `status` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-新闻

### `DELETE /api/admin/news/{nid}`

- **功能**：删除新闻（默认下线：is_published=false）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `nid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/news`

- **功能**：新闻列表

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `cat` | any | 否 | — |
| `is_published` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_NewsOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<NewsOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/news`

- **功能**：新增新闻（publish_time 可定时）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`NewsCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `category` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 否 | — |
| `cover_url` | any | 否 | — |
| `summary_zh` | any | 否 | — |
| `summary_en` | any | 否 | — |
| `body_zh` | any | 否 | — |
| `body_en` | any | 否 | — |
| `source` | any | 否 | — |
| `is_published` | boolean | 否 | — |
| `is_top` | boolean | 否 | — |
| `publish_time` | any | 否 | — |
| `end_time` | any | 否 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`NewsOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `category` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `cover_url` | any | 是 | — |
| `summary_zh` | any | 是 | — |
| `summary_en` | any | 是 | — |
| `body_zh` | any | 是 | — |
| `body_en` | any | 是 | — |
| `source` | any | 是 | — |
| `is_published` | boolean | 是 | — |
| `is_top` | boolean | 是 | — |
| `publish_time` | any | 是 | — |
| `end_time` | any | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/news/{nid}`

- **功能**：编辑新闻

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `nid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`NewsUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `category` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `cover_url` | any | 否 | — |
| `summary_zh` | any | 否 | — |
| `summary_en` | any | 否 | — |
| `body_zh` | any | 否 | — |
| `body_en` | any | 否 | — |
| `source` | any | 否 | — |
| `is_published` | any | 否 | — |
| `is_top` | any | 否 | — |
| `publish_time` | any | 否 | — |
| `end_time` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`NewsOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `category` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `cover_url` | any | 是 | — |
| `summary_zh` | any | 是 | — |
| `summary_en` | any | 是 | — |
| `body_zh` | any | 是 | — |
| `body_en` | any | 是 | — |
| `source` | any | 是 | — |
| `is_published` | boolean | 是 | — |
| `is_top` | boolean | 是 | — |
| `publish_time` | any | 是 | — |
| `end_time` | any | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-案例

### `DELETE /api/admin/cases/{cid}`

- **功能**：删除案例（默认软下架；hard=true 物理删除+清封面）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/cases`

- **功能**：案例列表

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `status` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_CaseOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<CaseOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/cases`

- **功能**：新增案例

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`CaseCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title_zh` | string | 是 | — |
| `title_en` | any | 否 | — |
| `cover` | string | 否 | — |
| `img` | any | 否 | — |
| `summary_zh` | any | 否 | — |
| `summary_en` | any | 否 | — |
| `body_zh` | any | 否 | — |
| `body_en` | any | 否 | — |
| `cat` | any | 否 | — |
| `sort_order` | integer | 否 | — |
| `status` | string | 否 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`CaseOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `cover` | string | 是 | — |
| `img` | any | 是 | — |
| `summary_zh` | any | 是 | — |
| `summary_en` | any | 是 | — |
| `body_zh` | any | 是 | — |
| `body_en` | any | 是 | — |
| `cat` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/cases/{cid}`

- **功能**：编辑案例

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`CaseUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `cover` | any | 否 | — |
| `img` | any | 否 | — |
| `summary_zh` | any | 否 | — |
| `summary_en` | any | 否 | — |
| `body_zh` | any | 否 | — |
| `body_en` | any | 否 | — |
| `cat` | any | 否 | — |
| `sort_order` | any | 否 | — |
| `status` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`CaseOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `cover` | string | 是 | — |
| `img` | any | 是 | — |
| `summary_zh` | any | 是 | — |
| `summary_en` | any | 是 | — |
| `body_zh` | any | 是 | — |
| `body_en` | any | 是 | — |
| `cat` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-站点设置

### `GET /api/admin/settings`

- **功能**：全部设置键值（双语）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **响应 200**：Successful Response

  - 结构：`array<object>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/settings`

- **功能**：批量更新设置

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`SettingsUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `settings` | array<SettingItem> | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-职位

### `DELETE /api/admin/jobs/{jid}`

- **功能**：删除职位（默认下线；hard=true 物理删除+清配图）

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `jid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/jobs`

- **功能**：职位列表

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `type` | any | 否 | — |
| `status` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_JobOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<JobOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/jobs`

- **功能**：新增职位

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **请求体**（application/json）

  - 结构：`JobCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 否 | — |
| `dept` | any | 否 | — |
| `location` | any | 否 | — |
| `duty_zh` | any | 否 | — |
| `duty_en` | any | 否 | — |
| `req_zh` | any | 否 | — |
| `req_en` | any | 否 | — |
| `img` | any | 否 | — |
| `status` | string | 否 | — |
| `sort_order` | integer | 否 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`JobOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `type` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `dept` | any | 是 | — |
| `location` | any | 是 | — |
| `duty_zh` | any | 是 | — |
| `duty_en` | any | 是 | — |
| `req_zh` | any | 是 | — |
| `req_en` | any | 是 | — |
| `img` | any | 是 | — |
| `status` | string | 是 | — |
| `sort_order` | integer | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/jobs/{jid}`

- **功能**：编辑职位

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `jid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`JobUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `dept` | any | 否 | — |
| `location` | any | 否 | — |
| `duty_zh` | any | 否 | — |
| `duty_en` | any | 否 | — |
| `req_zh` | any | 否 | — |
| `req_en` | any | 否 | — |
| `img` | any | 否 | — |
| `status` | any | 否 | — |
| `sort_order` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`JobOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `type` | string | 是 | — |
| `title_zh` | string | 是 | — |
| `title_en` | any | 是 | — |
| `dept` | any | 是 | — |
| `location` | any | 是 | — |
| `duty_zh` | any | 是 | — |
| `duty_en` | any | 是 | — |
| `req_zh` | any | 是 | — |
| `req_en` | any | 是 | — |
| `img` | any | 是 | — |
| `status` | string | 是 | — |
| `sort_order` | integer | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-账号

### `DELETE /api/admin/users/{uid}`

- **功能**：停用账号（is_activate=false，不物理删除）

- **鉴权**：Bearer JWT

- **角色**：SA

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uid` | integer | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/users`

- **功能**：账号列表

- **鉴权**：Bearer JWT

- **角色**：SA

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_AdminUserOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<AdminUserOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/users`

- **功能**：新增账号

- **鉴权**：Bearer JWT

- **角色**：SA

- **请求体**（application/json）

  - 结构：`AdminUserCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `username` | string | 是 | — |
| `password` | string | 是 | — |
| `name` | any | 否 | — |
| `nickname` | any | 否 | — |
| `phone` | any | 否 | — |
| `email` | any | 否 | — |
| `gender` | any | 否 | — |
| `position` | any | 否 | — |
| `department_id` | any | 否 | — |
| `role_id` | integer | 是 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`AdminUserOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `username` | string | 是 | — |
| `name` | any | 是 | — |
| `nickname` | any | 是 | — |
| `phone` | any | 是 | — |
| `email` | any | 是 | — |
| `gender` | any | 是 | — |
| `position` | any | 是 | — |
| `department_id` | any | 是 | — |
| `role_id` | integer | 是 | — |
| `role_name` | any | 否 | — |
| `department_name` | any | 否 | — |
| `is_activate` | boolean | 是 | — |
| `created_date` | string | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/users/{uid}`

- **功能**：编辑账号（角色/部门/启用态）

- **鉴权**：Bearer JWT

- **角色**：SA

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`AdminUserUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | any | 否 | — |
| `nickname` | any | 否 | — |
| `phone` | any | 否 | — |
| `email` | any | 否 | — |
| `gender` | any | 否 | — |
| `position` | any | 否 | — |
| `department_id` | any | 否 | — |
| `role_id` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`AdminUserOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `username` | string | 是 | — |
| `name` | any | 是 | — |
| `nickname` | any | 是 | — |
| `phone` | any | 是 | — |
| `email` | any | 是 | — |
| `gender` | any | 是 | — |
| `position` | any | 是 | — |
| `department_id` | any | 是 | — |
| `role_id` | integer | 是 | — |
| `role_name` | any | 否 | — |
| `department_name` | any | 否 | — |
| `is_activate` | boolean | 是 | — |
| `created_date` | string | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/users/{uid}/password`

- **功能**：重置密码（SA）

- **鉴权**：Bearer JWT

- **角色**：SA

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `uid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`PasswordReset`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `password` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-轮播图

### `DELETE /api/admin/banners/{bid}`

- **功能**：删除轮播图（默认下线 enabled=false）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `bid` | integer | 是 | — |

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hard` | boolean | 否 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/banners`

- **功能**：轮播图列表

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **响应 200**：Successful Response

  - 结构：`array<BannerOut>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/banners`

- **功能**：新增轮播图

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（application/json）

  - 结构：`BannerCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `image` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `sub_zh` | any | 否 | — |
| `sub_en` | any | 否 | — |
| `link` | any | 否 | — |
| `tone` | any | 否 | — |
| `sort_order` | integer | 否 | — |
| `status` | string | 否 | — |
| `enabled` | boolean | 否 | — |
| `is_activate` | boolean | 否 | — |

- **响应 201**：Successful Response

  - 结构：`BannerOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `image` | any | 是 | — |
| `title_zh` | any | 是 | — |
| `title_en` | any | 是 | — |
| `sub_zh` | any | 是 | — |
| `sub_en` | any | 是 | — |
| `link` | any | 是 | — |
| `tone` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `enabled` | boolean | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/banners/{bid}`

- **功能**：编辑轮播图

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `bid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`BannerUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `image` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `sub_zh` | any | 否 | — |
| `sub_en` | any | 否 | — |
| `link` | any | 否 | — |
| `tone` | any | 否 | — |
| `sort_order` | any | 否 | — |
| `status` | any | 否 | — |
| `enabled` | any | 否 | — |
| `is_activate` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`BannerOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `image` | any | 是 | — |
| `title_zh` | any | 是 | — |
| `title_en` | any | 是 | — |
| `sub_zh` | any | 是 | — |
| `sub_en` | any | 是 | — |
| `link` | any | 是 | — |
| `tone` | any | 是 | — |
| `sort_order` | integer | 是 | — |
| `status` | string | 是 | — |
| `enabled` | boolean | 是 | — |
| `is_activate` | boolean | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-页面内容

### `DELETE /api/admin/honors/{hid}`

- **功能**：删除荣誉（仅超级管理员）

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hid` | integer | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `DELETE /api/admin/milestones/{mid}`

- **功能**：删除历程节点（仅超级管理员）

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `mid` | integer | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/honors`

- **功能**：荣誉列表

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **响应 200**：Successful Response

  - 结构：`array<HonorOut>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/milestones`

- **功能**：历程节点列表

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **响应 200**：Successful Response

  - 结构：`array<MilestoneOut>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `GET /api/admin/pages/{key}`

- **功能**：页面板块列表（about/brand）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `key` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`array<BlockOut>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/honors`

- **功能**：新增荣誉

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **请求体**（application/json）

  - 结构：`HonorCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name_zh` | any | 否 | — |
| `name_en` | any | 否 | — |
| `image` | any | 否 | — |
| `year` | any | 否 | — |
| `sort_order` | integer | 否 | — |

- **响应 201**：Successful Response

  - 结构：`HonorOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `name_zh` | any | 是 | — |
| `name_en` | any | 是 | — |
| `image` | any | 是 | — |
| `year` | any | 是 | — |
| `sort_order` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/milestones`

- **功能**：新增历程节点

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **请求体**（application/json）

  - 结构：`MilestoneCreate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `year` | integer | 是 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `desc_zh` | any | 否 | — |
| `desc_en` | any | 否 | — |
| `img` | any | 否 | — |
| `sort_order` | integer | 否 | — |

- **响应 201**：Successful Response

  - 结构：`MilestoneOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `year` | integer | 是 | — |
| `title_zh` | any | 是 | — |
| `title_en` | any | 是 | — |
| `desc_zh` | any | 是 | — |
| `desc_en` | any | 是 | — |
| `img` | any | 是 | — |
| `sort_order` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/honors/{hid}`

- **功能**：编辑荣誉

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `hid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`HonorUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name_zh` | any | 否 | — |
| `name_en` | any | 否 | — |
| `image` | any | 否 | — |
| `year` | any | 否 | — |
| `sort_order` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`HonorOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `name_zh` | any | 是 | — |
| `name_en` | any | 是 | — |
| `image` | any | 是 | — |
| `year` | any | 是 | — |
| `sort_order` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/milestones/{mid}`

- **功能**：编辑历程节点

- **鉴权**：Bearer JWT

- **角色**：全部已登录

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `mid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`MilestoneUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `year` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `desc_zh` | any | 否 | — |
| `desc_en` | any | 否 | — |
| `img` | any | 否 | — |
| `sort_order` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`MilestoneOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `year` | integer | 是 | — |
| `title_zh` | any | 是 | — |
| `title_en` | any | 是 | — |
| `desc_zh` | any | 是 | — |
| `desc_en` | any | 是 | — |
| `img` | any | 是 | — |
| `sort_order` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/pages/{key}/blocks`

- **功能**：整页覆盖提交（板块数组）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `key` | string | 是 | — |

- **请求体**（application/json）

  - 结构：`array<BlockUpsert>`

- **响应 200**：Successful Response

  - 结构：`array<BlockOut>`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/pages/{key}/blocks/{block_key}`

- **功能**：更新单个板块

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `key` | string | 是 | — |
| `block_key` | string | 是 | — |

- **请求体**（application/json）

  - 结构：`BlockUpsert`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `block_key` | any | 否 | — |
| `title_zh` | any | 否 | — |
| `title_en` | any | 否 | — |
| `content_zh` | any | 否 | — |
| `content_en` | any | 否 | — |
| `image` | any | 否 | — |
| `sort_order` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`BlockOut`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | integer | 是 | — |
| `page` | string | 是 | — |
| `block_key` | string | 是 | — |
| `title_zh` | any | 是 | — |
| `title_en` | any | 是 | — |
| `content_zh` | any | 是 | — |
| `content_en` | any | 是 | — |
| `image` | any | 是 | — |
| `sort_order` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 管理-预约

### `GET /api/admin/bookings`

- **功能**：预约列表

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **查询参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `page` | integer | 否 | — |
| `page_size` | integer | 否 | — |
| `status` | any | 否 | — |
| `q` | any | 否 | — |

- **响应 200**：Successful Response

  - 结构：`PageResult_BookingOut_`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `items` | array<BookingOut> | 是 | — |
| `total` | integer | 是 | — |
| `page` | integer | 是 | — |
| `page_size` | integer | 是 | — |

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `PUT /api/admin/bookings/{bid}/status`

- **功能**：标记预约状态（pending/followed/converted/invalid）

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **路径参数**

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `bid` | integer | 是 | — |

- **请求体**（application/json）

  - 结构：`StatusUpdate`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `status` | string | 是 | — |

- **响应 200**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。



## 文件上传

### `POST /api/admin/upload/image`

- **功能**：上传图片（≤2MB，jpg/png/webp）

- **鉴权**：Bearer JWT

- **角色**：SA / ED

- **请求体**（multipart/form-data）

  - 结构：`Body_upload_image_api_admin_upload_image_post`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `file` | string | 是 | — |

- **响应 201**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。


### `POST /api/admin/upload/resume`

- **功能**：上传简历（≤10MB，pdf/doc/docx）

- **鉴权**：Bearer JWT

- **角色**：SA / HR

- **请求体**（multipart/form-data）

  - 结构：`Body_upload_resume_api_admin_upload_resume_post`

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `file` | string | 是 | — |

- **响应 201**：Successful Response

  - 结构：`object`

- **错误**：见上方「统一错误响应」；具体业务码以接口返回为准。

