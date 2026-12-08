import React from 'react'
import { AlertTriangle } from 'lucide-react'

interface ImageBlockEditorProps {
  src: string
  alt: string
  caption?: string
  width: number
  height: number
  onChange: (fields: { src: string; alt: string; caption?: string; width: number; height: number }) => void
}

export const ImageBlockEditor: React.FC<ImageBlockEditorProps> = ({
  src,
  alt,
  caption = '',
  width,
  height,
  onChange,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Source URL */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Image URL (Cloudinary or Storage)*
          </label>
          <input
            type="url"
            value={src}
            onChange={(e) => onChange({ src: e.target.value, alt, caption, width, height })}
            placeholder="https://res.cloudinary.com/... or /uploads/..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>

        {/* Required Alt Text */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Descriptive Alt Text (Required for accessibility & SEO)*
            </label>
            {!alt.trim() && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                <AlertTriangle className="h-3 w-3" /> Required for publishing
              </span>
            )}
          </div>
          <input
            type="text"
            value={alt}
            onChange={(e) => onChange({ src, alt: e.target.value, caption, width, height })}
            placeholder="e.g. Triangle ABC with angle B = 90 degrees and altitude BD drawn to AC"
            className={`w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-hidden dark:bg-slate-800/50 dark:text-white ${
              !alt.trim()
                ? 'border-rose-300 bg-rose-50/30 dark:border-rose-800'
                : 'border-slate-200 bg-slate-50/50 focus:border-indigo-500 focus:bg-white dark:border-slate-700'
            }`}
          />
        </div>

        {/* Width & Height to prevent Cumulative Layout Shift (CLS) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Intrinsic Width (px)*
          </label>
          <input
            type="number"
            min={1}
            value={width || ''}
            onChange={(e) =>
              onChange({ src, alt, caption, width: Number(e.target.value) || 600, height })
            }
            placeholder="600"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Intrinsic Height (px)*
          </label>
          <input
            type="number"
            min={1}
            value={height || ''}
            onChange={(e) =>
              onChange({ src, alt, caption, width, height: Number(e.target.value) || 400 })
            }
            placeholder="400"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>

        {/* Optional Caption */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Caption (Optional)
          </label>
          <input
            type="text"
            value={caption}
            onChange={(e) => onChange({ src, alt, caption: e.target.value, width, height })}
            placeholder="Figure 1.1: Geometric construction of right-angled triangle"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>
      </div>

      {/* Image Preview */}
      {src && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <img
            src={src}
            alt={alt || 'Image Preview'}
            className="max-h-48 max-w-full rounded-lg object-contain shadow-xs"
            onError={(e) => {
              ;(e.target as HTMLElement).style.display = 'none'
            }}
          />
          {caption && <span className="mt-2 text-xs italic text-slate-500">{caption}</span>}
        </div>
      )}
    </div>
  )
}
