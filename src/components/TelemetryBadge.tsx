import { Clock, Coins, Cpu, Sparkles } from 'lucide-react';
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
    <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/[0.08] bg-[#14151B] px-3.5 py-2 text-xs text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      {label ? (
        <span className="inline-flex items-center gap-1.5 font-semibold text-violet-300">
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          {label}
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
        <Cpu className="h-3.5 w-3.5 text-zinc-500" />
        <strong className="font-medium text-zinc-100">{meta.model}</strong>
      </span>
      <span className="text-white/15">•</span>
      <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-zinc-300">
        <Clock className="h-3.5 w-3.5 text-zinc-500" />
        <span>{latencySec}s</span>
      </span>
      <span className="text-white/15">•</span>
      <span className="font-mono text-[11px] tabular-nums text-zinc-400">
        {meta.totalTokens.toLocaleString('vi-VN')} tokens ({meta.promptTokens} in / {meta.outputTokens} out)
      </span>
      <span className="text-white/15">•</span>
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
        <Coins className="h-3.5 w-3.5 text-emerald-400" />
        ~{costVnd} VNĐ/lượt
      </span>
    </div>
  );
}
