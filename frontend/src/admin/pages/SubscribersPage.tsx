import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { Download, Search, CheckCircle2 } from 'lucide-react'

interface SubscriberItem {
  _id: string
  email: string
  source: string
  status: string
  consentAt: string
}

export const SubscribersPage: React.FC = () => {
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchApi<{ data: SubscriberItem[] }>('/api/admin/subscribers')
      .then((res) => {
        setSubscribers(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [])

  const handleExportCsv = () => {
    window.open('/api/admin/subscribers/export', '_blank')
  }

  const filtered = subscribers.filter((s) =>
    s.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Newsletter Subscribers
          </h1>
          <p className="text-xs text-slate-500">
            Registered students and parents opted-in for syllabus updates, exams, and new solution alerts.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Download className="h-4 w-4" />
          <span>Export Subscribers CSV</span>
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <span className="text-xs text-slate-400">Total: {subscribers.length} subscribers</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Email Address</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Source</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Status</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Opt-in Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-400">Loading subscriber list...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-400">No subscribers found.</td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3.5 font-bold text-slate-900 dark:text-white">{s.email}</td>
                  <td className="p-3.5 capitalize text-slate-500">{s.source}</td>
                  <td className="p-3.5">
                    <span className="flex items-center gap-1 font-semibold text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Subscribed
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-400">
                    {new Date(s.consentAt).toLocaleString()}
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
