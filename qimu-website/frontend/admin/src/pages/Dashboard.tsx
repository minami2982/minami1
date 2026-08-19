/**
 * 仪表盘（UIUX §5.3）：统计卡 + 快捷入口 + 近 7 天更新 + 最近预约/应聘
 */
import { useQuery } from '@tanstack/react-query';
import { Card, Col, Row } from 'antd';
import { Link } from 'react-router-dom';
import { fetchDashboard } from '../api';
import StatusTag from '../components/StatusTag';

const QUICK_LINKS = [
  { label: '+ 新增分类', to: '/admin/categories' },
  { label: '+ 新增产品', to: '/admin/products' },
  { label: '+ 新增案例', to: '/admin/cases' },
  { label: '+ 新增新闻', to: '/admin/news' },
  { label: '+ 新增职位', to: '/admin/jobs' },
];

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard });

  const stats = data?.stats;
  const cards = stats
    ? [
        { label: '产品总数', value: stats.product_count, color: '#1677ff' },
        { label: '案例总数', value: stats.case_count, color: '#13c2c2' },
        { label: '企业新闻', value: stats.news_company, color: '#52c41a' },
        { label: '行业资讯', value: stats.news_industry, color: '#d48806' },
        { label: '招聘职位', value: stats.job_count, color: '#722ed1' },
        { label: '预约量', value: stats.booking_count, color: '#eb2f96' },
        { label: '简历量', value: stats.applicant_count, color: '#fa541c' },
        { label: '近 7 天更新', value: stats.recent7_updates, color: '#8c8c8c' },
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* 统计卡 */}
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          <Col xs={12} md={6} xl={4} key={c.label}>
            <div className="bg-white rounded-lg border-l-4 p-5 h-full" style={{ borderLeftColor: c.color }}>
              <div className="text-xs text-muted">{c.label}</div>
              <div className="mt-2 text-2xl font-semibold" style={{ color: c.color }}>
                {isLoading ? '—' : c.value}
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* 快捷入口 */}
      <Card size="small" title="快捷入口">
        <div className="flex flex-wrap gap-3">
          {QUICK_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="px-4 py-2 rounded border border-line text-sm text-primary hover:border-primary">
              {l.label}
            </Link>
          ))}
        </div>
      </Card>

      <Row gutter={[16, 16]}>
        {/* 最近预约 */}
        <Col xs={24} lg={12}>
          <Card size="small" title="最近预约">
            {!data || data.recent_bookings.length === 0 ? (
              <div className="text-sm text-muted py-6 text-center">暂无预约线索</div>
            ) : (
              <div className="divide-y divide-line">
                {data.recent_bookings.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center gap-3 text-sm">
                    <span className="font-medium text-ink">{b.name}</span>
                    <span className="text-muted">{b.phone}</span>
                    <span className="text-muted text-xs">{b.btype}</span>
                    <span className="ml-auto">
                      <StatusTag status={b.status} />
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link to="/admin/bookings" className="inline-block mt-3 text-sm text-primary">
              查看全部预约 →
            </Link>
          </Card>
        </Col>

        {/* 最近应聘 */}
        <Col xs={24} lg={12}>
          <Card size="small" title="最近应聘">
            {!data || data.recent_applicants.length === 0 ? (
              <div className="text-sm text-muted py-6 text-center">暂无简历投递</div>
            ) : (
              <div className="divide-y divide-line">
                {data.recent_applicants.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center gap-3 text-sm">
                    <span className="font-medium text-ink">{a.name}</span>
                    <span className="text-muted text-xs">职位 #{a.job_id}</span>
                    <span className="ml-auto">
                      <StatusTag status={a.status} />
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link to="/admin/applicants" className="inline-block mt-3 text-sm text-primary">
              查看全部应聘 →
            </Link>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
