import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, App as AntdApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from './App';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
        },
      }}
    >
      <AntdApp>
        <QueryClientProvider client={queryClient}>
          {/* basename 跟随构建模式：dev=/（直访 5174），prod=/admin（Nginx 子路径托管）
              future flags：提前开启 v7 行为，消灭 React Router 的「Future Flag Warning」控制台噪音
                - v7_startTransition: v7 将所有路由状态更新包进 React.startTransition
                - v7_relativeSplatPath: v7 改变通配段（*）下相对路由的解析语义 */}
          <BrowserRouter
            basename={import.meta.env.PROD ? '/admin' : ''}
            future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
          >
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </AntdApp>
    </ConfigProvider>
  </React.StrictMode>,
);
