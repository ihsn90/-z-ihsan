import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('KombiKlavuz hata:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            maxWidth: 480,
            margin: '48px auto',
            padding: 20,
            border: '1px solid #fed7aa',
            background: '#fff7ed',
            borderRadius: 12,
            fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
            color: '#7c2d12',
          }}
        >
          <h1 style={{ margin: '0 0 8px', fontSize: 18 }}>KombiKlavuz açılamadı</h1>
          <p style={{ margin: '0 0 12px', fontSize: 14, lineHeight: 1.5 }}>
            Sayfayı yenileyin veya tarayıcı önbelleğini temizleyip tekrar deneyin.
          </p>
          <p
            style={{
              margin: '0 0 14px',
              fontSize: 12,
              background: '#ffffff',
              padding: 8,
              borderRadius: 6,
              border: '1px solid #fdba74',
              wordBreak: 'break-word',
            }}
          >
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: '#ea580c',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Sayfayı Yenile
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

if (import.meta.env.VITE_SINGLEFILE !== 'true') {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
