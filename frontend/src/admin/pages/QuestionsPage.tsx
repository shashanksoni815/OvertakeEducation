import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Edit3,
  Plus,
  Sigma,
  Trash2,
  X,
} from 'lucide-react'
import { TextBlockEditor } from '@/admin/editor/TextBlockEditor'
import { MathBlockEditor } from '@/admin/editor/MathBlockEditor'
import { TextBlockRenderer } from '@/components/content/BlockRenderer'
import { ORDERED_CLASS_LEVELS, SUBJECTS } from '@/data/curriculum'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

interface AdminQuizOption {
  id: string
  markdown: string
  isCorrect: boolean
}

interface AdminQuizQuestion {
  _id: string
  questionMarkdown: string
  options: AdminQuizOption[]
  explanationMarkdown: string
  classSlug: string
  subjectSlug: string
  chapterSlug?: string
  difficulty: 'easy' | 'medium' | 'hard'
  isSample?: boolean
  status: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived'
  updatedAt: string
}

const DEFAULT_OPTIONS: AdminQuizOption[] = [
  { id: 'a', markdown: '', isCorrect: true },
  { id: 'b', markdown: '', isCorrect: false },
  { id: 'c', markdown: '', isCorrect: false },
  { id: 'd', markdown: '', isCorrect: false },
]

const OPTION_IDS = ['a', 'b', 'c', 'd', 'e', 'f']

export const QuestionsPage: React.FC = () => {
  const role = useAuthStore((s) => s.user?.role)
  const canPublish = role === 'admin' || role === 'superadmin'

  const [questions, setQuestions] = useState<AdminQuizQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [filterClass, setFilterClass] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [questionMarkdown, setQuestionMarkdown] = useState('')
  const [options, setOptions] = useState<AdminQuizOption[]>(DEFAULT_OPTIONS)
  const [explanationMarkdown, setExplanationMarkdown] = useState('')
  const [classSlug, setClassSlug] = useState('class-10')
  const [subjectSlug, setSubjectSlug] = useState('maths')
  const [chapterSlug, setChapterSlug] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [status, setStatus] = useState<'draft' | 'in_review' | 'published' | 'archived'>('draft')

  const [mathHelperOpen, setMathHelperOpen] = useState(false)
  const [helperLatex, setHelperLatex] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const loadQuestions = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterClass) params.set('classSlug', filterClass)
      if (filterStatus) params.set('status', filterStatus)
      const qs = params.toString()
      const res = await fetchApi<{ data: AdminQuizQuestion[] }>(
        `/api/admin/quiz-questions${qs ? `?${qs}` : ''}`,
      )
      setQuestions(res.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quiz questions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClass, filterStatus])

  const openCreate = () => {
    setEditingId(null)
    setQuestionMarkdown('')
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })))
    setExplanationMarkdown('')
    setClassSlug('class-10')
    setSubjectSlug('maths')
    setChapterSlug('')
    setDifficulty('medium')
    setStatus('draft')
    setError(null)
    setFormOpen(true)
  }

  const openEdit = (q: AdminQuizQuestion) => {
    setEditingId(q._id)
    setQuestionMarkdown(q.questionMarkdown)
    setOptions(q.options.map((o) => ({ ...o })))
    setExplanationMarkdown(q.explanationMarkdown)
    setClassSlug(q.classSlug)
    setSubjectSlug(q.subjectSlug)
    setChapterSlug(q.chapterSlug || '')
    setDifficulty(q.difficulty)
    setStatus(q.status === 'scheduled' ? 'published' : q.status)
    setError(null)
    setFormOpen(true)
  }

  const handleCorrectSelect = (idx: number) => {
    setOptions((prev) =>
      prev.map((opt, i) => ({
        ...opt,
        isCorrect: i === idx,
      })),
    )
  }

  const handleOptionChange = (idx: number, markdown: string) => {
    setOptions((prev) =>
      prev.map((opt, i) => (i === idx ? { ...opt, markdown } : opt)),
    )
  }

  const handleAddOption = () => {
    if (options.length >= 6) return
    const nextId = OPTION_IDS[options.length] || `opt${options.length + 1}`
    setOptions((prev) => [...prev, { id: nextId, markdown: '', isCorrect: false }])
  }

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return
    setOptions((prev) => {
      const next = prev.filter((_, i) => i !== idx)
      if (!next.some((o) => o.isCorrect) && next[0]) {
        next[0] = { ...next[0], isCorrect: true }
      }
      return next
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccessMsg(null)

    try {
      const url = editingId
        ? `/api/admin/quiz-questions/${editingId}`
        : '/api/admin/quiz-questions'
      await fetchApi(url, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          questionMarkdown,
          options,
          explanationMarkdown,
          classSlug,
          subjectSlug,
          chapterSlug: chapterSlug.trim() || null,
          difficulty,
          status,
        }),
      })
      setSuccessMsg(editingId ? 'Question updated successfully.' : 'Question created successfully.')
      setFormOpen(false)
      await loadQuestions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed while saving question.')
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (
    id: string,
    nextStatus: 'draft' | 'in_review' | 'published' | 'archived',
  ) => {
    setError(null)
    try {
      await fetchApi(`/api/admin/quiz-questions/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      })
      await loadQuestions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await fetchApi(`/api/admin/quiz-questions/${id}`, { method: 'DELETE' })
      await loadQuestions()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive question.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Quiz Question Bank
          </h1>
          <p className="text-xs text-slate-500">
            Author NCERT practice questions (KaTeX supported) for Question of the Day and Chapter Quick Quizzes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>New Question</span>
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Classes</option>
          {ORDERED_CLASS_LEVELS.map((lvl) => (
            <option key={lvl} value={`class-${lvl}`}>
              Class {lvl}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="in_review">In Review</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Create / Edit Modal Panel */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-900 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'Edit Quiz Question' : 'Author New Quiz Question'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Class
              </label>
              <select
                value={classSlug}
                onChange={(e) => setClassSlug(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {ORDERED_CLASS_LEVELS.map((lvl) => (
                  <option key={lvl} value={`class-${lvl}`}>
                    Class {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Subject
              </label>
              <select
                value={subjectSlug}
                onChange={(e) => setSubjectSlug(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Chapter Slug (optional)
              </label>
              <input
                type="text"
                value={chapterSlug}
                onChange={(e) => setChapterSlug(e.target.value)}
                placeholder="e.g. chapter-1-real-numbers"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Toggleable Math Formula Helper reusing Phase 4 MathBlockEditor */}
          <div>
            <button
              type="button"
              onClick={() => setMathHelperOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <Sigma className="h-3.5 w-3.5 text-indigo-600" />
              <span>{mathHelperOpen ? 'Hide LaTeX Formula Helper' : 'Open LaTeX Formula Helper'}</span>
            </button>
            {mathHelperOpen && (
              <div className="mt-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <MathBlockEditor
                  latex={helperLatex}
                  displayMode={false}
                  onChange={(val) => setHelperLatex(val)}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (helperLatex.trim()) {
                      setQuestionMarkdown((prev) => `${prev} $${helperLatex.trim()}$`.trim())
                    }
                  }}
                  className="mt-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                >
                  Insert $...$ into Question
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Question Prompt (Markdown + $KaTeX$)
              </label>
              <TextBlockEditor value={questionMarkdown} onChange={setQuestionMarkdown} />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Question Preview
              </p>
              <TextBlockRenderer markdown={questionMarkdown || '*Type question markdown on the left...*'} />
            </div>
          </div>

          {/* Options 2..6 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Options (2–6, pick exactly 1 correct option)
              </label>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  + Add Option
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div
                key={opt.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={opt.isCorrect}
                    onChange={() => handleCorrectSelect(idx)}
                  />
                  <span className="uppercase">{opt.id}</span>
                </label>
                <input
                  type="text"
                  required
                  value={opt.markdown}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Option ${opt.id.toUpperCase()} text / $formula$`}
                  className="min-h-[40px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    className="text-xs font-bold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Explanation (shown after answer check)
              </label>
              <TextBlockEditor value={explanationMarkdown} onChange={setExplanationMarkdown} />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Explanation Preview
              </p>
              <TextBlockRenderer markdown={explanationMarkdown || '*Type explanation markdown...*'} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'draft' | 'in_review' | 'published' | 'archived')
              }
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="draft">Draft</option>
              <option value="in_review">Submit for Review</option>
              {canPublish && <option value="published">Publish</option>}
              {canPublish && <option value="archived">Archived</option>}
            </select>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Validating & Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      )}

      {/* Question List */}
      <div className="space-y-3">
        {loading ? (
          <p className="text-xs text-slate-400">Loading quiz bank...</p>
        ) : questions.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No questions match the selected filters yet.
          </p>
        ) : (
          questions.map((q) => (
            <div
              key={q._id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {q.classSlug} • {q.subjectSlug}
                    </span>
                    {q.chapterSlug && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {q.chapterSlug}
                      </span>
                    )}
                    <span className="rounded bg-slate-100 px-2 py-0.5 uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {q.status}
                    </span>
                    {q.isSample && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">
                        Sample
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-slate-900 dark:text-slate-100">
                    <TextBlockRenderer markdown={q.questionMarkdown} />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(canPublish || q.status !== 'published') && (
                    <button
                      type="button"
                      onClick={() => openEdit(q)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canPublish && q.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(q._id, 'published')}
                      className="min-h-[36px] rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Publish
                    </button>
                  )}
                  {canPublish && (
                    <button
                      type="button"
                      onClick={() => handleDelete(q._id)}
                      aria-label="Archive question"
                      className="min-h-[36px] rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
export default QuestionsPage
