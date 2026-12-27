import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getMessages } from '@/i18n';
import { useLocaleStore } from '@/stores/locale-store';
import { Button } from './Button';
import { Card } from './Card';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * 全局渲染错误边界：避免未捕获异常导致白屏，提供回到首页或刷新恢复。
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '渲染过程中出现意外异常。',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Konla ErrorBoundary caught:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    const msg = getMessages(useLocaleStore.getState().locale).errorBoundary;
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--surface-page)] p-6 text-ink">
        <Card variant="outlined" padding="lg" className="max-w-md space-y-4 text-center">
          <div className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-[var(--status-error-bg)] text-[var(--status-error)]">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="m-0 font-ui text-[1.0625rem] font-semibold text-ink">{msg.title}</h1>
            <p className="m-0 text-[0.8125rem] leading-relaxed text-ink-secondary">
              {this.state.message || msg.fallbackMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button
              type="button"
              variant="outlined"
              size="sm"
              onClick={() => {
                this.handleReset();
                if (typeof window !== 'undefined') {
                  window.location.assign('/');
                }
              }}
              leadingIcon={<Home className="size-3.5" aria-hidden="true" />}
            >
              {msg.backHome}
            </Button>
            <Button
              type="button"
              variant="filled"
              size="sm"
              onClick={() => {
                this.handleReset();
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }}
              leadingIcon={<RotateCcw className="size-3.5" aria-hidden="true" />}
            >
              {msg.reload}
            </Button>
          </div>
        </Card>
      </div>
    );
  }
}
