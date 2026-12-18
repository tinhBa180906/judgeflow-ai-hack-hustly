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
      className="rounded-xl border border-rose-500/30 bg-rose-500/[0.08] p-4 text-sm text-rose-100"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-rose-100">Không thể hoàn tất yêu cầu AI</span>
              {error.code ? (
                <span className="rounded border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rose-300">
                  {error.code}
                </span>
              ) : null}
            </div>
            <p className="text-rose-200/90">{error.message}</p>
            {isMissingKey ? (
              <p className="text-xs text-rose-300/80">
                Hướng dẫn khắc phục: Cấu hình khóa Gemini API phía server trong file{' '}
                <code className="rounded bg-white/10 px-1 font-mono text-rose-100">.env.local</code> (theo mẫu{' '}
                <code className="rounded bg-white/10 px-1 font-mono text-rose-100">.env.example</code>) hoặc mục{' '}
                <strong className="text-rose-100">Environment Variables</strong> trên Vercel rồi khởi động lại server.
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại
            </button>
          ) : null}
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg px-2 py-1.5 text-xs font-medium text-rose-300 hover:bg-white/[0.06]"
            >
              Đóng
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
