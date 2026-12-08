import React from 'react'
import { Bold, Italic, List, Code, HelpCircle } from 'lucide-react'

interface TextBlockEditorProps {
  value: string
  onChange: (value: string) => void
}

export const TextBlockEditor: React.FC<TextBlockEditorProps> = ({ value, onChange }) => {
  const insertFormatting = (prefix: string, suffix: string = '') => {
    onChange(`${value}${prefix}text${suffix}`)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => insertFormatting('**', '**')}
            className="rounded-md border border-slate-200 p-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Bold"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertFormatting('*', '*')}
            className="rounded-md border border-slate-200 p-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Italic"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertFormatting('\n- ')}
            className="rounded-md border border-slate-200 p-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Bullet List"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => insertFormatting('`', '`')}
            className="rounded-md border border-slate-200 p-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Inline Code"
          >
            <Code className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="flex items-center gap-1 text-[11px] text-slate-400">
          <HelpCircle className="h-3 w-3" /> Supports Markdown & inline $math$
        </span>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        placeholder="Explain the step clearly in plain English, citing reasons, axioms, or statements..."
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white dark:focus:border-indigo-400 dark:focus:bg-slate-900"
      />
    </div>
  )
}
