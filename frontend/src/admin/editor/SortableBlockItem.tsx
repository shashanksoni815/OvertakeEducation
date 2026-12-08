import React from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Trash2, ArrowUp, ArrowDown } from 'lucide-react'

interface SortableBlockItemProps {
  id: string
  index: number
  total: number
  type: string
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  children: React.ReactNode
}

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  text: { label: 'Text / Explanation', color: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' },
  math: { label: 'Maths / Formula (KaTeX)', color: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' },
  image: { label: 'Diagram / Image', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
  table: { label: 'Data Table', color: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
  video: { label: 'YouTube Video', color: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' },
  finalAnswer: { label: 'Final Answer (Boxed)', color: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300' },
}

export const SortableBlockItem: React.FC<SortableBlockItemProps> = ({
  id,
  index,
  total,
  type,
  onDelete,
  onMoveUp,
  onMoveDown,
  children,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.6 : 1,
  }

  const meta = TYPE_LABELS[type] || { label: type, color: 'bg-slate-100 text-slate-700' }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative rounded-2xl border bg-white p-4 transition-all shadow-xs dark:bg-slate-900 ${
        isDragging
          ? 'border-indigo-500 shadow-xl ring-2 ring-indigo-500/20'
          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
      }`}
    >
      {/* Block Header Toolbar */}
      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          {/* Drag Handle */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab p-1 text-slate-400 hover:text-slate-600 active:cursor-grabbing dark:hover:text-slate-200"
            title="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <span className="text-xs font-semibold text-slate-400">#{index + 1}</span>

          <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${meta.color}`}>
            {meta.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Move Up */}
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Move block up"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>

          {/* Move Down */}
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Move block down"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>

          {/* Delete */}
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            title="Remove block"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Block Form Content */}
      <div className="pt-1">{children}</div>
    </div>
  )
}
