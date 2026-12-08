import React, { useEffect, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import type { ContentBlock } from '@/types/content'
import { BlockEditor } from '../editor/BlockEditor'
import { LiveSolutionPreview } from '../editor/LiveSolutionPreview'
import { RevisionHistoryDrawer, type SolutionRevisionItem } from '../components/RevisionHistoryDrawer'
import {
  Save,
  Send,
  Eye,
  History,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

export const SolutionEditorPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const { user } = useAuthStore()

  // Selected solution ID (if editing existing)
  const [solutionId, setSolutionId] = useState<string | null>(searchParams.get('solutionId') || null)
  const [exerciseId, setExerciseId] = useState<string>('')

  // Solution Form State
  const [questionNumber, setQuestionNumber] = useState<number>(1)
  const [questionText, setQuestionText] = useState<string>('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [marks, setMarks] = useState<number>(3)
  const [status, setStatus] = useState<'draft' | 'in_review' | 'scheduled' | 'published' | 'archived'>('draft')
  const [scheduledDate, setScheduledDate] = useState<string>('')
  const [hints, setHints] = useState<string[]>([])
  const [hintInput, setHintInput] = useState<string>('')
  const [formulasUsed, setFormulasUsed] = useState<string[]>([])
  const [formulaInput, setFormulaInput] = useState<string>('')
  const [commonMistakes, setCommonMistakes] = useState<string[]>([])
  const [mistakeInput, setMistakeInput] = useState<string>('')
  const [blocks, setBlocks] = useState<ContentBlock[]>([
    { id: 'b1', type: 'text', markdown: 'State the given values and formula.' },
    { id: 'b2', type: 'finalAnswer', markdown: 'Final answer statement.' },
  ])
  const [version, setVersion] = useState<number>(1)

  // UI state
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')
  const [revisionsDrawerOpen, setRevisionsDrawerOpen] = useState(false)
  const [revisions, setRevisions] = useState<SolutionRevisionItem[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [validationIssues, setValidationIssues] = useState<Array<{ field: string; message: string }>>([])

  // Load existing solution if solutionId is provided
  useEffect(() => {
    if (!solutionId) return

    fetchApi<{ data: { solution: any; revisions: SolutionRevisionItem[] } }>(
      `/api/admin/solutions/${solutionId}`
    )
      .then((res) => {
        const s = res.data.solution
        setExerciseId(s.exerciseId)
        setQuestionNumber(s.questionNumber)
        setQuestionText(s.questionText || '')
        setDifficulty(s.difficulty || 'medium')
        setMarks(s.marks || 3)
        setStatus(s.status || 'draft')
        setHints(s.hints || [])
        setFormulasUsed(s.formulasUsed || [])
        setCommonMistakes(s.commonMistakes || [])
        setBlocks(s.blocks || [])
        setVersion(s.version || 1)
        setRevisions(res.data.revisions || [])
      })
      .catch((err) => {
        alert(`Failed to load solution: ${err.message}`)
      })
  }, [solutionId])

  // Client-side quick publish validation
  const clientValidation = useMemo(() => {
    const issues: string[] = []
    if (!questionText.trim()) issues.push('Question statement cannot be empty')
    if (blocks.length === 0) issues.push('Must have at least one explanation block')
    if (!blocks.some((b) => b.type === 'finalAnswer')) issues.push('Must include a Final Answer block')

    blocks.forEach((b, i) => {
      if (b.type === 'image' && (!b.alt || !b.alt.trim())) {
        issues.push(`Block #${i + 1} (Image) requires descriptive alt text for accessibility & SEO`)
      }
    })

    return issues
  }, [questionText, blocks])

  const handleSave = async (targetStatus?: typeof status) => {
    try {
      setIsSaving(true)
      setSaveMessage(null)
      setValidationIssues([])

      const saveStatus = targetStatus || status

      const payload = {
        exerciseId: exerciseId || '000000000000000000000000', // fallback if blank in prototype
        questionNumber: Number(questionNumber),
        questionText,
        difficulty,
        marks: Number(marks),
        status: saveStatus,
        publishedAt: saveStatus === 'scheduled' && scheduledDate ? new Date(scheduledDate).toISOString() : undefined,
        hints,
        formulasUsed,
        commonMistakes,
        blocks: blocks.map((b) => ({
          ...b,
          content: b.type === 'text' ? b.markdown : undefined,
          answer: b.type === 'finalAnswer' ? b.markdown : undefined,
        })),
        version,
      }

      const method = solutionId ? 'PUT' : 'POST'
      const endpoint = solutionId ? `/api/admin/solutions/${solutionId}` : '/api/admin/solutions'

      const res = await fetchApi<{ data: any; message: string }>(endpoint, {
        method,
        body: JSON.stringify(payload),
      })

      setSaveMessage(res.message || 'Saved successfully!')
      if (!solutionId && res.data?._id) {
        setSolutionId(res.data._id)
      }
      setVersion((prev) => prev + 1)
      if (targetStatus) setStatus(targetStatus)
      setTimeout(() => setSaveMessage(null), 3500)
    } catch (err: any) {
      if (err.status === 409) {
        alert('Conflict detected: This solution was updated by another user. Please reload the page to get the latest version.')
      } else if (err.status === 400 && err.message?.includes('Validation')) {
        setValidationIssues([{ field: 'server', message: err.message }])
      } else {
        alert(`Save failed: ${err.message}`)
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handleRestoreRevision = async (revisionId: string) => {
    if (!solutionId) return
    try {
      setIsRestoring(true)
      const res = await fetchApi<{ data: any; message: string }>(
        `/api/admin/solutions/${solutionId}/revisions/${revisionId}/restore`,
        { method: 'POST' }
      )
      setBlocks(res.data.blocks || [])
      setVersion(res.data.version)
      setRevisionsDrawerOpen(false)
      alert(res.message || 'Revision restored!')
    } catch (err: any) {
      alert(`Restore failed: ${err.message}`)
    } finally {
      setIsRestoring(false)
    }
  }

  const addHint = () => {
    if (hintInput.trim()) {
      setHints([...hints, hintInput.trim()])
      setHintInput('')
    }
  }

  const addFormula = () => {
    if (formulaInput.trim()) {
      setFormulasUsed([...formulasUsed, formulaInput.trim()])
      setFormulaInput('')
    }
  }

  const addMistake = () => {
    if (mistakeInput.trim()) {
      setCommonMistakes([...commonMistakes, mistakeInput.trim()])
      setMistakeInput('')
    }
  }

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {solutionId ? `Edit Question ${questionNumber}` : 'Create New Solution'}
            </h1>
            <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              v{version}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Formulate step-by-step solutions using text, LaTeX math, diagrams, tables, and final answers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Revisions Button */}
          {solutionId && (
            <button
              onClick={() => setRevisionsDrawerOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <History className="h-4 w-4" />
              <span>History ({revisions.length})</span>
            </button>
          )}

          {/* Toggle Tab */}
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              onClick={() => setActiveTab('editor')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'editor'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Block Editor
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Eye className="inline h-3.5 w-3.5 mr-1" /> Student Preview
            </button>
          </div>

          {/* Save Draft */}
          <button
            onClick={() => handleSave('draft')}
            disabled={isSaving}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Save className="h-4 w-4" />
            <span>Save Draft</span>
          </button>

          {/* Submit For Review (Editors) or Publish (Admin+) */}
          {user?.role === 'editor' ? (
            <button
              onClick={() => handleSave('in_review')}
              disabled={isSaving}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Submit for Review</span>
            </button>
          ) : (
            <button
              onClick={() => handleSave('published')}
              disabled={isSaving || clientValidation.length > 0}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Publish Solution</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Notice */}
      {saveMessage && (
        <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* Validation Banner if blockers exist */}
      {(clientValidation.length > 0 || validationIssues.length > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 font-bold text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4" />
            <span>Publish Checklist Requirements:</span>
          </div>
          <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-amber-700 dark:text-amber-400">
            {clientValidation.map((issue, idx) => (
              <li key={idx}>{issue}</li>
            ))}
            {validationIssues.map((v, idx) => (
              <li key={`v-${idx}`}>{v.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Metadata Configuration Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Question Parameters & Metadata
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Question Number*
            </label>
            <input
              type="number"
              min={1}
              value={questionNumber}
              onChange={(e) => setQuestionNumber(Number(e.target.value) || 1)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Difficulty Tier
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Marks Weightage
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value) || 1)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Publish Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              disabled={user?.role === 'editor'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white disabled:opacity-50"
            >
              <option value="draft">Draft</option>
              <option value="in_review">In Review</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            {status === 'scheduled' && (
              <input
                type="datetime-local"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs dark:bg-slate-800 dark:border-slate-700"
              />
            )}
          </div>
        </div>

        {/* Question Statement Prompt */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Question Statement / Problem Prompt*
          </label>
          <textarea
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            rows={2}
            placeholder="e.g. Use Euclid's division algorithm to find the HCF of 135 and 225."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>

        {/* Quick Tags: Formulas, Hints, Common Mistakes */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 pt-2">
          {/* Formulas */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Key Formulas Used
            </label>
            <div className="flex gap-1.5 mb-2">
              <input
                type="text"
                value={formulaInput}
                onChange={(e) => setFormulaInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFormula())}
                placeholder="a = bq + r"
                className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs dark:bg-slate-800 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={addFormula}
                className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {formulasUsed.map((f, i) => (
                <span
                  key={i}
                  className="rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-mono text-purple-700 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1"
                >
                  {f}
                  <button onClick={() => setFormulasUsed(formulasUsed.filter((_, idx) => idx !== i))}>×</button>
                </span>
              ))}
            </div>
          </div>

          {/* Hints */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Helpful Hints
            </label>
            <div className="flex gap-1.5 mb-2">
              <input
                type="text"
                value={hintInput}
                onChange={(e) => setHintInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addHint())}
                placeholder="Start with larger number 225"
                className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs dark:bg-slate-800 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={addHint}
                className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {hints.map((h, i) => (
                <span
                  key={i}
                  className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1"
                >
                  {h}
                  <button onClick={() => setHints(hints.filter((_, idx) => idx !== i))}>×</button>
                </span>
              ))}
            </div>
          </div>

          {/* Common Mistakes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Common Mistakes
            </label>
            <div className="flex gap-1.5 mb-2">
              <input
                type="text"
                value={mistakeInput}
                onChange={(e) => setMistakeInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMistake())}
                placeholder="Confusing divisor with remainder"
                className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs dark:bg-slate-800 dark:border-slate-700"
              />
              <button
                type="button"
                onClick={addMistake}
                className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {commonMistakes.map((m, i) => (
                <span
                  key={i}
                  className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1"
                >
                  {m}
                  <button onClick={() => setCommonMistakes(commonMistakes.filter((_, idx) => idx !== i))}>×</button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Editor & Preview Area */}
      {activeTab === 'editor' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Step-by-Step Solution Blocks
            </h2>
            <span className="text-xs text-slate-400">
              Drag by the handles to reorder steps. Final answer block must be included.
            </span>
          </div>

          <BlockEditor blocks={blocks} onChange={setBlocks} />
        </div>
      ) : (
        <LiveSolutionPreview
          questionNumber={questionNumber}
          questionText={questionText}
          difficulty={difficulty}
          marks={marks}
          hints={hints}
          formulasUsed={formulasUsed}
          commonMistakes={commonMistakes}
          blocks={blocks}
        />
      )}

      {/* Revision History Drawer */}
      <RevisionHistoryDrawer
        isOpen={revisionsDrawerOpen}
        onClose={() => setRevisionsDrawerOpen(false)}
        revisions={revisions}
        currentVersion={version}
        onRestore={handleRestoreRevision}
        isRestoring={isRestoring}
      />
    </div>
  )
}
