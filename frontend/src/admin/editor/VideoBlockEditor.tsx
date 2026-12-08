import React, { useMemo } from 'react'
import { parseYouTubeUrl } from '@/lib/youtube'
import { AlertCircle, CheckCircle } from 'lucide-react'

interface VideoBlockEditorProps {
  youtubeId: string
  title: string
  onChange: (youtubeId: string, title: string) => void
}

export const VideoBlockEditor: React.FC<VideoBlockEditorProps> = ({
  youtubeId,
  title,
  onChange,
}) => {
  const handleUrlInput = (input: string) => {
    try {
      const parsed = parseYouTubeUrl(input)
      onChange(parsed.youtubeId, title)
    } catch {
      onChange(input.trim(), title)
    }
  }

  const isValidId = useMemo(() => {
    return /^[a-zA-Z0-9_-]{11}$/.test(youtubeId)
  }, [youtubeId])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              YouTube Video URL or ID*
            </label>
            {youtubeId ? (
              isValidId ? (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                  <CheckCircle className="h-3 w-3" /> Valid ID: {youtubeId}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-500">
                  <AlertCircle className="h-3 w-3" /> Needs 11-char ID
                </span>
              )
            ) : null}
          </div>
          <input
            type="text"
            value={youtubeId}
            onChange={(e) => handleUrlInput(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=... or ID"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Video Title / Step Description
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => onChange(youtubeId, e.target.value)}
            placeholder="e.g. Video Walkthrough: Proof of Theorem 1.1"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800/50 dark:text-white"
          />
        </div>
      </div>

      {/* Embedded Player Preview */}
      {isValidId && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-black aspect-video max-w-md mx-auto shadow-sm dark:border-slate-800">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
            title={title || 'YouTube video preview'}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </div>
  )
}
