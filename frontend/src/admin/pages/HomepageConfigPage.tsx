import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import {
  Save,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Calendar,
  Plus,
  Trash2,
} from 'lucide-react'
import { ORDERED_CLASS_LEVELS } from '@/data/curriculum'
import type { ExamDateItem } from '@/types/content'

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

  const [examDates, setExamDates] = useState<ExamDateItem[]>([])
  const [examName, setExamName] = useState('')
  const [examDateStr, setExamDateStr] = useState('')
  const [examClassLevel, setExamClassLevel] = useState(10)
  const [examBoard, setExamBoard] = useState<string>('')
  const [examSaving, setExamSaving] = useState(false)

  const loadExamDates = async () => {
    try {
      const res = await fetchApi<{ data: ExamDateItem[] }>('/api/admin/exam-dates')
      setExamDates(res.data || [])
    } catch (err) {
      console.error(err)
    }
  }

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
    void loadExamDates()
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

      {/* Exam Dates Countdown Manager */}
      <div className="mt-10 space-y-4 border-t border-slate-200 pt-8 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Exam Countdown Milestones
            </h2>
            <p className="text-xs text-slate-500">
              Manage official or practice exam dates displayed on Home and Student Dashboards. Past dates hide automatically.
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!examName.trim() || !examDateStr) return
            setExamSaving(true)
            try {
              await fetchApi('/api/admin/exam-dates', {
                method: 'POST',
                body: JSON.stringify({
                  name: examName.trim(),
                  examDate: examDateStr,
                  classLevel: examClassLevel,
                  board: examBoard || null,
                  enabled: true,
                }),
              })
              setExamName('')
              setExamDateStr('')
              await loadExamDates()
            } catch (err: unknown) {
              alert(err instanceof Error ? err.message : 'Failed to save exam date')
            } finally {
              setExamSaving(false)
            }
          }}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900"
        >
          <input
            type="text"
            required
            placeholder="Milestone / Exam Name (e.g. CBSE Class 10 Maths Exam)"
            value={examName}
            onChange={(e) => setExamName(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:col-span-5 dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="date"
            required
            value={examDateStr}
            onChange={(e) => setExamDateStr(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:col-span-3 dark:border-slate-700 dark:bg-slate-800"
          />
          <select
            value={examClassLevel}
            onChange={(e) => setExamClassLevel(Number(e.target.value))}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold sm:col-span-2 dark:border-slate-700 dark:bg-slate-800"
          >
            {ORDERED_CLASS_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                Class {lvl}
              </option>
            ))}
          </select>
          <select
            value={examBoard}
            onChange={(e) => setExamBoard(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold sm:col-span-2 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Boards</option>
            <option value="cbse">CBSE</option>
            <option value="mp-board">MP Board</option>
          </select>
          <div className="sm:col-span-12">
            <button
              type="submit"
              disabled={examSaving}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{examSaving ? 'Adding...' : 'Add Exam Milestone'}</span>
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {examDates.map((item) => (
            <div
              key={item._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">{item.name}</p>
                <p className="text-[11px] text-slate-500">
                  Class {item.classLevel} {item.board ? `• ${item.board.toUpperCase()}` : '• All Boards'} •{' '}
                  {new Date(item.examDate).toISOString().slice(0, 10)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={async () => {
                      await fetchApi(`/api/admin/exam-dates/${item._id}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                          name: item.name,
                          examDate: item.examDate,
                          classLevel: item.classLevel,
                          board: item.board ?? null,
                          enabled: !item.enabled,
                          notes: item.notes,
                        }),
                      })
                      await loadExamDates()
                    }}
                  />
                  <span>{item.enabled ? 'Enabled' : 'Disabled'}</span>
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    await fetchApi(`/api/admin/exam-dates/${item._id}`, { method: 'DELETE' })
                    await loadExamDates()
                  }}
                  aria-label={`Delete ${item.name}`}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
