/**
 * 全局错误边界（ErrorBoundary）
 *
 * 作用：捕获 React 子树渲染时抛出的同步错误（未捕获的 undefined.xxx 访问等），
 * 防止单个组件的 bug 导致整页空白崩溃。
 * Fallback：显示友好错误页 + 重试按钮（点击重置错误状态并刷新）。
 *
 * 使用：在 main.tsx 的 <App /> 外包裹 <ErrorBoundary>...</ErrorBoundary>。
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** 自定义 fallback；默认渲染内置错误页 */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // 仅打印到控制台，不向任何远端上报（生产环境可接入 Sentry 等）
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary] 捕获到渲染错误:', error, info.componentStack);
  }

  private reset = () => {
    this.setState({ error: null });
    // 同时刷新一次数据（让 React Query 重试）
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    const { error } = this.state;
    if (error) {
      const { fallback } = this.props;
      if (fallback) {
        return fallback(error, this.reset);
      }
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
            color: '#4A3225',
            background: '#FAF6EF',
          }}
        >
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>页面遇到一点问题</h1>
          <p
            style={{
              maxWidth: 480,
              textAlign: 'center',
              color: '#7A6A5A',
              marginBottom: '1.5rem',
              lineHeight: 1.6,
            }}
          >
            我们已记录这个问题，请稍后重试。如果反复出现，请联系管理员。
          </p>
          <button
            type="button"
            onClick={this.reset}
            style={{
              padding: '0.6rem 1.4rem',
              border: '1px solid #6B4A35',
              background: 'transparent',
              color: '#6B4A35',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: '0.95rem',
            }}
          >
            重新加载
          </button>
          {import.meta.env.DEV && (
            <pre
              style={{
                marginTop: '1.5rem',
                padding: '0.75rem 1rem',
                background: '#F1E8DA',
                borderRadius: 4,
                maxWidth: 640,
                overflow: 'auto',
                fontSize: '0.8rem',
                color: '#7A2E1E',
              }}
            >
              {error.message}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
