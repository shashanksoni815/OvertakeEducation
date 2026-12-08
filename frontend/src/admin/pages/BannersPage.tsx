import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { Megaphone, Plus, Trash2, Edit2 } from 'lucide-react'

interface BannerItem {
  _id: string
  text: string
  link?: string
  type: 'info' | 'warning' | 'success'
  enabled: boolean
  startsAt?: string
  endsAt?: string
}

export const BannersPage: React.FC = () => {
  const [banners, setBanners] = useState<BannerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editingBanner, setEditingBanner] = useState<Partial<BannerItem> | null>(null)
  const [saving, setSaving] = useState(false)

  const loadBanners = () => {
    fetchApi<{ data: BannerItem[] }>('/api/admin/banners')
      .then((res) => {
        setBanners(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadBanners()
  }, [])

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBanner || !editingBanner.text?.trim()) return

    try {
      setSaving(true)
      const isEdit = Boolean(editingBanner._id)
      const url = isEdit ? `/api/admin/banners/${editingBanner._id}` : '/api/admin/banners'
      const method = isEdit ? 'PUT' : 'POST'

      await fetchApi(url, {
        method,
        body: JSON.stringify(editingBanner),
      })

      setEditingBanner(null)
      loadBanners()
    } catch (err: any) {
      alert(`Failed to save banner: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this announcement banner?')) return
    try {
      await fetchApi(`/api/admin/banners/${id}`, { method: 'DELETE' })
      setBanners((prev) => prev.filter((b) => b._id !== id))
    } catch (err: any) {
      alert(`Failed to delete banner: ${err.message}`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Announcement Banners
          </h1>
          <p className="text-xs text-slate-500">
            Top-of-page notifications for board exam dates, updates, and major feature announcements.
          </p>
        </div>

        <button
          onClick={() =>
            setEditingBanner({
              text: '',
              type: 'info',
              enabled: true,
            })
          }
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>New Banner</span>
        </button>
      </div>

      {/* Banners List */}
      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-400 py-6">Loading announcements...</p>
        ) : banners.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center dark:border-slate-800">
            <Megaphone className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-xs text-slate-500">No announcement banners configured.</p>
          </div>
        ) : (
          banners.map((b) => (
            <div
              key={b._id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    b.type === 'warning'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : b.type === 'success'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                  }`}
                >
                  {b.type}
                </span>

                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{b.text}</p>
                  {b.link && <p className="text-[11px] text-indigo-500">{b.link}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    b.enabled
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                  }`}
                >
                  {b.enabled ? 'Live' : 'Disabled'}
                </span>

                <button
                  onClick={() => setEditingBanner(b)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(b._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Modal */}
      {editingBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setEditingBanner(null)} />
          <form
            onSubmit={handleSaveBanner}
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 space-y-4"
          >
            <h3 className="font-bold text-slate-900 dark:text-white">
              {editingBanner._id ? 'Edit Banner' : 'Create Banner'}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Announcement Message*
              </label>
              <input
                type="text"
                required
                value={editingBanner.text || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, text: e.target.value })}
                placeholder="e.g. CBSE Class 10 Board Exam 2026 Sample Papers Released!"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Link URL (Optional)
              </label>
              <input
                type="text"
                value={editingBanner.link || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, link: e.target.value })}
                placeholder="/ncert-solutions/class-10/maths"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Type Style
                </label>
                <select
                  value={editingBanner.type || 'info'}
                  onChange={(e) => setEditingBanner({ ...editingBanner, type: e.target.value as any })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="info">Info (Indigo)</option>
                  <option value="warning">Alert (Amber)</option>
                  <option value="success">Success (Teal)</option>
                </select>
              </div>

              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingBanner.enabled ?? true}
                    onChange={(e) => setEditingBanner({ ...editingBanner, enabled: e.target.checked })}
                    className="h-4 w-4 rounded text-indigo-600"
                  />
                  <span>Active Live</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Save Banner
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
