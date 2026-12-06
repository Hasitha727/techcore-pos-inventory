'use client';

import React, { useState } from 'react';
import { fmt } from '@/lib/format';

interface DayPoint {
  day: string;
  date: string;
  revenue: number;
  bills: number;
  today: boolean;
}

export function SalesChart({ data }: { data: DayPoint[] }) {
  const [active, setActive] = useState(Math.max(0, data.length - 1));
  if (!data.length) {
    return <div className="py-10 text-center text-sm text-slate-400">No sales data yet.</div>;
  }

  const W = 640;
  const H = 240;
  const padL = 48;
  const padR = 10;
  const padT = 26;
  const padB = 30;

  const maxRev = Math.max(...data.map((d) => Number(d.revenue)), 500000);
  const ceilMax = Math.ceil(maxRev / 250000) * 250000;
  const ticks = [0, ceilMax / 3, (ceilMax * 2) / 3, ceilMax];
  const slot = (W - padL - padR) / data.length;
  const yOf = (v: number) => padT + (H - padT - padB) * (1 - Math.min(v, ceilMax) / ceilMax);

  const prior = data.slice(0, -1);
  const avg = prior.length ? prior.reduce((s, d) => s + Number(d.revenue), 0) / prior.length : 0;
  const focused = data[active] || data[data.length - 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[420px]"
        onMouseLeave={() => setActive(data.length - 1)}
      >
        {ticks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              x2={W - padR}
              y1={yOf(t)}
              y2={yOf(t)}
              stroke="#E2E8F0"
              strokeDasharray={t ? '3 4' : ''}
            />
            <text
              x={padL - 8}
              y={yOf(t) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#94A3B8"
              className="tabular-nums"
            >
              {t === 0 ? '0' : t >= 1e6 ? (t / 1e6).toFixed(1) + 'M' : Math.round(t / 1e3) + 'k'}
            </text>
          </g>
        ))}

        {avg > 0 && (
          <>
            <line
              x1={padL}
              x2={W - padR}
              y1={yOf(avg)}
              y2={yOf(avg)}
              stroke="#0F172A"
              strokeOpacity="0.35"
              strokeDasharray="6 4"
            />
            <text x={W - padR} y={yOf(avg) - 5} textAnchor="end" fontSize="10.5" fill="#64748B">
              6-day avg {(avg / 1e3).toFixed(0)}k
            </text>
          </>
        )}

        {data.map((d, i) => {
          const x = padL + i * slot + slot * 0.2;
          const bw = slot * 0.6;
          const y = yOf(Number(d.revenue));
          const isAct = active === i;
          return (
            <g key={d.date} onMouseEnter={() => setActive(i)} style={{ cursor: 'default' }}>
              <rect x={padL + i * slot} y={padT} width={slot} height={H - padT - padB} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={bw}
                height={Math.max(2, yOf(0) - y)}
                rx="5"
                fill={d.today ? '#2563EB' : isAct ? '#64748B' : '#CBD5E1'}
                style={{ transition: 'all 0.25s' }}
              />
              {isAct && (
                <text
                  x={x + bw / 2}
                  y={y - 8}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="700"
                  fill="#0F172A"
                  className="tabular-nums"
                >
                  {Math.round(Number(d.revenue) / 1e3)}k
                </text>
              )}
              <text
                x={x + bw / 2}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fontWeight={d.today ? 700 : 500}
                fill={d.today ? '#2563EB' : '#64748B'}
              >
                {d.today ? 'Today' : d.day}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
        <span>
          {focused.day} {focused.date}:{' '}
          <span className="font-semibold tabular-nums text-ink">{fmt(focused.revenue)}</span>
        </span>
        <span className="tabular-nums">{focused.bills} bills</span>
      </div>
    </div>
  );
}
