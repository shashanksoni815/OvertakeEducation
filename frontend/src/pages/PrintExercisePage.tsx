import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { SEO } from '@/components/SEO'
import { BlockRenderer, TextBlockRenderer } from '@/components/content/BlockRenderer'
import { fetchApi } from '@/lib/api'
import type { ChapterItem, ClassLevelItem, ExerciseItem, SolutionItem, SubjectItem } from '@/types/content'

interface PrintExercisePayload {
  class: Pick<ClassLevelItem, 'label' | 'slug' | 'level'>
  subject: Pick<SubjectItem, 'name' | 'slug' | 'color'>
  chapter: Pick<ChapterItem, 'title' | 'slug' | 'chapterNumber' | 'summary'>
  exercise: ExerciseItem
  solutions: SolutionItem[]
}

export function PrintExercisePage() {
  const { classSlug, subjectSlug, chapterSlug, exerciseSlug } = useParams<{
    classSlug: string
    subjectSlug: string
    chapterSlug: string
    exerciseSlug: string
  }>()
  const [searchParams] = useSearchParams()
  const pdfToken = searchParams.get('pdfToken') || ''

  const [data, setData] = useState<PrintExercisePayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!classSlug || !subjectSlug || !chapterSlug || !exerciseSlug || !pdfToken) {
      setError('Missing signed PDF token.')
      return
    }
    fetchApi<{ data: PrintExercisePayload }>(
      `/api/content/print-exercise/${classSlug}/${subjectSlug}/${chapterSlug}/${exerciseSlug}?pdfToken=${encodeURIComponent(pdfToken)}`,
    )
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load print view.'))
  }, [classSlug, subjectSlug, chapterSlug, exerciseSlug, pdfToken])

  if (error) {
    return (
      <>
        <SEO title="PDF Print View" description="Internal PDF export view." noindex />
        <div className="p-8 text-sm text-rose-600">{error}</div>
      </>
    )
  }

  if (!data) {
    return (
      <>
        <SEO title="Preparing PDF" description="Preparing NCERT exercise PDF." noindex />
        <div className="p-8 text-sm text-muted">Preparing printable NCERT solutions...</div>
      </>
    )
  }

  const { class: classInfo, subject, chapter, exercise, solutions } = data

  return (
    <>
      <SEO
        title={`${exercise.title} PDF`}
        description={`${classInfo.label} ${subject.name} ${chapter.title} solutions`}
        noindex
      />
      <div
        data-pdf-ready="true"
        className="mx-auto max-w-4xl bg-white p-6 text-slate-900"
      >
        <header className="border-b border-slate-300 pb-4 mb-6">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Overtake Education • Free NCERT Solutions
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {exercise.title}: {chapter.title}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {classInfo.label} • {subject.name} • Chapter {chapter.chapterNumber} • Aligned with NCERT textbooks
          </p>
        </header>

        <div className="space-y-6">
          {solutions.map((sol) => (
            <article
              key={sol._id}
              className="break-inside-avoid rounded-xl border border-slate-200 p-5"
            >
              <h2 className="text-sm font-extrabold text-indigo-700">
                Question {sol.questionNumber}
              </h2>
              <div className="mt-2 border-l-2 border-indigo-400 pl-3 text-sm font-medium text-slate-800">
                {sol.questionBlocks && sol.questionBlocks.length > 0 ? (
                  sol.questionBlocks.map((blk, i) => <BlockRenderer key={i} block={blk} />)
                ) : (
                  <TextBlockRenderer
                    markdown={sol.title || sol.questionText || `Question ${sol.questionNumber}`}
                  />
                )}
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-800">
                {(sol.solutionBlocks || sol.blocks || []).map((blk, idx) => (
                  <BlockRenderer key={idx} block={blk} />
                ))}
              </div>
            </article>
          ))}
        </div>

        <footer className="mt-8 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
          © Overtake Education • Based on NCERT syllabus (Classes 6–12) for free educational use.
        </footer>
      </div>
    </>
  )
}
export default PrintExercisePage
