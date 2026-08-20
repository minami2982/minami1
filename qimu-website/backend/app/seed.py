"""种子数据脚本（仅 dev/test 执行，幂等可重复运行）

依据：《栖木家居_数据库设计文档》v1.2 §7.2
- 角色：super_admin / editor / hr
- 部门：总部 + 技术部/市场部/人事部
- 账号：admin/admin123、editor/editor123、hr/hr123（bcrypt 哈希）
- site_setting 全部预置键（占位文案）
- 内容：分类/产品/案例/新闻/职位/banner/milestone/honor/page_block 占位数据

用法：python -m app.seed
"""
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from .core.security import hash_password
from .database import SessionLocal
from .models import (
    AdminUser,
    Banner,
    Booking,
    CaseItem,
    Category,
    Department,
    Honor,
    Job,
    Milestone,
    News,
    PageBlock,
    Product,
    Role,
    SiteSetting,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def seed_roles(db: Session) -> dict[str, int]:
    """角色：super_admin / editor / hr（幂等）"""
    role_ids: dict[str, int] = {}
    for name in ("super_admin", "editor", "hr"):
        role = db.scalar(select(Role).where(Role.name == name))
        if not role:
            role = Role(name=name)
            db.add(role)
            db.flush()
        role_ids[name] = role.id
    return role_ids


def seed_departments(db: Session) -> dict[str, int]:
    """部门：总部（根）+ 技术部/市场部/人事部"""
    dept_ids: dict[str, int] = {}
    hq = db.scalar(select(Department).where(Department.name == "总部"))
    if not hq:
        hq = Department(name="总部")
        db.add(hq)
        db.flush()
    dept_ids["总部"] = hq.id
    for name in ("技术部", "市场部", "人事部"):
        dept = db.scalar(select(Department).where(Department.name == name))
        if not dept:
            dept = Department(name=name, parent_id=hq.id)
            db.add(dept)
            db.flush()
        dept_ids[name] = dept.id
    return dept_ids


def seed_users(db: Session, role_ids: dict[str, int], dept_ids: dict[str, int]) -> None:
    """后台账号（bcrypt 哈希，cost=12）"""
    accounts = [
        ("admin", "admin123", "管理员", "admin", "总部", "super_admin"),
        ("editor", "editor123", "编辑", "editor", "市场部", "editor"),
        ("hr", "hr123", "人事", "hr", "人事部", "hr"),
    ]
    for username, password, name, nickname, dept, role in accounts:
        exists = db.scalar(select(AdminUser).where(AdminUser.username == username))
        if exists:
            continue
        db.add(
            AdminUser(
                username=username,
                password_hash=hash_password(password),
                name=name,
                nickname=nickname,
                role_id=role_ids[role],
                department_id=dept_ids.get(dept),
            )
        )


def seed_settings(db: Session) -> None:
    """站点设置预置键（占位文案，对齐 PRD §13 风险缓解 / 技术文档 §5.4.1）"""
    pairs: list[tuple[str, str, str]] = [
        ("company_name", "栖木家居", "QIMU HOME"),
        ("address", "示例市家居大道 1 号栖木大厦", "Qimu Tower, No.1 Home Avenue, Demo City"),
        ("phone", "400-000-0000", "+86 400-000-0000"),
        ("email", "hello@qimuhome.com", "hello@qimuhome.com"),
        ("business_hours", "周一至周日 9:00-18:00", "Mon-Sun 9:00-18:00"),
        ("map_url", "", ""),
        ("icp", "ICP 备案号占位", "ICP Filing No. Placeholder"),
        ("copyright", "© 2026 栖木家居 版权所有", "© 2026 QIMU HOME All Rights Reserved"),
        ("hero_eyebrow", "栖木家居 · 原木生活美学", "QIMU HOME · Natural Wood Living"),
        ("adv_title", "四大核心优势", "Four Core Advantages"),
        ("adv_sub", "以匠心与科技，打造温润持久的家居体验", "Craftsmanship meets technology for lasting comfort"),
        ("series_title", "产品系列", "Product Series"),
        ("case_title", "新案例展示", "Featured Cases"),
        ("news_title", "新闻资讯", "News & Insights"),
        # 品牌实力数据（4 项，技术文档 §5.4.1 stats）
        ("stat_1_label", "建厂年份", "Founded"),
        ("stat_1_value", "1998", "1998"),
        ("stat_2_label", "智造园区", "Smart Factory"),
        ("stat_2_value", "20 万㎡", "200k m²"),
        ("stat_3_label", "荣誉资质", "Awards"),
        ("stat_3_value", "50+", "50+"),
        ("stat_4_label", "智能产线", "Production Lines"),
        ("stat_4_value", "12 条", "12"),
        # 四大优势（adv_1..4）
        ("adv_1_title", "原创设计", "Original Design"),
        ("adv_1_desc", "联合设计院校与独立设计师，坚持原创、拒绝平庸", "Collaborating with design academies, insisting on originality"),
        ("adv_2_title", "人体工程学", "Ergonomics"),
        ("adv_2_desc", "从坐深、靠背到高度，反复打磨每一处人体工学细节", "Fine-tuned ergonomic details in every piece"),
        ("adv_3_title", "绿色智造", "Green Manufacturing"),
        ("adv_3_desc", "FSC 认证木材与水性漆，智能制造减少碳足迹", "FSC-certified wood and water-based finishes"),
        ("adv_4_title", "无忧服务", "Worry-free Service"),
        ("adv_4_desc", "五年质保、专业配送与安装，全程无忧", "5-year warranty, professional delivery and installation"),
    ]
    for key, v_zh, v_en in pairs:
        exists = db.scalar(select(SiteSetting).where(SiteSetting.key == key))
        if not exists:
            db.add(SiteSetting(key=key, value_zh=v_zh, value_en=v_en))


def seed_categories(db: Session) -> dict[str, int]:
    """空间分类：客厅/卧室/餐厅"""
    items = [
        ("客厅", "Living Room", "living-room", "#A9744F"),
        ("卧室", "Bedroom", "bedroom", "#8A6A47"),
        ("餐厅", "Dining Room", "dining-room", "#6B4A35"),
    ]
    cat_ids: dict[str, int] = {}
    for zh, en, slug, cover in items:
        cat = db.scalar(select(Category).where(Category.slug == slug))
        if not cat:
            cat = Category(name_zh=zh, name_en=en, slug=slug, cover=cover)
            db.add(cat)
            db.flush()
        cat_ids[zh] = cat.id
    return cat_ids


def seed_products(db: Session, cat_ids: dict[str, int]) -> None:
    """产品（含 series/product_no/params/images JSON 占位）"""
    items = [
        ("云影沙发", "Cloud Sofa", cat_ids["客厅"], "原木", "QM-2026-0001", 8999.00,
         [{"k": "材质", "v": "北美白蜡木"}, {"k": "尺寸", "v": "2100×900×750"}],
         "以圆润弧线与原木纹理，营造松弛的客厅氛围。", "Cloud sofa with rounded lines and natural oak."),
        ("栖光茶几", "Light Table", cat_ids["客厅"], "原木", "QM-2026-0002", 2999.00,
         [{"k": "材质", "v": "橡木实木"}, {"k": "尺寸", "v": "1200×600×450"}],
         "极简台面与隐藏收纳，为客厅留出呼吸感。", "Minimalist table with hidden storage."),
        ("云栖大床", "Cloud Bed", cat_ids["卧室"], "北欧", "QM-2026-0003", 12999.00,
         [{"k": "材质", "v": "白蜡木 + 环保软包"}, {"k": "尺寸", "v": "1800×2000"}],
         "人体工学靠背与静音床架，安睡每一夜。", "Ergonomic headboard and silent frame."),
        ("木语餐桌", "Wood Table", cat_ids["餐厅"], "实木", "QM-2026-0004", 4599.00,
         [{"k": "材质", "v": "红橡木"}, {"k": "尺寸", "v": "1600×900×750"}],
         "整板大桌面，温润木纹承载一日三餐。", "Solid oak dining table for family moments."),
    ]
    for zh, en, cat_id, series, no, price, params, desc_zh, desc_en in items:
        exists = db.scalar(select(Product).where(Product.product_no == no))
        if exists:
            # 已有记录（幂等）：若价格为空则补默认演示价（数据库迁移后老数据 price=NULL）
            if exists.price is None:
                exists.price = price
            continue
        db.add(
            Product(
                category_id=cat_id,
                series=series,
                product_no=no,
                name_zh=zh,
                name_en=en,
                price=price,
                params=params,
                desc_zh=f"<p>{desc_zh}</p>",
                desc_en=f"<p>{desc_en}</p>",
                cover_url=None,
                images=None,
                sort_order=0,
                status="online",
                is_top=False,
            )
        )


def seed_cases(db: Session) -> None:
    """案例 2 条"""
    items = [
        ("滨江大平层全屋定制", "Riverside Penthouse", "全屋定制",
         "以原木与留白重构 260㎡ 大平层，客餐厅一体。", "A 260㎡ penthouse rebuilt with wood and whitespace."),
        ("原木风三居室改造", "Wooden Style Renovation", "住宅整装",
         "为三代同堂之家打造温润耐用的原木生活空间。", "A three-generation home renovated with durable wood."),
    ]
    for zh, en, cat, sum_zh, sum_en in items:
        exists = db.scalar(select(CaseItem).where(CaseItem.title_zh == zh))
        if exists:
            continue
        db.add(
            CaseItem(
                title_zh=zh,
                title_en=en,
                cover="#6B4A35",
                img=None,
                summary_zh=sum_zh,
                summary_en=sum_en,
                body_zh=f"<p>{sum_zh}——项目背景、解决方案与成效的完整介绍。</p>",
                body_en=f"<p>{sum_en} — full background, solution and outcome.</p>",
                cat=cat,
                sort_order=0,
                status="online",
            )
        )


def seed_news(db: Session) -> None:
    """新闻 4 篇（企业 2 + 行业 2），含定时/过期演示"""
    now = _now()
    items = [
        ("company", "栖木家居智能制造产业园二期奠基", "QIMU Phase II Smart Factory Breaks Ground",
         "总投资 8 亿元，新增 5 条智能产线。", "RMB 800M investment, 5 new smart lines.",
         "品牌官方", True, True, now - timedelta(days=3), None),
        ("company", "栖木荣获 2026 年度原木设计大奖", "QIMU Wins 2026 Wood Design Award",
         "原创「云影」系列获评年度原木设计。", "The Cloud series wins the annual award.",
         "品牌官方", True, False, now - timedelta(days=10), None),
        ("industry", "2026 家居行业绿色转型白皮书发布", "2026 Green Transformation Whitepaper",
         "绿色智造与循环材料成为行业共识。", "Green manufacturing becomes industry consensus.",
         "行业媒体", True, False, now - timedelta(days=5), None),
        ("industry", "原木家具消费趋势：回归自然成主流", "Wood Furniture Trend: Back to Nature",
         "消费者更倾向天然材质与可持续品牌。", "Consumers prefer natural and sustainable brands.",
         "行业媒体", True, False, now - timedelta(days=15), None),
        # 定时发布演示：明天 8 点发布
        ("company", "栖木家居新品系列即将发布（定时）", "New Collection Coming (Scheduled)",
         "全新「栖光」系列将于明日上线。", "The new Light series launches tomorrow.",
         "品牌官方", True, False, now + timedelta(days=1), None),
    ]
    for cat, zh, en, sum_zh, sum_en, source, published, top, pub_at, end_at in items:
        exists = db.scalar(select(News).where(News.title_zh == zh))
        if exists:
            # 仅「定时演示」新闻需刷新为"明天"（历史 seed 用绝对时间戳，时间推移后已过期，
            # 若不刷新则"定时不可见"断言随日期漂移而失效；普通历史新闻保持原发布日不变）
            if "定时" in zh:
                pt = exists.publish_time
                # SQLite 读回 publish_time 为 naive → 先补 UTC 再比较
                if pt is not None and pt.tzinfo is None:
                    pt = pt.replace(tzinfo=timezone.utc)
                if pt is None or pt <= now:
                    exists.publish_time = now + timedelta(days=1)
                    db.add(exists)
            continue
        db.add(
            News(
                category=cat,
                title_zh=zh,
                title_en=en,
                cover_url=None,
                summary_zh=sum_zh,
                summary_en=sum_en,
                body_zh=f"<p>{sum_zh}</p><p>完整正文（占位）。</p>",
                body_en=f"<p>{sum_en}</p><p>Full article (placeholder).</p>",
                source=source,
                is_published=published,
                is_top=top,
                publish_time=pub_at,
                end_time=end_at,
            )
        )


def seed_jobs(db: Session) -> dict[str, int]:
    """职位 4 个（社会 2 + 校园 2）"""
    items = [
        ("social", "高级产品设计师", "Senior Product Designer", "设计中心", "示例市",
         "负责原创系列设计与打样跟进。", "Lead original series design and prototyping.",
         "工业设计或家具设计专业，5 年以上经验。", "5+ years in industrial/furniture design."),
        ("social", "区域销售经理", "Regional Sales Manager", "营销中心", "华东区域",
         "负责经销渠道开拓与客户维护。", "Expand dealer channels and manage key accounts.",
         "3 年以上家居行业销售经验。", "3+ years in furniture sales."),
        ("campus", "设计管培生", "Design Trainee", "设计中心", "示例市",
         "轮岗设计、工艺、打样全流程。", "Rotate across design, craft and prototyping.",
         "2026 届设计类毕业生。", "2026 graduates in design disciplines."),
        ("campus", "运营管培生", "Operations Trainee", "营销中心", "示例市",
         "参与官网内容与线上运营。", "Support website content and online operations.",
         "2026 届毕业生，专业不限。", "2026 graduates, any major."),
    ]
    job_ids: dict[str, int] = {}
    for typ, zh, en, dept, loc, duty_zh, duty_en, req_zh, req_en in items:
        exists = db.scalar(select(Job).where(Job.title_zh == zh))
        if not exists:
            job = Job(
                type=typ, title_zh=zh, title_en=en, dept=dept, location=loc,
                duty_zh=duty_zh, duty_en=duty_en, req_zh=req_zh, req_en=req_en,
                img=None, status="recruiting", sort_order=0,
            )
            db.add(job)
            db.flush()
            job_ids[zh] = job.id
        else:
            job_ids[zh] = exists.id
    return job_ids


def seed_site_content(db: Session) -> None:
    """页面板块 / 发展历程 / 荣誉 / 轮播图"""
    # 页面板块
    blocks = [
        ("about", "company_intro", "关于栖木", "About QIMU",
         "<p>栖木家居创立于 1998 年，专注原木家具与全屋定制，倡导「温润自然」的生活美学。</p>",
         "<p>Founded in 1998, QIMU HOME focuses on solid wood furniture and whole-home customization.</p>", None),
        ("brand", "philosophy", "品牌理念", "Philosophy",
         "<p>以自然为灵，以匠心为骨。</p>", "<p>Inspired by nature, built with craft.</p>", None),
        ("brand", "culture", "企业文化", "Culture",
         "<p>正直、匠心、共进。</p>", "<p>Integrity, craftsmanship, teamwork.</p>", None),
    ]
    for page, key, t_zh, t_en, c_zh, c_en, image in blocks:
        exists = db.scalar(
            select(PageBlock).where(PageBlock.page == page, PageBlock.block_key == key)
        )
        if not exists:
            db.add(PageBlock(page=page, block_key=key, title_zh=t_zh, title_en=t_en,
                             content_zh=c_zh, content_en=c_en, image=image, sort_order=0))
    # 发展历程
    milestones = [
        (1998, "品牌创立", "Brand Founded", "栖木家居前身在示例市成立。", "QIMU's predecessor founded in Demo City."),
        (2008, "产业园一期", "Phase I Park", "20 万㎡ 智能制造园区投产。", "200k m² smart factory in operation."),
        (2016, "全屋定制上线", "Whole-home Customization", "推出全屋定制服务。", "Launched whole-home customization."),
        (2026, "品牌升级", "Brand Upgrade", "全新官网与双品牌战略发布。", "New website and bilingual strategy."),
    ]
    for year, t_zh, t_en, d_zh, d_en in milestones:
        exists = db.scalar(select(Milestone).where(Milestone.year == year, Milestone.title_zh == t_zh))
        if not exists:
            db.add(Milestone(year=year, title_zh=t_zh, title_en=t_en, desc_zh=d_zh, desc_en=d_en, img=None))
    # 荣誉
    honors = [
        ("中国十大家具品牌", "Top 10 Furniture Brand", 2024),
        ("绿色工厂认证", "Green Factory Certified", 2023),
        ("年度原木设计大奖", "Annual Wood Design Award", 2026),
    ]
    for name_zh, name_en, year in honors:
        exists = db.scalar(select(Honor).where(Honor.name_zh == name_zh))
        if not exists:
            db.add(Honor(name_zh=name_zh, name_en=name_en, year=year, image=None))
    # 轮播图 3 张（对齐 UIUX §4.2.1）
    banners = [
        ("原木生活美学", "Natural Wood Living", "让家回归自然，从一件原木家具开始",
         "Bring nature home with solid wood furniture", "/products/center",
         "linear-gradient(135deg,#4A3225,#6B4A35)"),
        ("全屋定制案例", "Whole-home Cases", "260㎡ 大平层实景落地，点击查看",
         "260㎡ penthouse case, click to view", "/products/cases",
         "linear-gradient(135deg,#6B4A35,#A9744F)"),
        ("加入栖木", "Join QIMU", "社会与校园招聘火热进行中",
         "Social & campus recruiting now open", "/recruit",
         "linear-gradient(135deg,#3A2C22,#8A6A47)"),
    ]
    for t_zh, t_en, s_zh, s_en, link, tone in banners:
        exists = db.scalar(select(Banner).where(Banner.title_zh == t_zh))
        if not exists:
            db.add(Banner(title_zh=t_zh, title_en=t_en, sub_zh=s_zh, sub_en=s_en,
                          link=link, tone=tone, image=None, sort_order=0, status="online", enabled=True))


def main() -> None:
    db = SessionLocal()
    try:
        role_ids = seed_roles(db)
        dept_ids = seed_departments(db)
        seed_users(db, role_ids, dept_ids)
        seed_settings(db)
        cat_ids = seed_categories(db)
        seed_products(db, cat_ids)
        seed_cases(db)
        seed_news(db)
        seed_jobs(db)
        seed_site_content(db)
        db.commit()
        print("✅ 种子数据写入完成（幂等，可重复执行）")
        print("   演示账号：admin/admin123（super_admin）、editor/editor123（editor）、hr/hr123（hr）")
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(f"❌ 种子数据写入失败：{exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
