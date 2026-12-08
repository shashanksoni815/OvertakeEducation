import React from 'react'
import { CheckCircle2, HelpCircle } from 'lucide-react'

interface FinalAnswerBlockEditorProps {
  markdown: string
  onChange: (markdown: string) => void
}

export const FinalAnswerBlockEditor: React.FC<FinalAnswerBlockEditorProps> = ({
  markdown,
  onChange,
}) => {
  return (
    <div className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/40 p-3.5 dark:border-teal-900/60 dark:bg-teal-950/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold text-teal-800 dark:text-teal-300 text-xs">
          <CheckCircle2 className="h-4 w-4" />
          <span>Final Answer & Concluding Statement</span>
        </div>
        <span className="flex items-center gap-1 text-[11px] text-teal-600 dark:text-teal-400">
          <HelpCircle className="h-3 w-3" /> Supports LaTeX formulas with $x = 5$
        </span>
      </div>

      <textarea
        value={markdown}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        placeholder="e.g. Hence, the greatest common divisor of 135 and 225 is **45**. Alternatively written as: $\\gcd(135, 225) = 45$."
        className="w-full rounded-xl border border-teal-200 bg-white p-3 text-sm text-slate-900 focus:border-teal-500 focus:outline-hidden dark:border-teal-800 dark:bg-slate-900 dark:text-white"
      />
    </div>
  )
}
