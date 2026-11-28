import React from 'react';
import {
  DailySeriesPoint,
  ForecastAccuracyPoint,
  MostWastedRow,
} from '../lib/forecast';

export const DailyTrendBarChart: React.FC<{
  data: DailySeriesPoint[];
  labels: { prepared: string; consumed: string; discarded: string };
}> = ({ data, labels }) => {
  if (data.length === 0) return null;
  const recent = data.slice(-14);
  const maxVal = Math.max(
    1,
    ...recent.map((d) => Math.max(d.prepared, d.consumed + d.discarded))
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300" />
          {labels.prepared}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
          {labels.consumed}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-red-500" />
          {labels.discarded}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="flex min-w-[420px] items-end gap-2 pt-4" style={{ height: 190 }}>
          {recent.map((pt) => {
            const prepH = Math.max(4, Math.round((pt.prepared / maxVal) * 140));
            const consH = Math.max(2, Math.round((pt.consumed / maxVal) * 140));
            const discH = pt.discarded > 0 ? Math.max(3, Math.round((pt.discarded / maxVal) * 140)) : 0;

            return (
              <div
                key={pt.date}
                className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                title={`${pt.date}: ${labels.prepared} ${pt.prepared}, ${labels.consumed} ${pt.consumed}, ${labels.discarded} ${pt.discarded}`}
              >
                <div className="flex w-full max-w-[34px] items-end justify-center gap-0.5">
                  <div
                    className="w-2.5 rounded-t-xs bg-slate-300 transition-opacity group-hover:opacity-80"
                    style={{ height: `${prepH}px` }}
                  />
                  <div
                    className="w-2.5 rounded-t-xs bg-emerald-600 transition-opacity group-hover:opacity-85"
                    style={{ height: `${consH}px` }}
                  />
                  <div
                    className="w-2 rounded-t-xs bg-red-500 transition-opacity group-hover:opacity-85"
                    style={{ height: `${discH}px` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  {pt.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MostWastedChart: React.FC<{
  rows: MostWastedRow[];
}> = ({ rows }) => {
  const top = rows.filter((r) => r.discarded > 0).slice(0, 6);
  if (top.length === 0) return null;
  const maxDiscarded = Math.max(1, ...top.map((r) => r.discarded));

  return (
    <div className="space-y-3">
      {top.map((row) => {
        const widthPct = Math.max(4, Math.round((row.discarded / maxDiscarded) * 100));
        return (
          <div key={row.foodItemId} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-slate-800">{row.foodName}</span>
              <span className="font-mono shrink-0 text-slate-600 tabular-nums">
                {row.discarded} {row.unit} ({row.wastePercentage}%)
                {row.costLost !== null ? ` · ₹${row.costLost}` : ''}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const ForecastAccuracyChart: React.FC<{
  pairs: ForecastAccuracyPoint[];
  labels?: { predicted: string; actualConsumed: string };
}> = ({ pairs, labels }) => {
  if (pairs.length === 0) return null;
  const predictedLabel = labels?.predicted ?? 'Predicted';
  const actualConsumedLabel = labels?.actualConsumed ?? 'Actual Consumed';
  const maxVal = Math.max(
    1,
    ...pairs.map((p) => Math.max(p.predicted, p.actualConsumed))
  );

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[400px] items-end gap-3 pt-4" style={{ height: 175 }}>
        {pairs.map((p, idx) => {
          const predH = Math.max(4, Math.round((p.predicted / maxVal) * 125));
          const actH = Math.max(4, Math.round((p.actualConsumed / maxVal) * 125));
          return (
            <div
              key={`${p.date}_${p.foodItemId}_${idx}`}
              className="flex flex-1 flex-col items-center justify-end gap-1"
              title={`${p.date}: ${predictedLabel} ${p.predicted} vs ${actualConsumedLabel} ${p.actualConsumed} ${p.unit} (${p.accuracyPct}%)`}
            >
              <span className="font-mono text-[10px] font-semibold text-emerald-700 tabular-nums">
                {p.accuracyPct}%
              </span>
              <div className="flex items-end gap-1">
                <div
                  className="w-2.5 rounded-t-xs bg-sky-500"
                  style={{ height: `${predH}px` }}
                />
                <div
                  className="w-2.5 rounded-t-xs bg-emerald-600"
                  style={{ height: `${actH}px` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-500">{p.date.slice(5)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-sky-500" />
          {predictedLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600" />
          {actualConsumedLabel}
        </span>
      </div>
    </div>
  );
};
