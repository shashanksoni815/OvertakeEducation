import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { Save, CheckCircle2, ArrowUp, ArrowDown } from 'lucide-react'

interface HomepageSection {
  id: string
  name: string
  enabled: boolean
  order: number
}

export const HomepageConfigPage: React.FC = () => {
  const [sections, setSections] = useState<HomepageSection[]>([
    { id: 'hero', name: 'Hero Section & Search', enabled: true, order: 1 },
    { id: 'classes', name: 'Class Selector Grid', enabled: true, order: 2 },
    { id: 'popular', name: 'Popular NCERT Solutions', enabled: true, order: 3 },
    { id: 'features', name: 'Platform Pillars & Features', enabled: true, order: 4 },
    { id: 'boardToggle', name: 'CBSE / MP Board Switcher', enabled: true, order: 5 },
  ])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetchApi<{ data: { sections: HomepageSection[] } }>('/api/admin/homepage')
      .then((res) => {
        if (res.data?.sections) setSections(res.data.sections)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [])

  const handleToggle = (id: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    )
  }

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1
    if (nextIndex < 0 || nextIndex >= sections.length) return
    const reordered = [...sections]
    const temp = reordered[index]
    reordered[index] = reordered[nextIndex]
    reordered[nextIndex] = temp
    setSections(reordered.map((s, i) => ({ ...s, order: i + 1 })))
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      setSuccess(false)
      await fetchApi('/api/admin/homepage', {
        method: 'PUT',
        body: JSON.stringify({ sections }),
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err: any) {
      alert(`Failed to save layout: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Homepage Layout & Sections
          </h1>
          <p className="text-xs text-slate-500">
            Reorder and toggle visibility of homepage content modules.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Order'}</span>
        </button>
      </div>

      {success && (
        <div className="rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>Homepage section arrangement updated successfully!</span>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-400 py-6">Loading sections...</p>
        ) : (
          sections.map((section, index) => (
          <div
            key={section.id}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {index + 1}
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{section.name}</p>
                <p className="text-[11px] text-slate-400">ID: {section.id}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={section.enabled}
                  onChange={() => handleToggle(section.id)}
                  className="h-4 w-4 rounded text-indigo-600"
                />
                <span className={section.enabled ? 'text-emerald-600' : 'text-slate-400'}>
                  {section.enabled ? 'Visible' : 'Hidden'}
                </span>
              </label>

              <div className="flex items-center gap-1 border-l border-slate-200 pl-3 dark:border-slate-800">
                <button
                  onClick={() => handleMove(index, 'up')}
                  disabled={index === 0}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleMove(index, 'down')}
                  disabled={index === sections.length - 1}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
          ))
        )}
      </div>
    </div>
  )
}
