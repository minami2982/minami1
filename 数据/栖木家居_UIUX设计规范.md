# 栖木家居 · UI/UX 设计规范文档

| 项 | 内容 |
|---|---|
| 文档名称 | 栖木家居 网站与后台管理系统 — UI/UX 设计规范 |
| 文档版本 | v1.0（与 PRD v1.3、原型 v1.0 对齐） |
| 日期 | 2026-08-17 |
| 依据文档 | 《企业家居网站 PRD》v1.3（G:\workbuddy\a1\企业家居网站PRD.md） |
| 依据原型 | 前台 `栖木家居_产品原型.html`、后台 `栖木家居_后台原型.html` |
| 适用对象 | 交互设计、视觉设计、前端开发、测试验收 |
| 设计技能 | ui-ux-pro-max（优先级规则 + 反模式清单） |
| 配套说明 | 本文档为**规范沉淀**，仅描述原型中的真实实现并提炼规范，不修改任何代码 |

> 阅读约定：文中所有「`文件#L行`」为原型源码中的真实实现位置，便于前端对齐；「📷 原型截图占位」为统一占位区块（含页面/结构描述/截图规格），交付时由设计按此补图。

---

## 一、文档信息与范围

### 1.1 文档目的
将高保真原型中已落地的视觉与交互决策抽象为可复用、可验收的规范，统一**前台官网**（暖木风、Tailwind 单文件 SPA）与**后台 CMS**（Ant Design Pro 风）两套体系的语言、组件与行为，降低实现偏差。

### 1.2 覆盖范围
- **前台官网**：全局框架、首页、产品中心、新案例展示、新闻资讯、招聘入口、关于我们（含发展历程/品牌介绍/在线预约/联系我们）共 8 类页面。
- **后台 CMS**：登录、仪表盘、10 个业务模块（系列/产品/案例/新闻/职位/应聘/预约/首页轮播图/页面内容/账号权限）及通用组件。
- **双体系对照**：品牌色衔接、表单/反馈语言统一、权限的 UI 呈现。

### 1.3 与原型、PRD 的对应关系
| 来源 | 本文档引用 |
|---|---|
| PRD v1.3 §5.1–§5.16 | 功能需求 → 第 4/5 章逐页规范 |
| PRD v1.3 §7 数据模型 | 第 3 章字段 / 第 9 章附录 Token |
| PRD v1.3 §9 权限矩阵 | 第 5.6 章后台权限 UI |
| PRD v1.3 §11 验收标准 | 第 8 章 UI/UX 验收对照表 |
| 前台原型 `栖木家居_产品原型.html` | 第 3.1–3.6、第 4 章代码出处 |
| 后台原型 `栖木家居_后台原型.html` | 第 3.7–3.8、第 5 章代码出处 |

### 1.4 原型局限声明（阅读前必读）
- 图片均为**浏览器端 dataURL 占位演示**，不上传服务器；正式实现须按 PRD §10.2 接入本地 `uploads` 或对象存储（OSS/S3）适配层。
- 富文本（案例/新闻/页面正文）原型以 `textarea` 纯文本占位，未接编辑器。
- 地图为静态色块占位（`linear-gradient` + 文案），无真实地图 SDK。
- 本期**不做 SEO**（PRD 第六章 Non-goals），故无 title/description/meta 规范。
- 文案大量为 demo 占位（如「示例市家居大道 1 号」），可替换。

---

## 二、设计原则

### 2.1 优先级原则（来自 ui-ux-pro-max 技能推导）
按技能内置的优先级与反模式清单，本项目的设计决策遵循以下顺序：

| 优先级 | 原则 | 在原型的落地 |
|---|---|---|
| CRITICAL | **无障碍（a11y）** | 所有可点击元素 `min-h-[44px]`/焦点环 `.focus-ring`、图片 `alt`/`role="img"`、`aria-label` 标注（前台 L25、L83、L86、L311） |
| CRITICAL | **触控交互** | 移动端汉堡菜单（前台 L84-107）、按钮/导航 `min-h-[44px]`、下拉 `aria-haspopup`（前台 L48） |
| HIGH | **性能** | Tailwind CDN、首屏 Hero `loading="lazy"`、轮播尊重 `prefers-reduced-motion`（前台 L27、L312、L323） |
| HIGH | **响应式** | 断点 `sm/md/lg`、移动端导航折叠、网格 `grid-cols-2 md:grid-cols-3 lg:grid-cols-5`（前台 L38、L360） |
| 中 | **字体/颜色** | 前台衬线标题+无衬线正文、后台 Ant 系统字体（见第 3 章） |
| 中 | **动效** | 卡片 `card-hover` 位移阴影、模态 `fade`（前台 L23-24、后台 L25） |
| 低 | **风格一致性** | 双体系分别遵循品牌风 / Ant Pro 风（见第 6 章对照） |

### 2.2 反模式约束（技能清单，已在原型规避）
- ❌ 不混用 emoji 图标 → 统一用 24×24 SVG（`ICON`，后台 L202-218；前台内联 SVG L85、L328-331）。
- ✅ 亮色模式正文对比度 ≥ 4.5:1（前台 `ink #2B211B` on `cream #FBF8F3` ≈ 12.6:1；后台 `rgba(0,0,0,.88)` on `#fff` ≈ 16:1）。
- ✅ 悬停不造成布局位移 → 卡片仅 `translateY(-4px)` 轻微浮起（前台 L24），不下推内容。
- ✅ 焦点可见 → `.focus-ring:focus-visible` 描边（前台 L25、后台 L23）。
- ✅ 尊重动效偏好 → `prefers-reduced-motion` 关闭过渡/动画（前台 L27）。

### 2.3 品牌化原则（栖木专属）
- **温润自然**：以木色为骨、留白为息，避免高饱和与硬阴影。
- **克制装饰**：图标线性、描边 1.7–1.8，不填色块堆叠。
- **双语共生**：中英文案同级呈现，切换即时、无空白（前台 `applyI18n` L278、后台 `U()` L119）。

---

## 三、设计系统 / Design Tokens

> 本规范包含**两套并行 Token**：前台「暖木风」与后台「Ant Design Pro 风」。二者通过第 6 章的衔接规则共存于同一品牌之下。

### 3.1 前台 — 色彩 Token
定义于 `栖木家居_产品原型.html#L13`，由 Tailwind `extend.colors` 注入。

| Token | 值 | 语义用途 | 典型用法 |
|---|---|---|---|
| `cream` | `#FBF8F3` | 页面底色（暖白） | `body` 背景、卡片描边、下拉面板 |
| `walnut` | `#6B4A35` | **品牌主色**（胡桃木棕） | 标题强调、导航 hover、按钮、时间轴圆点 |
| `walnut-dark` | `#4A3225` | 深木色（叠层/页脚） | 页脚背景、Hero 渐变深端、文字深棕 |
| `wood` | `#A9744F` | 浅木/强调过渡 | 渐变中段、系列卡片 |
| `ink` | `#2B211B` | 主文字（近黑棕） | 正文、标题 |
| `muted` | `#8C7F72` | 次要文字（灰棕） | 副标题、元信息、占位 |
| `line` | `#E7DFD3` | 描边/分割线（暖灰） | 卡片边框、时间轴线、导航分割 |

+ 语义渐变（示例，用于 Hero/Banner 与色值兜底）：`linear-gradient(135deg,#4A3225,#6B4A35)`、`linear-gradient(135deg,#6B4A35,#A9744F)`、`linear-gradient(135deg,#3A2C22,#8A6A47)`（前台 L223-225、L334）。

> **对比度校验**：`ink #2B211B` / `cream #FBF8F3` ≈ 12.6:1；`muted #8C7F72` / `cream` ≈ 3.0:1（仅用于非必要次要文字，正文须用 `ink`）。深色页脚上 `cream` 文字 ≈ 11:1，满足要求。

### 3.2 前台 — 字体与排版
- 字体引入：`Cormorant Garamond`(拉丁衬线展示) + `Inter`(拉丁无衬线) + `Noto Serif SC`(中文衬线标题) + `Noto Sans SC`(中文无衬线正文)（前台 L9）。
- 映射（前台 L14）：
  - `font-serif` → `'Noto Serif SC','Cormorant Garamond',serif`（标题、品牌字、年份数字）
  - `font-sans`（默认 body）→ `'Noto Sans SC',Inter,sans-serif`（正文）
- 字号阶梯（参考实现）：
  | 层级 | 字号 | 字重 | 示例 |
  |---|---|---|---|
  | 展示/Hero | `text-3xl md:text-5xl` | 600 | 首页 Slogan（前台 L305） |
  | 区块标题 H2 | `text-2xl md:text-3xl` | 600 serif | 四大优势/系列/案例（前台 L345、L357） |
  | 卡片标题 | `text-lg` | 500–600 serif | 系列/产品/案例（前台 L334） |
  | 正文 | `text-sm`–`base` | 400 | 卡片摘要、列表 |
  | 元信息 | `text-xs` | 400 muted | 日期、分类标签 |
- 行高：正文 `leading-relaxed`（1.625），标题紧凑；多行截断用 `.line-clamp-2`（前台 L26）。

### 3.3 前台 — 间距 / 栅格 / 圆角 / 阴影
- 容器：`max-w-7xl mx-auto px-4 sm:px-6`（前台 L39、L110），主内容 `py-8 min-h-[60vh]`。
- 区块节律：区块间距 `mt-12`/`mt-16`（前台 L343、L355），页脚 `mt-16`（前台 L112）。
- 断点：默认移动优先，`sm:640 / md:768 / lg:1024`（导航在 `lg:` 展开，前台 L44）。
- 圆角：卡片 `rounded-xl`、Hero/大图 `rounded-2xl`/`rounded-3xl`、按钮 `rounded-md`、圆点 `rounded-full`。
- 阴影：`card-hover` 浮起阴影 `0 12px 30px rgba(75,50,37,.12)`（前台 L24）；层级变量 `--z-nav:50`（前台 L18）。
- 卡片悬停规范（前台 L23-24）：`.card-hover` 过渡 `transform .2s, box-shadow .2s`；hover `translateY(-4px)` + 阴影增强，**不位移布局**。

### 3.4 前台 — 图标规范
- 统一 24×24 `viewBox`，`fill="none" stroke="currentColor" stroke-width="1.8"`（前台 L85、L328-331）。
- 来源风格：Heroicons / Lucide 线性图标；**禁止 emoji**。
- 品牌标记：导航 Logo 用「栖」字方块 `bg-walnut text-cream`（前台 L41）。
- 装饰下划线：`.nav-link::after` 2px 胡桃木色，`scaleX` 过渡（前台 L29-30）。

### 3.5 后台 — 色彩 Token（Ant Design Pro）
定义于 `栖木家居_后台原型.html#L9-13`，由 Tailwind `extend.colors` 注入。

| Token | 值 | 语义用途 |
|---|---|---|
| `primary` | `#1677ff` | Ant 主色（按钮、选中、激活、链接） |
| `pro` / `pro2` | `#001529` / `#002140` | 侧栏深色背景、登录页渐变 |
| `probg` | `#f0f2f5` | 后台内容区底色 |
| `ok` | `#52c41a` | 成功/已上线/已发布 |
| `warn` | `#faad14` | 警告/草稿 |
| `danger` | `#ff4d4f` | 删除/已下线/不合适/无效 |
| `info` | `#1677ff` | 信息（同主色） |
| `line` | `#f0f0f0` | 描边/分割线 |
| `ink` | `rgba(0,0,0,.88)` | 主文字 |
| `muted` | `rgba(0,0,0,.45)` | 次要文字 |

- 状态色（用于 `tag`/`statusTag`，后台 L221-222）：green `#52c41a`、gold `#d48806`、red `#ff4d4f`、blue `#1677ff`、cyan `#13c2c2`、gray `#8c8c8c`。
- 侧栏激活态：`#1677ff` 实底 + 白字（后台 L20、L252）。

### 3.6 后台 — 字体 / 组件度量
- 字体（后台 L16）：`-apple-system, BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif`（系统字体栈，无衬线）。
- 侧栏宽 `w-56`（224px，后台 L259）；顶栏高 `h-14`（56px，后台 L268）；内容区 `p-5`（后台 L279）。
- 卡片：`rounded-lg` + `pro-shadow`（后台 L17、L294）；表格表头 `#fafafa`（后台 L21）。
- 输入/选择：`ant-input` 边框 `#d9d9d9`、圆角 6px、focus 边框 `#1677ff` + 2px 光晕（后台 L22-23）。
- 标签 `.tag`：圆角 4px、12px 字（后台 L26）；Toast 固定顶部居中、z-99（后台 L27）。

### 3.7 双体系 Token 对照速查
| 维度 | 前台 | 后台 |
|---|---|---|
| 主色 | walnut `#6B4A35`（品牌） | primary `#1677ff`（功能） |
| 底色 | cream `#FBF8F3` | probg `#f0f2f5` |
| 标题字体 | Noto Serif SC | 系统无衬线（PingFang/雅黑） |
| 圆角 | xl/2xl/3xl（柔和） | lg（克制，6px） |
| 阴影 | 暖棕低透明浮起 | 中性灰微阴影 |
| 图标 | 线性 currentColor 1.8 | 线性 currentColor 1.7（ICON 表） |

> 衔接规则详见第 6 章。

---

> 📷 **原型截图占位** ｜ 页面：设计系统总览（前台 + 后台色板）
> 实现位置：`栖木家居_产品原型.html#L13`、 `栖木家居_后台原型.html#L9-13`
> 结构描述：并排展示前台 7 色 swatch（cream/walnut/walnut-dark/wood/ink/muted/line）与后台 Ant 色板（primary/pro/probg + 状态色）；下方罗列字体栈与字号阶梯。
> 截图要求：单张 1440×900，含双色板与字体样例；可拆为两张（前台一张、后台一张）。

---

---

## 四、前台官网 UI/UX 规范

> 技术形态：单文件 HTML + Tailwind CDN + 原生 JS（SPA，`state` + `render*()`，前台 L271-292）。品牌风：暖木色 + 衬线标题 + 留白。

### 4.1 全局框架

#### 4.1.1 顶部导航（Sticky）
- 结构（前台 L37-108）：`sticky top-0 z-50 bg-cream/90 backdrop-blur border-b border-line`（L38），高 `h-16`，容器 `max-w-7xl`。
- 左：Logo「栖」方块（`bg-walnut text-cream`，L41）+ 品牌名（衬线，L42）。
- 中：`lg:flex` 一级菜单（首页 / 产品▼ / 新闻▼ / 招聘入口▼ / 关于我们▼），各下拉为 `absolute` 面板 `rounded-xl shadow-lg`（L49、L57 等）。
- 右：语言切换按钮（默认显示「EN」，`min-h-[44px]`，L83）+ 汉堡菜单按钮（`lg:hidden`，L84）。
- 下拉交互：hover / `focus-within` 展开（L31-32）；触发按钮 `aria-haspopup="true"`（L48）。
- 激活态：`.nav-link.active` 显示下划线（L30、L282）。

#### 4.1.2 移动端菜单
- 汉堡展开 `mobileMenu`（L90-107）：`lg:hidden`，扁平层级（分组标题用小字 `text-muted` + 子项缩进 `pl-3`）。
- 点击任意菜单项关闭菜单（`setPage` 内 `mobileMenu.classList.add('hidden')`，L288）。

#### 4.1.3 页脚
- `bg-walnut-dark text-cream/80`（L112），三栏网格 `md:grid-cols-3`（L113）：品牌简介 / 快速导航 / 联系方式。
- 底栏版权 `text-cream/60`（L133），含「原型演示」标识。

#### 4.1.4 中英切换机制
- 字典 `t.zh / t.en`（前台 L138-219）；`applyI18n()`（L278-283）遍历 `[data-i18n]` 写文本、切换 `langToggle` 文案、刷新导航激活态。
- 内容字段（系列/产品/案例…）用 `T(field)` 取当前语言对象（L273），缺失由对象本身决定（双语同存，原型无回退缺口）。
- 切换按钮 `langToggle`（L607-610）重渲染当前页并 `applyI18n()`，**无空白**。

> 📷 **原型截图占位** ｜ 页面：顶部导航（桌面展开态 + 移动汉堡态）
> 实现位置：`栖木家居_产品原型.html#L37-108`
> 结构描述：桌面态——左 Logo、中 5 个一级菜单（产品/新闻/招聘/关于我们展开下拉）、右 EN 切换+汉堡；移动态——汉堡展开后扁平多级菜单。
> 截图要求：1440×900（桌面，含一个展开的下拉）+ 375×812（移动，汉堡展开）。

### 4.2 首页（Home）

渲染：`renderHome()`（前台 L326-377）。

#### 4.2.1 Hero 上下页轮播
- 容器（L300-322）：`rounded-3xl overflow-hidden min-h-[420px] md:min-h-[520px] flex items-stretch`，背景为 Banner `tone` 渐变或 `img`。
- 左文案区：eyebrow（小字 tracking，`hero_eyebrow`）+ H1 Slogan（`font-serif text-3xl md:text-5xl`）+ 副文案 + **「查看详情」按钮**（`bg-cream text-walnut-dark`，点击跳 `b.link`，L307-309）。
- 右主视觉：**可点击主视觉图**（`img object-cover`，hover `scale-105`，L311-315），点击同跳 `link`。
- 控制：左右箭头（L316-317，`bg-cream/20` 圆形）、底部 dots（L318-320）、自动轮播 5s（`startCarousel` L323-324，**尊重 `prefers-reduced-motion`**）。
- 数据：`banners` 数组（3 张，L222-226），字段 `title/sub/tone/img/link`。

#### 4.2.2 品牌实力数据
- `statsHTML()`（L294-298）：`grid-cols-2 md:grid-cols-4`，4 项数据卡（建厂年份/智造园区/荣誉/产线），衬线大数字 `text-walnut`。

#### 4.2.3 四大优势
- 标题 `adv_title` / 副标 `adv_sub`（L345-346）。
- 卡片网格 `sm:grid-cols-2 lg:grid-cols-4`（L347），每卡（L348-352）：线性图标（24×24，`walnut/10` 浅底圆角方块）+ 衬线标题（直接渲染 `t[lang][a.t]`）+ 描述。
- 文案（**demo，可替换**，L150-153）：原创设计 / 人体工程学 / 绿色智造 / 无忧服务。

#### 4.2.4 精选入口
- 系列（`series_title`，L355-361，`grid-cols-2 md:grid-cols-3 lg:grid-cols-5`，卡片 `h-32` 渐变头图 + 衬线名）。
- 新案例（前 3，`case_title`，L362-367，`md:grid-cols-3`）。
- 新闻（前 3，`news_title`，L369-374，`md:grid-cols-3`，含日期+摘要 `line-clamp-2`）。

> 📷 **原型截图占位** ｜ 页面：首页 Hero + 四大优势 + 精选入口
> 实现位置：`栖木家居_产品原型.html#L300-377`
> 结构描述：Hero（左文右图+箭头/dots）→ 品牌数据 4 列 → 四大优势 4 卡 → 系列 5 卡 → 案例 3 卡 → 新闻 3 卡。
> 截图要求：1440×2400（长页首屏+滚动全貌）+ 375×（移动长页）。

### 4.3 产品中心（Products）
渲染：`renderProducts()`（L379-400）、`renderProductDetail()`（L402-422）。

- **系列筛选**：`chips`（L380）圆形 chip（`rounded-full`，激活 `bg-walnut text-cream`，L380），含「全部」。
- **搜索**：`searchInput`（`type="search"`，`md:w-80`，实时 `input` 过滤 L399）。
- **列表**：`grid-cols-2 md:grid-cols-3 lg:grid-cols-4`（L397），卡片 `h-44` 头图（`role="img" aria-label`，L386）+ 系列标签 + 衬线名。
- **空状态**：`no_result` 居中提示（L384）。
- **详情**：左大图 `h-72 md:h-96 rounded-2xl`（L409）+ 右信息（系列/名称/描述/参数表 `border-b` L405）+ **相关推荐**（同系列，L417-421）。

> 📷 **原型截图占位** ｜ 页面：产品列表（筛选+搜索）与产品详情
> 实现位置：`栖木家居_产品原型.html#L379-422`
> 结构描述：列表——chips 筛选行 + 搜索框 + 4 列卡片网格；详情——左图右文 + 参数表 + 相关推荐 4 卡。
> 截图要求：列表 1440×900；详情 1440×900。

### 4.4 新案例展示（Cases）
渲染：`renderCases()`（L424-432）、`renderCaseDetail()`（L433-445）。
- 列表：3 列卡片（L367、L426），`h-44` 头图 + 分类标签 + 衬线标题 + 摘要 `line-clamp-2`。
- 详情：左图右文（L438-443），正文双语。

> 📷 **原型截图占位** ｜ 页面：案例列表与案例详情
> 实现位置：`栖木家居_产品原型.html#L424-445`
> 结构描述：列表 3 列卡片；详情左图右文。
> 截图要求：列表 1440×900；详情 1440×900。

### 4.5 新闻资讯（News）
渲染：`renderNews()`（L447-459）、`renderNewsDetail()`（L460-469）。
- Tabs 切换 企业新闻 / 行业资讯（L448、L455-456，`rounded-full` chip，激活 `bg-walnut`）。
- 列表 2 列卡片（L458），含日期 + 标题 + 摘要；空状态 `empty`。
- 详情：`max-w-3xl`，日期·分类 + 衬线大标题 + 正文（L462-468）。

> 📷 **原型截图占位** ｜ 页面：新闻列表（双 Tab）与新闻详情
> 实现位置：`栖木家居_产品原型.html#L447-469`
> 结构描述：列表顶部双 Tab + 2 列卡片；详情居中单栏长文。
> 截图要求：列表 1440×900；详情 1280×900。

### 4.6 招聘入口（Recruit）
渲染：`renderRecruit()`（L471-484）、`renderJobDetail()`（L485-507）。
- Tabs 社会招聘 / 校园招聘（L472、L480-481）。
- 列表 2 列卡片（L483），含标题 + 地点 + 部门 + 「查看详情」(L476)。
- 详情：标题 + 部门/地点 + 职责描述 + 任职要求（双语分栏，L492-495）+ **投递简历**按钮（L497）。
- 投递表单（L498-504）：姓名/手机/邮箱（必填，L499-501）+ 简历说明 + 留言；提交校验（L602）后显示成功提示 `submit_ok`（L496）。

> 📷 **原型截图占位** ｜ 页面：招聘列表（双 Tab）、职位详情 + 投递表单
> 实现位置：`栖木家居_产品原型.html#L471-507`
> 结构描述：列表双 Tab + 2 列卡片；详情职责/要求分栏 + 投递按钮展开表单。
> 截图要求：列表 1440×900；详情 1280×900（含展开表单）。

### 4.7 关于我们（About，5 子页）
- **关于栖木** `renderAboutTP()`（L509-513）：`max-w-3xl` 单栏概况。
- **发展历程** `renderHistory()`（L514-532）：**桌面端横线**（`md:flex-row` + 顶部 `h-0.5 bg-line` 横线 + 居中圆点，L519、L523-524）、**移动端竖线**（`md:hidden` 左侧 `w-0.5` 竖线，L521、L525）；节点含年份（衬线 `text-walnut`）+ 标题 + 描述。
- **品牌介绍** `renderBrand()`（L533-545）：理念卡 + 荣誉资质网格（`grid-cols-2 md:grid-cols-3`，方形卡，L539）+ 企业文化卡。
- **在线预约** `renderBooking()`（L546-563）：表单（姓名/手机/邮箱必填 + 预约类型 `select` + 期望时间 + 留言，L552-560），提交成功提示（L550）。
- **联系我们** `renderContact()`（L564-577）：2 列信息卡（地址/电话/邮箱/营业时间）+ 地图占位块（`h-64` 渐变 + 文案，L574）。

> 📷 **原型截图占位** ｜ 页面：发展历程时间轴（桌面横线 / 移动竖线）
> 实现位置：`栖木家居_产品原型.html#L514-532`
> 结构描述：桌面——顶部横线 + 4 节点（年份在上、圆点居中、标题/描述在下）；移动——左侧竖线 + 节点右排。
> 截图要求：1440×700（桌面横线）+ 375×900（移动竖线）。

### 4.8 前台组件库（规范）

| 组件 | 规范 | 代码出处 |
|---|---|---|
| 按钮 | 「查看详情」「投递」「提交」用 `bg-walnut text-cream rounded-md min-h-[44px]`；次级用 `hover:underline text-walnut`（L307、L497、L559） | L307、L497 |
| 卡片 | `rounded-xl bg-white border border-line card-hover`，头图固定高（`h-32/h-44/h-72`） | L333、L386 |
| 标签/分类 | 小字 `text-muted` 文本标签（非色块），如「全屋定制」 | L337 |
| 表单输入 | `rounded-md border border-line px-4 py-2.5 min-h-[44px]` + `.focus-ring` | L396、L552 |
| 语言切换 | 右上 `EN/中` 按钮，激活态仅切换文案 | L83、L607 |
| 空状态 | 「暂无内容」`text-muted text-center py-12` | L384、L458 |
| 成功提示 | 内联 `rounded-xl bg-walnut/10 border border-walnut/30 text-walnut`（非 Toast） | L496、L550 |
| 轮播 | 箭头圆形半透明 + dots；自动 5s、尊重 reduced-motion | L316-324 |
| 下拉面板 | `absolute mt-2 w-44 bg-white rounded-xl shadow-lg` | L49 |

### 4.9 交互与动效
- 过渡时长 150–300ms（`.card-hover .2s`、`.nav-link::after .2s`、`.dropdown-panel .18s`，前台 L23-32）。
- 位移仅 `translateY(-4px)`（卡片浮起），**不推挤布局**。
- `prefers-reduced-motion`：全局关闭 `transition/animation`（L27）。
- 路由切换：`window.scrollTo({top:0})` 回顶（L291、L595）。

### 4.10 响应式
- 断点 `sm:640 / md:768 / lg:1024`；导航 `lg:` 展开（L44），移动折叠汉堡（L84）。
- 网格随断点升列：系列 2→3→5、产品/案例 2→3→4、新闻/招聘 1→2。
- 触控目标 ≥ 44px（`min-h-[44px]` 覆盖所有按钮/输入/导航项）。

### 4.11 无障碍（前台）
- 焦点可见：`.focus-ring:focus-visible` 2px 胡桃木描边（L25）。
- 语义：导航 `aria-label="主导航"`（L39）、下拉 `aria-haspopup`、图片 `alt`/`role="img"`（L311、L386、L409）。
- 语言：`html lang` 随切换更新（L279）。
- 对比度：正文 `ink`/`cream` ≈ 12.6:1；`muted` 仅用于非必要次要文字。
- 动效偏好：reduced-motion 关闭动画（L27、L323）。

---

## 五、后台 CMS UI/UX 规范

> 技术形态：单文件 HTML + Tailwind CDN + 原生 JS（SPA，`state` + `render*()`，后台 L32-711）。风格：Ant Design Pro（深色侧栏 + 中性卡片表格 + 状态色）。

### 5.1 登录页
- 全屏居中（L229-246）：背景 `linear-gradient(135deg,#001529,#002140)`（L230），白色卡片 `w-[380px] rounded-xl pro-shadow`（L231）。
- 品牌标记 + 应用名（L233-234）、登录失败提示区 `loginErr`（L241）。
- 主按钮 `bg-primary #1677ff`（L242），演示账号提示（L243，admin/editor/hr）。
- 失败限流文案：连续 5 次锁定（L674、`locked`）。

> 📷 **原型截图占位** ｜ 页面：后台登录页
> 实现位置：`栖木家居_后台原型.html#L229-246`
> 结构描述：深色渐变背景 + 居中白卡（Logo、用户名、密码、登录按钮、演示账号提示）。
> 截图要求：1280×800（单卡居中）。

### 5.2 后台外壳（Shell）
- 布局 `flex min-h-screen`（L258）：左 **侧栏** `w-56 bg-pro #001529`（L259），右主区。
- **侧栏**：Logo 行 `h-14`（L260）+ 导航 `nav`（L264）+ 底部版本号（L265）。菜单项 `sider-item`（hover `bg-white/8`，激活 `bg-primary` 白字，L19-20、L252）。
- **菜单过滤**：按 `perm[role]` 过滤可见项（L251），分组标题 `text-white/35 uppercase`（L255）。
- **顶栏** `h-14 bg-white border-b`（L268）：面包屑 `首页 / 当前页`（L269，`pageTitle` 映射）+ 右侧语言切换 + 用户头像/角色/退出（L270-276）。
- 内容区 `main p-5 overflow-y-auto`（L279）。

> 📷 **原型截图占位** ｜ 页面：后台外壳（超级管理员视角，全菜单）
> 实现位置：`栖木家居_后台原型.html#L249-283`
> 结构描述：左 224px 深色侧栏（分组：仪表盘 / 产品管理 / 案例 / 新闻 / 招聘 / 预约 / 页面内容 / 系统管理）+ 顶栏（面包屑+语言+用户）；右仪表盘内容。
> 截图要求：1440×900（侧栏展开全菜单）。

### 5.3 仪表盘
渲染：`renderDashboard()`（L307-326）。
- 统计卡：`grid-cols-2 md:grid-cols-3 xl:grid-cols-6`（L320），每卡 `bg-white rounded-lg border-l-4`（左色条，L313），数值大号着色。
- 快捷入口卡：`+ 新增` 系列/产品/案例/新闻/职位（L315-317，跳转 `nav`）。
- 趋势卡：柱状 `flex-1` 高度条（L318）+ 近 7 天更新数。
- 预约/简历概览卡（L324，含跳转按钮）。

### 5.4 列表 / 表格规范
- 容器：`card()` 白卡（L293-298，标题栏 `border-b` + 内容 `p-5`）+ `table()`（L329-333，`ant-table` 表头 `#fafafa`）。
- 行 hover：`hover:bg-[#fafafa]`（如 L338）。
- **缩略图规则** `thumbOrColor(src, fallback, cls)`（L526-531）：`src` 为 `data:`/`http` 显示 `<img>`（圆角 object-cover），否则回退 `fallback` 色块。应用于系列(L339)/产品(L355)/案例(L368)/新闻(L379)/职位(L391)/发展历程(L451)。
- 状态标签 `statusTag()`（L222）：已上线/已发布=green、草稿=gold、已下线=gray、招聘中=green、待处理=gold、已联系/已跟进=blue、已入职/已转化=cyan、不合适/无效=red。
- 空状态 `emptyRow()`（L334）：跨列居中「暂无内容 · 点击新增创建第一条」。

### 5.5 表单 / 模态规范
- 模态 `renderModal()`（L539-611）：`fixed inset-0 bg-black/40 z-50` + 白卡 `w-[520px] max-w-[92vw] max-h-[88vh]`（L602-603），`fade` 入场（L25）。
- 头部（标题+关闭×）+ 内容 `p-5` + 底部「取消 / 保存」（`bg-primary`，L607-608）。
- 字段助手：`field()`（L510 单行）、`fieldArea()`（L511 多行）、双语分栏（`（中文）`/`（English）` 后缀，如 L544-545）。
- **自定义图片上传** `imgUploadField(draft, fallback, label)`（L512-524）：预览区 `w-16 h-16`（`img` 或 `fallback` 色块）+ `input type=file accept=image/*` + 有图时显示「移除图片」(`rm-img-field`，L521)。保存时将 `draft.img` 写入（saveModal L643-649）。已覆盖：系列(L547)/产品多图(L557)/案例(L564)/新闻(L571)/职位(L580)/首页轮播(L585)/发展历程(L595)/荣誉(L600)。
- **产品多图** `prodThumb(im,i)`（L533-538）：48px 缩略图（图或色块）+ 删除 ×。多文件 `m_imgs_file` 经 `change` 转 dataURL 入 `draft.images`（L702-706）。

> 📷 **原型截图占位** ｜ 页面：系列新增模态（含自定义图片上传字段）
> 实现位置：`栖木家居_后台原型.html#L512-524`、`L542-548`
> 结构描述：模态白卡——中文名/英文名/排序/封面色值 + 「自定义图片·上传」预览(16×16)+文件选择+移除；底部状态勾选 + 取消/保存。
> 截图要求：520×720（模态居中于遮罩上）。

### 5.6 各模块要点（逐模块）
| 模块 | 渲染 | 关键 UI 点 | 图片上传 |
|---|---|---|---|
| 系列/分类 | `renderSeries` L337 | 缩略图（图/色块）、中英文名、排序、状态、增删 | ✅ 封面（L547） |
| 产品 | `renderProducts` L353 | 多图数、系列、状态、参数 | ✅ 多图（L557） |
| 案例 | `renderCases` L366 | 封面缩略、分类、状态 | ✅ 封面（L564） |
| 新闻 | `renderNews` L377 | 分类标签、发布时间、状态(草稿/已发布/已下线) | ✅ 封面（L571） |
| 职位 | `renderJobs` L389 | 类型标签、部门、地点、状态 | ✅ 职位配图（L580） |
| 应聘 | `renderApplicants` L402 | 简历名、来源、提交时间、`set-status` 下拉(4态) | — |
| 预约 | `renderBookings` L416 | 类型标签、期望时间、来源、`set-status` 下拉(4态) | — |
| 首页轮播图 | `renderBanners` L430 | 缩略图、链接、排序、启用开关 | ✅ 轮播图（L585） |
| 关于栖木 | `renderPageAbout` L442 | 中英双语 textarea + 保存 | — |
| 发展历程 | `renderPageHistory` L449 | 年份(衬线)、标题、描述、增删 | ✅ 节点配图（L595） |
| 品牌介绍 | `renderPageBrand` L459 | 文化双语 + 荣誉墙（图/色块圆形，L462）+ 新增荣誉 | ✅ 荣誉图（L600） |
| 联系我们 | `renderPageContact` L468 | 公司名/地址/电话/邮箱/营业时间/地图URL | — |
| 页脚 | `renderPageFooter` L477 | 版权/备案号 | — |
| 管理员账号 | `renderAdmins` L485 | 用户名/姓名/角色标签/状态、增删 | — |
| 角色权限 | `renderRoles` L496 | 权限矩阵（●/○ 三列） | — |

### 5.7 角色权限的 UI 呈现
- 权限矩阵 `perm`（L182-188）：9 组菜单键 → 角色数组。
- 菜单可见性：`renderShell` 按 `perm[role].includes(role)` 过滤（L251）。
- 矩阵页 `renderRoles`（L496-507）：模块行 × `super_admin/editor/hr` 三列，✓(绿●)/✗(灰○)。
- 演示角色：super_admin（全）、editor（产品/案例/新闻/页面）、hr（职位/应聘/预约查看）。

### 5.8 后台组件库（规范）
| 组件 | 规范 | 出处 |
|---|---|---|
| 按钮 `btn()` | primary(`#1677ff`白字)/default(灰边)/danger(红底) | L304 |
| 卡片 `card()` | 白卡 `rounded-lg pro-shadow`、标题栏分割 | L293 |
| 标签 `tag()` | 6 状态色，圆角 4px/12px | L221 |
| 输入 `ant-input` | 边框 `#d9d9d9`、focus 蓝边+光晕 | L22-23 |
| 表格 `table()` | 表头 `#fafafa`、悬停 `#fafafa` | L21、L329 |
| 模态 | 遮罩 `bg-black/40` + 520px 白卡 + fade | L602 |
| Toast | 顶部居中 `z-99`，1.8s 自动消失 | L27、L226 |
| 状态下拉 | `ant-select` 选中变更即存（`change` 监听，L694） | L408、L694 |
| 缩略图 | `thumbOrColor` 图/色块回退 | L526 |

### 5.9 交互反馈
- 保存：`saveModal()`（L637-655）写数据 + `toast(U('saved'))`（L654）。
- 删除：`delItem()`（L657-663）`confirm` 二次确认；系列下有产品则阻断（L658、`seriesInUse`）。
- 状态变更：应聘/预约 `set-status` 下拉即时保存+Toast（L687-692、L694-698）。
- ID 管理：`nextId()`（L656）兼容字符串/数字 ID；比较统一 `String(x.id)===String(id)`（L652、L661）。

### 5.10 后台无障碍
- 焦点：`ant-input:focus` 蓝边+2px 光晕（L23）。
- 对比：侧栏白字 on `#001529` ≈ 13:1；内容 `ink` on `#fff` ≈ 16:1。
- 触控：菜单项 `py-2.5`、按钮 `min-height` 设置（如 L271、L607）。
- 图标可识别：ICON 表 13 个线性图标（L202-218），`currentColor` 随侧栏白色显示。

> 📷 **原型截图占位** ｜ 页面：产品管理列表（含多图缩略） + 角色权限矩阵
> 实现位置：`栖木家居_后台原型.html#L353-362`、`L496-507`
> 结构描述：产品列表——首列多图缩略(图/色块)、名称、系列、图数、状态、操作；矩阵页——模块×三角色 ●/○。
> 截图要求：产品列表 1440×900；矩阵 1280×900。

---

## 六、前后台一致性对照

| 维度 | 前台（暖木风） | 后台（Ant Pro 风） | 衔接规则 |
|---|---|---|---|
| 品牌主色 | walnut `#6B4A35` | primary `#1677ff`（功能色，非品牌） | 后台仅用品牌色于 Logo 方块（L261）；业务操作统一 Ant 蓝 |
| 内容字段 | 读 `t[lang]` / `T(field)` | 写 `ui[lang]` + 数据对象 | 字段级双语同源（PRD §8），后台录入前台读取 |
| 语言切换 | `langToggle`（L607） | 顶栏 `lang` 按钮（L271） | 同一交互范式（文字切换 + 即时重渲染） |
| 图片 | 色值/Banner 图 | `thumbOrColor` 图/色块回退 | 后台配置 → 前台 `img`/`cover` 消费（PRD §7） |
| 状态语义 | 上线/下线文案 | `statusTag` 6 色 | 同一状态词（online/offline/published…） |
| 成功反馈 | 内联提示块 | Toast 顶部 | 均`min-h/可读`、非阻塞 |
| 空状态 | 居中提示 | `emptyRow` 跨列+新增引导 | 文案 `empty`/`addGuide` 同源 |

> 衔接原则：前台承载「品牌温度」，后台承载「操作效率」；二者通过**统一的数据模型与双语字段**保持一致，而非视觉同质。品牌色在前台为灵魂，在后台仅作 Logo 点缀。

---

## 七、原型局限与正式落地建议

| 局限（原型现状） | 代码位置 | 正式落地建议（对应 PRD） |
|---|---|---|
| 图片为 dataURL 占位 | 前台 L312、后台 `change` L699-706 | 按 PRD §10.2 接入本地 `uploads` 或 OSS/S3 适配层；约束 jpg/png/webp、≤2MB、产品≤9 张 |
| 富文本为 textarea 纯文本 | 后台 L445-446、L564-570 | 引入富文本编辑器（如 TipTap/Quill），保留双语分栏 |
| 地图为色块占位 | 前台 L574 | 接入高德（国内）/Google（海外），`map_url` 驱动；无 Key 降级静态图+文字（PRD §5.6） |
| 无 SEO | PRD §6 | 本期不交付；后续立项补 title/description/og/sitemap/hreflang |
| 简历为文件名占位 | 后台 L152、L408 | 真实文件上传 + 下载（P1，PRD §5.12），限 pdf/doc/docx ≤10MB |
| 登录为前端 mock | 后台 L122、L670-674 | JWT + bcrypt（PRD §9、§10.2），失败限流 5 次锁 15 分 |
| 权限仅前端过滤 | 后台 L251、L182 | 后端鉴权中间件校验（PRD §9），公开 API 无需登录 |
| 预约/应聘不接 CRM | PRD §6 | 本期后台列表管理，状态标记即可 |

---

## 八、UI/UX 验收对照表（映射 PRD §11）

> 下列「UI/UX 验收点」供设计/前端/测试走查，逐条对应 PRD §11 验收标准。

### 8.1 前台
| PRD §11 前台条目 | UI/UX 验收点 | 原型对应 | 状态 |
|---|---|---|---|
| Hero 上下页轮播可用 | 箭头/dots 可切换、自动 5s、reduced-motion 关闭、每片可点击主视觉 + 查看详情跳 link | L300-324 | ✅ |
| 产品中心/案例/新闻/招聘/关于 可访问且内容来自后台 | 8 类页面路由齐全、数据由 `state` 数组驱动（可后台化） | L285-577 | ✅（结构） |
| 产品列表筛选+搜索+分页 | 系列 chips 筛选、search 实时过滤；分页待补 | L380-399 | ⚠️ 分页未实现 |
| 案例列表/详情正常 | 3 列卡片 + 左图右文详情 | L424-445 | ✅ |
| 新闻双分类切换+分页+详情 | 双 Tab + 详情；分页待补 | L447-469 | ⚠️ 分页未实现 |
| 招聘双类型 + 投递成功提示 | 双 Tab + 表单校验 + `submit_ok` | L471-507 | ✅ |
| 在线预约提交 + 联系页地图 | 表单成功提示 + 地图占位（真实地图待接） | L546-577 | ⚠️ 地图占位 |
| 中英切换无空白 | `applyI18n` 全覆盖，无 `data-i18n` 缺口 | L278-283 | ✅ |
| PC/移动布局正常（含下拉导航） | `lg:` 导航 + 汉堡；响应式网格 | L38-107 | ✅ |

### 8.2 后台
| PRD §11 后台条目 | UI/UX 验收点 | 原型对应 | 状态 |
|---|---|---|---|
| 登录 + 受保护路由 + 三角色权限 | `perm` 过滤菜单 + `renderRoles` 矩阵 | L182、L251、L496 | ✅（前端） |
| 产品增改下架（多图/双语/参数） | 模态多图上传 + 双语分栏 + 参数 | L549-558 | ✅ |
| 案例 CRUD + 上下线 | 模态 + `status` 勾选 + 删除保护 | L559-565、L657 | ✅ |
| 新闻发布/下线 + 双分类同步 | 分类下拉 + 状态(草稿/已发布/已下线) + 定时发布字段 | L566-572 | ✅ |
| HR 维护职位 + 应聘标记 | 职位模态 + 应聘 `set-status` 4 态 | L573-581、L402-413 | ✅ |
| 预约线索查看 + 标记 | `set-status` 4 态 | L416-427 | ✅ |
| 首页轮播/页面/页脚配置 + **全模块自定义图片上传** | `imgUploadField` 覆盖 系列/产品/案例/新闻/职位/轮播/历程/荣誉 | L512-600 | ✅ |
| 前台变更刷新即生效 | `state` 内存即时；真实后端需缓存策略 | L614-655 | ⚠️ 需后端 |

### 8.3 非功能（NFR）UI 视角
- 安全：后台 HTTPS/密码哈希/JWT（原型未实现，PRD §11.3）→ 实现阶段补。
- 兼容性：前台 Chrome/Edge/Safari/Firefox 近两版 + 移动；后台 Chrome/Edge 最新。
- 性能：列表 P95 ≤300ms（原型无后端，需实测）；首屏 Hero `loading="lazy"` 已做。
- 空状态/异常：列表 `emptyRow` + 图片回退 `thumbOrColor` + 双语缺失回退（PRD §11.4）。

> 图例：✅ 原型已满足；⚠️ 原型结构具备但需后端/真实服务补全。

---

## 九、附录

### 9.1 Token 速查（汇总第 3 章）
- **前台**：cream `#FBF8F3`、walnut `#6B4A35`、walnut-dark `#4A3225`、wood `#A9744F`、ink `#2B211B`、muted `#8C7F72`、line `#E7DFD3`；字体 Noto Serif SC / Noto Sans SC / Cormorant Garamond / Inter。
- **后台**：primary `#1677ff`、pro `#001529`、pro2 `#002140`、probg `#f0f2f5`、ok `#52c41a`、warn `#faad14`、danger `#ff4d4f`、info `#1677ff`、line `#f0f0f0`；字体系统无衬线栈（PingFang/雅黑）。

### 9.2 图标清单
- **前台**：导航汉堡（L85）、Hero 箭头（L316-317）、四大优势 4 图（L328-331，线性 1.8）、查看详情箭头 `→`。
- **后台 ICON 表**（L202-218，24×24、`stroke-width 1.7`）：`dashboard` 仪表盘、`series` 系列、`cases` 案例、`news` 新闻、`jobs` 职位、`applicants` 应聘、`bookings` 预约、`banners` 轮播、`about` 关于、`history` 历程、`brand` 品牌、`contact` 联系、`footer` 页脚、`admins` 账号、`roles` 权限（共 15 键）。

### 9.3 断点与栅格
- **前台断点**：`sm:640 / md:768 / lg:1024`；容器 `max-w-7xl`(1280)；导航 `lg:` 展开。
- **前台网格升列**：系列 2→3→5、产品/案例 2→3→4、新闻/招聘 1→2。
- **后台布局**：侧栏固定 224px（`w-56`），内容区自适应；统计卡 `2/3/6` 列（L320），模块卡 `1/3` 列（L321）。

### 9.4 文档与源文件索引
| 文件 | 用途 |
|---|---|
| `企业家居网站PRD.md` | 需求基线（v1.3） |
| `栖木家居_产品原型.html` | 前台高保真原型（623 行） |
| `栖木家居_后台原型.html` | 后台高保真原型（715 行） |
| `栖木家居_UIUX设计规范.md` | 本文档 |

---

*文档结束 — 本 UI/UX 规范依据 PRD v1.3 与两份高保真原型提炼，供设计/前端/测试对齐使用；后续原型或 PRD 变更须同步更新本规范版本号。*
