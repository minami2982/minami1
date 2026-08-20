/**
 * 后台路由（PRD §4.2 功能地图）：登录 + 受保护路由（RequireAuth + 角色守卫）
 */
import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Cases from './pages/Cases';
import NewsPage from './pages/News';
import Jobs from './pages/Jobs';
import Applicants from './pages/Applicants';
import Bookings from './pages/Bookings';
import Feedbacks from './pages/Feedbacks';
import Banners from './pages/Banners';
import PageBlocks from './pages/PageBlocks';
import Milestones from './pages/Milestones';
import Honors from './pages/Honors';
import Settings from './pages/Settings';
import Users from './pages/Users';
import Roles from './pages/Roles';
import { auth, canAccess } from './api/auth';

function RequireAuth({ children }: { children: ReactNode }) {
  if (!auth.getAccess() || !auth.getUser()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RequireModule({ module, children }: { module: string; children: ReactNode }) {
  if (!canAccess(module)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="categories" element={<RequireModule module="products"><Categories /></RequireModule>} />
        <Route path="products" element={<RequireModule module="products"><Products /></RequireModule>} />
        <Route path="cases" element={<RequireModule module="cases"><Cases /></RequireModule>} />
        <Route path="news" element={<RequireModule module="news"><NewsPage /></RequireModule>} />
        <Route path="jobs" element={<RequireModule module="jobs"><Jobs /></RequireModule>} />
        <Route path="applicants" element={<RequireModule module="jobs"><Applicants /></RequireModule>} />
        <Route path="bookings" element={<RequireModule module="bookings"><Bookings /></RequireModule>} />
        <Route path="feedbacks" element={<RequireModule module="bookings"><Feedbacks /></RequireModule>} />
        <Route path="banners" element={<RequireModule module="pages"><Banners /></RequireModule>} />
        <Route path="pages/about" element={<RequireModule module="pages"><PageBlocks page="about" /></RequireModule>} />
        <Route path="pages/brand" element={<RequireModule module="pages"><PageBlocks page="brand" /></RequireModule>} />
        <Route path="milestones" element={<RequireModule module="pages"><Milestones /></RequireModule>} />
        <Route path="honors" element={<RequireModule module="pages"><Honors /></RequireModule>} />
        <Route path="settings" element={<RequireModule module="pages"><Settings /></RequireModule>} />
        <Route path="users" element={<RequireModule module="users"><Users /></RequireModule>} />
        <Route path="roles" element={<RequireModule module="users"><Roles /></RequireModule>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
