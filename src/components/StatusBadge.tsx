import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ComplianceStatus } from '../types/judgeflow.ts';

interface StatusBadgeProps {
  status: ComplianceStatus | 'PENDING';
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const padding = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-xs';

  switch (status) {
    case 'PASS':
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 font-semibold text-emerald-700 ${padding}`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          PASS
        </span>
      );
    case 'WARNING':
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 font-semibold text-amber-800 ${padding}`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          WARNING
        </span>
      );
    case 'FAIL':
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 font-semibold text-rose-700 ${padding}`}
        >
          <XCircle className="h-3.5 w-3.5" />
          FAIL
        </span>
      );
    case 'PENDING':
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 font-medium text-slate-600 ${padding}`}
        >
          <Clock className="h-3.5 w-3.5" />
          Chưa kiểm tra AI
        </span>
      );
  }
}
