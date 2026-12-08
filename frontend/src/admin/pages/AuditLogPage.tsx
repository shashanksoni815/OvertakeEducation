import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'

interface AuditLogItem {
  _id: string
  actor: {
    name?: string
    email?: string
    role?: string
  }
  action: string
  targetType: string
  targetId?: string
  summary: string
  ip?: string
  timestamp: string
}

export const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState('')

  useEffect(() => {
    fetchApi<{ data: AuditLogItem[] }>(
      `/api/admin/audit-logs?action=${encodeURIComponent(actionFilter)}`
    )
      .then((res) => {
        setLogs(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [actionFilter])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Platform Audit Logs
            </h1>
            <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase tracking-wider dark:bg-rose-950 dark:text-rose-300">
              Superadmin Only
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Immutable tracking of administrative operations, role promotions, and deletions.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter by action keyword (e.g. solution, role, delete)..."
          className="max-w-md w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
        />
        <span className="text-xs text-slate-400">Showing {logs.length} logged events</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Timestamp</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Admin Actor</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Action</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Target Type</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Summary & Event Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">Loading audit trail...</td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">No events found matching filter.</td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {log.actor?.name || log.actor?.email || 'System'}
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize">{log.actor?.role}</div>
                  </td>
                  <td className="p-3.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600 dark:text-slate-300">{log.targetType}</td>
                  <td className="p-3.5 font-medium text-slate-900 dark:text-slate-100">
                    {log.summary}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
