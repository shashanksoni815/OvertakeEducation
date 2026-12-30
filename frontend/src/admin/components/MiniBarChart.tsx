import React, { useId, useState } from 'react'
import { Table2, ChartColumn } from 'lucide-react'

export interface MiniBarDatum {
  /** IST date key, YYYY-MM-DD */
  date: string
  count: number
}

interface MiniBarChartProps {
  title: string
  subtitle?: string
  data: MiniBarDatum[]
  /** Noun for the tooltip and table, e.g. "views" */
  unit: string
  emptyText?: string
}

function formatDay(key: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const d = new Date(`${key}T00:00:00`)
  return Number.isNaN(d.getTime()) ? key : d.toLocaleDateString('en-IN', opts)
}

/**
 * Single-series daily column chart.
 * Marks: <=24px columns, 4px rounded data end, square at a shared baseline, 2px gaps.
 * Hover/focus a column (full-height hit target) for its date and value; a table view is one click away.
 */
export const MiniBarChart: React.FC<MiniBarChartProps> = ({ title, subtitle, data, unit, emptyText }) => {
  const [active, setActive] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)
  const headingId = useId()

  const total = data.reduce((acc, d) => acc + d.count, 0)
  const max = Math.max(0, ...data.map((d) => d.count))
  const maxIdx = data.findIndex((d) => d.count === max)
  const activeDatum = active !== null ? data[active] : null

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-slate-600 dark:text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-right">
            <span className="block text-xl font-black text-slate-900 dark:text-white">
              {total.toLocaleString('en-IN')}
            </span>
            <span className="block text-[11px] text-slate-600 dark:text-slate-400">total {unit}</span>
          </span>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label={showTable ? `Show ${title} as chart` : `Show ${title} as table`}
            title={showTable ? 'Chart view' : 'Table view'}
          >
            {showTable ? <ChartColumn className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {showTable ? (
        <div className="mt-4 max-h-56 overflow-y-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-600 dark:text-slate-400">
                <th className="py-1 font-semibold">Date</th>
                <th className="py-1 text-right font-semibold capitalize">{unit}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...data].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="py-1 text-slate-700 dark:text-slate-300">
                    {formatDay(d.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </td>
                  <td className="py-1 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                    {d.count.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : total === 0 ? (
        <p className="py-14 text-center text-xs text-slate-600 dark:text-slate-400">
          {emptyText || `No ${unit} recorded in this period yet.`}
        </p>
      ) : (
        <div className="mt-5">
          {/* Tooltip / readout line (also announced for keyboard users) */}
          <p className="h-5 text-xs text-slate-700 dark:text-slate-300" aria-live="polite">
            {activeDatum ? (
              <>
                <span className="font-semibold">
                  {formatDay(activeDatum.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                {': '}
                <span className="font-bold text-slate-900 dark:text-white">
                  {activeDatum.count.toLocaleString('en-IN')}
                </span>{' '}
                {unit}
              </>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                Peak {max.toLocaleString('en-IN')} {unit} on {formatDay(data[maxIdx].date)}
              </span>
            )}
          </p>

          <div className="relative mt-2 h-36">
            {/* Recessive hairline at the peak value */}
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-slate-100 dark:border-slate-800" />
            <span className="pointer-events-none absolute -top-2 left-0 bg-white pr-1 text-[10px] tabular-nums text-slate-500 dark:bg-slate-900 dark:text-slate-400">
              {max.toLocaleString('en-IN')}
            </span>

            <div
              className="flex h-full items-end gap-[2px] border-b border-slate-200 dark:border-slate-700"
              role="group"
              aria-label={`${title}, daily ${unit}`}
              onMouseLeave={() => setActive(null)}
            >
              {data.map((d, i) => {
                const pct = max > 0 ? (d.count / max) * 100 : 0
                const isActive = active === i
                return (
                  <button
                    key={d.date}
                    type="button"
                    aria-label={`${formatDay(d.date)}: ${d.count} ${unit}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="group flex h-full flex-1 items-end justify-center rounded-sm outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-slate-800"
                  >
                    <span
                      className={`block w-full max-w-[24px] rounded-t-[4px] transition-colors ${
                        isActive
                          ? 'bg-indigo-800 dark:bg-indigo-300'
                          : 'bg-indigo-600 dark:bg-indigo-400'
                      }`}
                      style={{ height: d.count > 0 ? `max(${pct}%, 3px)` : '0px' }}
                    />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-1.5 flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <span>{formatDay(data[0].date)}</span>
            <span>{formatDay(data[data.length - 1].date)}</span>
          </div>
        </div>
      )}
    </section>
  )
}
