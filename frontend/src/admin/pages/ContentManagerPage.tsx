import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchApi } from '@/lib/api'
import { GooglePreviewPanel } from '../components/GooglePreviewPanel'
import {
  ChevronRight,
  Plus,
  BookOpen,
  FileCheck2,
  Eye,
  CheckCircle2,
  Clock,
  Archive,
} from 'lucide-react'

interface TreeNode {
  _id: string
  title?: string
  name?: string
  label?: string
  slug: string
  status?: 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived'
  order?: number
  chapterNumber?: number
  exerciseNumber?: string
  subjects?: TreeNode[]
  chapters?: TreeNode[]
  exercises?: TreeNode[]
  classSlug?: string
  subjectSlug?: string
  chapterSlug?: string
}

export const ContentManagerPage: React.FC = () => {
  const [tree, setTree] = useState<TreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedClass, setSelectedClass] = useState<string>('class-10')
  const [selectedSubject, setSelectedSubject] = useState<string>('maths')
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null)

  useEffect(() => {
    fetchApi<{ data: TreeNode[] }>('/api/admin/tree')
      .then((res) => {
        setTree(Array.isArray(res.data) ? res.data : [])
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoadError(err?.message || 'Failed to load content tree')
        setLoading(false)
      })
  }, [])

  // Fall back to the first class / subject when the preferred slug doesn't exist
  const currentClassNode = tree.find((c) => c.slug === selectedClass) || tree[0]
  const currentSubjectNode =
    currentClassNode?.subjects?.find((s) => s.slug === selectedSubject) || currentClassNode?.subjects?.[0]
  const activeClassSlug = currentClassNode?.slug || selectedClass
  const activeSubjectSlug = currentSubjectNode?.slug || selectedSubject
  const chaptersList = currentSubjectNode?.chapters || []
  const activeChapterNode = chaptersList.find((ch) => ch.slug === selectedChapter) || chaptersList[0]

  const statusBadge = (status: string = 'published') => {
    switch (status) {
      case 'published':
        return (
          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Published
          </span>
        )
      case 'in_review':
        return (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <Clock className="h-3 w-3" /> Review
          </span>
        )
      case 'scheduled':
        return (
          <span className="flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            <Clock className="h-3 w-3" /> Scheduled
          </span>
        )
      case 'archived':
        return (
          <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Archive className="h-3 w-3" /> Archived
          </span>
        )
      default:
        return (
          <span className="flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-800 dark:bg-slate-700 dark:text-slate-300">
            Draft
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Curriculum Content Tree
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Navigate and manage Classes, Subjects, Chapters, Exercises, and Solutions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/editor"
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Solution
          </Link>
        </div>
      </div>

      {/* Class Level Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
        {loading ? (
          <span className="text-xs text-slate-400 py-1">Loading syllabus...</span>
        ) : loadError ? (
          <span role="alert" className="text-xs text-rose-600 py-1">{loadError}</span>
        ) : tree.length === 0 ? (
          <span className="text-xs text-slate-400 py-1">No classes found. Import or create content first.</span>
        ) : (
          tree.map((c) => (
            <button
              key={c.slug}
              onClick={() => {
                setSelectedClass(c.slug)
                const firstSub = c.subjects?.[0]?.slug || 'maths'
                setSelectedSubject(firstSub)
                setSelectedChapter(null)
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all shrink-0 ${
                activeClassSlug === c.slug
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {c.label || c.title || c.slug}
            </button>
          ))
        )}
      </div>

      {/* Subject Filter Pills */}
      {currentClassNode?.subjects && currentClassNode.subjects.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {currentClassNode.subjects.map((sub) => (
            <button
              key={sub.slug}
              onClick={() => {
                setSelectedSubject(sub.slug)
                setSelectedChapter(null)
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all shrink-0 ${
                activeSubjectSlug === sub.slug
                  ? 'border border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {sub.name || sub.title || sub.slug}
            </button>
          ))}
        </div>
      )}

      {/* Main Hierarchy Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Chapters Column */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              <span>Chapters ({chaptersList.length})</span>
            </h2>
          </div>

          <div className="mt-3 space-y-2">
            {chaptersList.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No chapters found for this subject.
              </p>
            ) : (
              chaptersList.map((ch) => {
                const isSelected = activeChapterNode?.slug === ch.slug
                return (
                  <div
                    key={ch.slug}
                    onClick={() => setSelectedChapter(ch.slug)}
                    className={`flex items-center justify-between rounded-xl p-3 cursor-pointer transition-all border ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/50 dark:border-indigo-500 dark:bg-indigo-950/30'
                        : 'border-slate-100 bg-white hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {ch.chapterNumber || '#'}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {ch.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {ch.exercises?.length || 0} exercises
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {statusBadge(ch.status)}
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Exercises & Solutions Column */}
        <div className="lg:col-span-7 space-y-6">
          {activeChapterNode ? (
            <>
              {/* Active Chapter Details Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        Chapter {activeChapterNode.chapterNumber}
                      </span>
                      {statusBadge(activeChapterNode.status)}
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                      {activeChapterNode.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Path: /ncert-solutions/{activeClassSlug}/{activeSubjectSlug}/{activeChapterNode.slug}
                    </p>
                  </div>

                  <a
                    href={`/ncert-solutions/${activeClassSlug}/${activeSubjectSlug}/${activeChapterNode.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Public
                  </a>
                </div>

                {/* Exercises List inside Chapter */}
                <div className="mt-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Exercises in this Chapter
                  </h3>

                  <div className="space-y-3">
                    {(!activeChapterNode.exercises || activeChapterNode.exercises.length === 0) ? (
                      <p className="text-xs text-slate-400 py-4">No exercises added yet.</p>
                    ) : (
                      activeChapterNode.exercises.map((ex) => (
                        <div
                          key={ex._id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex items-center gap-2">
                            <FileCheck2 className="h-4 w-4 text-indigo-600" />
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {ex.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {statusBadge(ex.status)}
                            <Link
                              to={`/admin/editor?classSlug=${activeClassSlug}&subjectSlug=${activeSubjectSlug}&chapterSlug=${activeChapterNode.slug}&exerciseSlug=${ex.slug}`}
                              className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              Edit Solutions
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Google Search Snippet Simulation */}
              <GooglePreviewPanel
                title={`${activeChapterNode.title} NCERT Solutions ${currentClassNode?.label || ""}`.trim()}
                slug={activeChapterNode.slug}
                fullPath={`/ncert-solutions/${activeClassSlug}/${activeSubjectSlug}/${activeChapterNode.slug}`}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400">
              Select a chapter from the list to view its exercises and search snippet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
