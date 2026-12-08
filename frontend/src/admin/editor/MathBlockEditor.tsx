import React, { useMemo } from 'react'
import katex from 'katex'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface MathBlockEditorProps {
  latex: string
  displayMode?: boolean
  onChange: (latex: string, displayMode?: boolean) => void
}

const COMMON_SYMBOLS = [
  { label: '√x', code: '\\sqrt{x}' },
  { label: 'a/b', code: '\\frac{a}{b}' },
  { label: 'x²', code: 'x^2' },
  { label: 'xₙ', code: 'x_n' },
  { label: '±', code: '\\pm' },
  { label: '≠', code: '\\neq' },
  { label: '≤', code: '\\leq' },
  { label: '≥', code: '\\geq' },
  { label: 'θ', code: '\\theta' },
  { label: 'π', code: '\\pi' },
  { label: '∑', code: '\\sum_{i=1}^{n}' },
  { label: '∫', code: '\\int_{a}^{b}' },
]

export const MathBlockEditor: React.FC<MathBlockEditorProps> = ({
  latex,
  displayMode = true,
  onChange,
}) => {
  const insertSymbol = (code: string) => {
    onChange(`${latex} ${code}`)
  }

  const { renderedHtml, error } = useMemo(() => {
    if (!latex || !latex.trim()) {
      return { renderedHtml: '', error: null }
    }
    try {
      const html = katex.renderToString(latex, {
        displayMode,
        throwOnError: true,
      })
      return { renderedHtml: html, error: null }
    } catch (err: any) {
      return { renderedHtml: '', error: err.message || 'LaTeX syntax error' }
    }
  }, [latex, displayMode])

  return (
    <div className="space-y-3">
      {/* Symbol Shortcuts Bar */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        {COMMON_SYMBOLS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => insertSymbol(s.code)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {s.label}
          </button>
        ))}

        <label className="ml-auto flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
          <input
            type="checkbox"
            checked={displayMode}
            onChange={(e) => onChange(latex, e.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>Display Mode (Centered)</span>
        </label>
      </div>

      {/* LaTeX Input */}
      <div>
        <textarea
          value={latex}
          onChange={(e) => onChange(e.target.value, displayMode)}
          rows={3}
          placeholder="e.g. \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}"
          className="w-full font-mono text-xs rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900"
        />
      </div>

      {/* Live KaTeX Validation & Render */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-500">Live KaTeX Render</span>
          {error ? (
            <span className="flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5" /> Parse Error
            </span>
          ) : latex.trim() ? (
            <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-3.5 w-3.5" /> Valid LaTeX
            </span>
          ) : (
            <span className="text-slate-400">Empty formula</span>
          )}
        </div>

        {error ? (
          <div className="rounded-lg bg-rose-50 p-2 text-xs font-mono text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        ) : (
          <div
            className="overflow-x-auto py-2 text-center text-slate-900 dark:text-white"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        )}
      </div>
    </div>
  )
}
