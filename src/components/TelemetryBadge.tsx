import { Cpu, Clock, Coins, Sparkles } from 'lucide-react';
import type { AiTelemetryMeta } from '../types/judgeflow.ts';

interface TelemetryBadgeProps {
  meta: AiTelemetryMeta;
  label?: string;
}

export function TelemetryBadge({ meta, label }: TelemetryBadgeProps) {
  const latencySec = (meta.latencyMs / 1000).toFixed(2);
  const costVnd = meta.estimatedCostVnd.toLocaleString('vi-VN', {
    maximumFractionDigits: 1,
  });

  return (
    <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 shadow-xs">
      {label ? (
        <span className="inline-flex items-center gap-1 font-semibold text-[#0F2942]">
          <Sparkles className="h-3.5 w-3.5 text-[#E85D3F]" />
          {label}
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1">
        <Cpu className="h-3.5 w-3.5 text-slate-400" />
        <strong className="font-medium text-slate-900">{meta.model}</strong>
      </span>
      <span className="text-slate-300">•</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5 text-slate-400" />
        <span>{latencySec}s</span>
      </span>
      <span className="text-slate-300">•</span>
      <span>
        {meta.totalTokens.toLocaleString('vi-VN')} tokens ({meta.promptTokens} in / {meta.outputTokens} out)
      </span>
      <span className="text-slate-300">•</span>
      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
        <Coins className="h-3.5 w-3.5" />
        ~{costVnd} VNĐ/lượt
      </span>
    </div>
  );
}
