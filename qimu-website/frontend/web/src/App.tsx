/**
 * 前台路由（对齐 PRD §4.1 站点地图 / 技术文档 §6.2.1）
 */
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import { Cases, CaseDetail } from './pages/Cases';
import { News, NewsDetail } from './pages/News';
import { Recruit, JobDetail } from './pages/Recruit';
import { AboutQimu, Booking, Brand, Contact, History } from './pages/About';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        {/* 产品 */}
        <Route path="/products/center" element={<Products />} />
        <Route path="/products/center/:id" element={<ProductDetail />} />
        <Route path="/products/cases" element={<Cases />} />
        <Route path="/products/cases/:id" element={<CaseDetail />} />
        {/* 新闻 */}
        <Route path="/news" element={<News />} />
        <Route path="/news/:id" element={<NewsDetail />} />
        {/* 招聘 */}
        <Route path="/recruit" element={<Recruit />} />
        <Route path="/recruit/:id" element={<JobDetail />} />
        {/* 关于我们 */}
        <Route path="/about/qimu" element={<AboutQimu />} />
        <Route path="/about/history" element={<History />} />
        <Route path="/about/brand" element={<Brand />} />
        <Route path="/about/booking" element={<Booking />} />
        <Route path="/about/contact" element={<Contact />} />
        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
