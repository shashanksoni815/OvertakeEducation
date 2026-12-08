import React from 'react'
import { History, RotateCcw, X, Clock, User as UserIcon } from 'lucide-react'

export interface SolutionRevisionItem {
  _id: string
  version: number
  summary?: string
  createdAt: string
  savedBy?: {
    name?: string
    email?: string
    role?: string
  }
}

interface RevisionHistoryDrawerProps {
  isOpen: boolean
  onClose: () => void
  revisions: SolutionRevisionItem[]
  currentVersion: number
  onRestore: (revisionId: string) => Promise<void>
  isRestoring: boolean
}

export const RevisionHistoryDrawer: React.FC<RevisionHistoryDrawerProps> = ({
  isOpen,
  onClose,
  revisions,
  currentVersion,
  onRestore,
  isRestoring,
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative flex w-full max-w-md flex-col bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-slate-900 dark:text-white">Revision History</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="rounded-xl bg-indigo-50/70 p-3.5 text-xs text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
            Currently on <strong>Version {currentVersion}</strong>. Restoring a previous version
            creates a backup of the current state before rolling back.
          </div>

          {revisions.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              No historical revisions available for this solution yet.
            </p>
          ) : (
            <div className="space-y-3">
              {revisions.map((rev) => {
                const isCurrent = rev.version === currentVersion
                return (
                  <div
                    key={rev._id}
                    className={`rounded-xl border p-4 transition-all ${
                      isCurrent
                        ? 'border-indigo-300 bg-indigo-50/30 dark:border-indigo-900/60 dark:bg-indigo-950/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white">
                        Version {rev.version}
                        {isCurrent && (
                          <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            Current
                          </span>
                        )}
                      </span>

                      {!isCurrent && (
                        <button
                          onClick={() => onRestore(rev._id)}
                          disabled={isRestoring}
                          className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </button>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {rev.summary || 'Content update'}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                      <div className="flex items-center gap-1">
                        <UserIcon className="h-3 w-3" />
                        <span>{rev.savedBy?.name || rev.savedBy?.email || 'System'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(rev.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
