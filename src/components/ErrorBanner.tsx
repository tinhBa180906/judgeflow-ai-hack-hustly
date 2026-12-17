import { AlertCircle, RefreshCw } from 'lucide-react';

export interface UiErrorState {
  code?: string;
  message: string;
}

interface ErrorBannerProps {
  error: UiErrorState;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onRetry, onDismiss }: ErrorBannerProps) {
  const isMissingKey = error.code === 'MISSING_API_KEY';

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-rose-900">Không thể hoàn tất yêu cầu AI</span>
              {error.code ? (
                <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-rose-700">
                  {error.code}
                </span>
              ) : null}
            </div>
            <p className="text-rose-800">{error.message}</p>
            {isMissingKey ? (
              <p className="text-xs text-rose-700">
                Hướng dẫn khắc phục: Cấu hình khóa Gemini API phía server trong file{' '}
                <code className="rounded bg-rose-100 px-1 font-mono">.env.local</code> (theo mẫu{' '}
                <code className="rounded bg-rose-100 px-1 font-mono">.env.example</code>) hoặc mục{' '}
                <strong>Environment Variables</strong> trên Vercel rồi khởi động lại server.
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại
            </button>
          ) : null}
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-100"
            >
              Đóng
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
