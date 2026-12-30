import { useEffect, useState } from 'react'
import { Calendar, Plus, Trash2 } from 'lucide-react'
import { fetchApi } from '@/lib/api'
import { ORDERED_CLASS_LEVELS } from '@/data/curriculum'
import type { ExamDateItem } from '@/types/content'

/** Exam countdown milestones shown on the homepage and student dashboard. */
export function ExamDatesManager() {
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
    void loadExamDates()
  }, [])

  return (
      <div className="space-y-4">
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
  )
}
