import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { Trash2, Inbox } from 'lucide-react'

interface MessageItem {
  _id: string
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'in_progress' | 'resolved'
  createdAt: string
}

export const MessagesPage: React.FC = () => {
  const [messages, setMessages] = useState<MessageItem[]>([])
  const [loading, setLoading] = useState(true)

  const loadMessages = () => {
    fetchApi<{ data: MessageItem[] }>('/api/admin/messages')
      .then((res) => {
        setMessages(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadMessages()
  }, [])

  const handleUpdateStatus = async (id: string, status: MessageItem['status']) => {
    try {
      await fetchApi(`/api/admin/messages/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setMessages((prev) => prev.map((m) => (m._id === id ? { ...m, status } : m)))
    } catch (err: any) {
      alert(`Failed to update status: ${err.message}`)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this message inquiry?')) return
    try {
      await fetchApi(`/api/admin/messages/${id}`, { method: 'DELETE' })
      setMessages((prev) => prev.filter((m) => m._id !== id))
    } catch (err: any) {
      alert(`Failed to delete message: ${err.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Contact Messages & Inquiries
          </h1>
          <p className="text-xs text-slate-500">
            Messages and feedback submitted by students and parents via the public contact form.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">Loading student messages...</p>
        ) : messages.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center dark:border-slate-800">
            <Inbox className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-xs text-slate-500">No contact messages received yet.</p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{m.name}</span>
                    <span className="text-xs text-slate-400">({m.email})</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        m.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : m.status === 'in_progress'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <h3 className="mt-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                    Subject: {m.subject}
                  </h3>
                </div>

                <span className="text-[11px] text-slate-400">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                {m.message}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleUpdateStatus(m._id, 'in_progress')}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
                  >
                    Mark In Progress
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(m._id, 'resolved')}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    Mark Resolved
                  </button>
                </div>

                <button
                  onClick={() => handleDelete(m._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  title="Delete message"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
