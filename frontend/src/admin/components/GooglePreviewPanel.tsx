import React from 'react'

interface GooglePreviewPanelProps {
  title: string
  slug: string
  description?: string
  fullPath: string
}

export const GooglePreviewPanel: React.FC<GooglePreviewPanelProps> = ({
  title,
  description,
  fullPath,
}) => {
  const displayTitle = title ? `${title} | Overtake Education` : 'Overtake Education - Free Learning Platform'
  const displayUrl = `https://overtake.education${fullPath}`
  const displayDescription =
    description && description.trim().length > 0
      ? description
      : 'Comprehensive, step-by-step NCERT solutions and video explanations for CBSE & MP Board students. Free forever on Overtake Education.'

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Google Search Snippet Preview
        </h3>
        <span className="text-[11px] font-medium text-slate-400">SERP Simulation</span>
      </div>

      <div className="mt-4 font-sans text-left">
        {/* URL breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            OE
          </div>
          <span className="truncate">{displayUrl}</span>
        </div>

        {/* Search Title */}
        <h4 className="mt-1 truncate text-lg font-medium text-indigo-700 hover:underline dark:text-indigo-400">
          {displayTitle}
        </h4>

        {/* Snippet Description */}
        <p className="mt-1 text-sm text-slate-600 line-clamp-2 dark:text-slate-300">
          {displayDescription}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-400 dark:border-slate-800">
        <span>Title: {displayTitle.length}/60 chars</span>
        <span>Description: {displayDescription.length}/160 chars</span>
      </div>
    </div>
  )
}
