import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ComplianceStatus } from '../types/judgeflow.ts';

interface StatusBadgeProps {
  status: ComplianceStatus | 'PENDING';
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const padding = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

  switch (status) {
    case 'PASS':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.09] font-mono font-medium text-emerald-300 ${padding}`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          PASS
        </span>
      );
    case 'WARNING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/[0.09] font-mono font-medium text-amber-300 ${padding}`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          WARNING
        </span>
      );
    case 'FAIL':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/[0.09] font-mono font-medium text-rose-300 ${padding}`}
        >
          <XCircle className="h-3.5 w-3.5 text-rose-400" />
          FAIL
        </span>
      );
    case 'PENDING':
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.10] bg-white/[0.04] font-medium text-zinc-400 ${padding}`}
        >
          <Clock className="h-3.5 w-3.5 text-zinc-500" />
          Chưa kiểm tra AI
        </span>
      );
  }
}
