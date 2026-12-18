import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { SyncLog } from '../types';

interface SyncProgressDashboardProps {
  syncLogs: SyncLog[];
  isFr: boolean;
}

type RangeKey = '7J' | '14J' | '30J';
type ChartType = 'BAR' | 'AREA' | 'DONUT';

export const SyncProgressDashboard: React.FC<SyncProgressDashboardProps> = ({
  syncLogs,
  isFr,
}) => {
  const [range, setRange] = useState<RangeKey>('14J');
  const [chartType, setChartType] = useState<ChartType>('BAR');

  const daysCount = range === '7J' ? 7 : range === '14J' ? 14 : 30;

  const { dailyData, totalSuccess, totalFailed, totalMb, successRate } =
    useMemo(() => {
      const now = new Date();
      const map = new Map<
        string,
        { label: string; fullDate: string; success: number; failed: number; mb: number }
      >();

      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = `${d.getDate().toString().padStart(2, '0')}/${(
          d.getMonth() + 1
        )
          .toString()
          .padStart(2, '0')}`;
        map.set(key, {
          label,
          fullDate: d.toLocaleDateString(isFr ? 'fr-CA' : 'en-CA', {
            dateStyle: 'medium',
          }),
          success: 0,
          failed: 0,
          mb: 0,
        });
      }

      let succ = 0;
      let fail = 0;
      let mbSum = 0;

      for (const log of syncLogs) {
        const key = new Date(log.timestamp).toISOString().slice(0, 10);
        const bucket = map.get(key);
        if (!bucket) continue;

        const mbMatch = log.bytesTransferred.match(/([\d.]+)/);
        const mbVal = mbMatch ? parseFloat(mbMatch[1]) : 0;

        if (log.status === 'SUCCESS') {
          bucket.success += 1;
          bucket.mb += mbVal;
          succ += 1;
          mbSum += mbVal;
        } else if (log.status === 'FAILED') {
          bucket.failed += 1;
          fail += 1;
        }
      }

      const total = succ + fail;
      const rate = total > 0 ? Math.round((succ / total) * 100) : 100;

      return {
        dailyData: Array.from(map.values()),
        totalSuccess: succ,
        totalFailed: fail,
        totalMb: mbSum,
        successRate: rate,
      };
    }, [syncLogs, daysCount, isFr]);

  const donutData = [
    { name: isFr ? 'Réussies' : 'Success', value: totalSuccess, color: '#10b981' },
    { name: isFr ? 'Échouées' : 'Failed', value: totalFailed, color: '#ef4444' },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-500">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {isFr
                ? 'Tableau de Bord Sync (Recharts)'
                : 'Sync Analytics Dashboard'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr
                ? 'Succès vs Échecs sur la fenêtre sélectionnée'
                : 'Success vs Failed transfers over selected window'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['7J', '14J', '30J'] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition whitespace-nowrap ${
                  range === r
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {isFr ? r : r.replace('J', 'D')}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['BAR', 'AREA', 'DONUT'] as ChartType[]).map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => setChartType(ct)}
                className={`rounded-md px-2.5 py-1 text-xs font-bold transition whitespace-nowrap ${
                  chartType === ct
                    ? 'bg-white text-cyan-600 shadow-xs dark:bg-slate-900 dark:text-cyan-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {ct}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isFr ? 'Taux de Succès' : 'Success Rate'}
          </div>
          <div className="mt-0.5 font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {successRate}%
          </div>
        </div>
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isFr ? 'Transferts OK / Échecs' : 'OK / Failed'}
          </div>
          <div className="mt-0.5 font-mono text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {totalSuccess}{' '}
            <span className="text-xs font-semibold text-rose-500">
              / {totalFailed}
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isFr ? 'Volume Transféré' : 'Data Transferred'}
          </div>
          <div className="mt-0.5 font-mono text-lg font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
            {totalMb.toFixed(1)} MB
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="mt-4 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'BAR' ? (
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Bar
                dataKey="success"
                name={isFr ? 'Réussies' : 'Success'}
                stackId="a"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="failed"
                name={isFr ? 'Échouées' : 'Failed'}
                stackId="a"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          ) : chartType === 'AREA' ? (
            <AreaChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Area
                type="monotone"
                dataKey="success"
                name={isFr ? 'Réussies' : 'Success'}
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.25}
              />
              <Area
                type="monotone"
                dataKey="failed"
                name={isFr ? 'Échouées' : 'Failed'}
                stroke="#ef4444"
                fill="#ef4444"
                fillOpacity={0.25}
              />
            </AreaChart>
          ) : (
            <PieChart>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Pie
                data={donutData}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={4}
              >
                {donutData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
