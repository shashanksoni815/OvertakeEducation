import React from 'react'
import type { ContentBlock } from '@/types/content'
import { BlockRenderer } from '@/components/content/BlockRenderer'
import { Lightbulb, AlertTriangle, BookOpen } from 'lucide-react'

interface LiveSolutionPreviewProps {
  questionNumber: number
  questionText: string
  difficulty?: 'easy' | 'medium' | 'hard'
  marks?: number
  hints?: string[]
  formulasUsed?: string[]
  commonMistakes?: string[]
  blocks: ContentBlock[]
}

export const LiveSolutionPreview: React.FC<LiveSolutionPreviewProps> = ({
  questionNumber,
  questionText,
  difficulty = 'medium',
  marks,
  hints = [],
  formulasUsed = [],
  commonMistakes = [],
  blocks,
}) => {
  const difficultyColors = {
    easy: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    hard: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
            Question {questionNumber || 1}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${
              difficultyColors[difficulty] || difficultyColors.medium
            }`}
          >
            {difficulty}
          </span>
          {marks && marks > 0 && (
            <span className="text-xs font-medium text-slate-500">({marks} Marks)</span>
          )}
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Student Preview
        </span>
      </div>

      {/* Question Prompt */}
      <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/40">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {questionText || 'Enter the question statement above...'}
        </h3>
      </div>

      {/* Formulas Used / Hints Pill Bar */}
      {(formulasUsed.length > 0 || hints.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {formulasUsed.map((f, i) => (
            <span
              key={i}
              className="flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 font-mono text-purple-700 dark:border-purple-900/60 dark:bg-purple-950/30 dark:text-purple-300"
            >
              <BookOpen className="h-3 w-3" /> {f}
            </span>
          ))}
          {hints.map((h, i) => (
            <span
              key={i}
              className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300"
            >
              <Lightbulb className="h-3 w-3" /> Hint: {h}
            </span>
          ))}
        </div>
      )}

      {/* Step-by-Step Rendered Blocks */}
      <div className="mt-6 space-y-4">
        {blocks.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No solution blocks added yet. Use the block builder to add text, formulas, diagrams, or final answers.
          </div>
        ) : (
          blocks.map((block, index) => (
            <div key={block.id || index} className="space-y-2">
              <BlockRenderer block={block} />
            </div>
          ))
        )}
      </div>

      {/* Common Mistakes Warning */}
      {commonMistakes.length > 0 && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
          <div className="flex items-center gap-1.5 font-bold text-rose-800 dark:text-rose-300 text-xs mb-1.5">
            <AlertTriangle className="h-4 w-4" />
            <span>Common Pitfalls & Mistakes to Avoid</span>
          </div>
          <ul className="list-inside list-disc space-y-1 text-xs text-rose-700 dark:text-rose-300">
            {commonMistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
