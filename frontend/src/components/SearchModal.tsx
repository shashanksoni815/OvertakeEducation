import { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowRight, BookOpen, GraduationCap, Search, Sparkles, X, FileText, Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { SubjectIcon } from '@/components/SubjectIcon'
import {
  ORDERED_CLASS_LEVELS,
  SUBJECTS,
  getSubjectBySlug,
  type SubjectSlug,
} from '@/data/curriculum'
import { POPULAR_CHAPTERS } from '@/data/homeContent'
import { useSearchContent } from '@/hooks/useContent'
import { cn } from '@/lib/cn'
import { useUiStore } from '@/store/uiStore'

type SearchCategory = 'class' | 'subject' | 'chapter' | 'exercise'

interface SearchItem {
  id: string
  category: SearchCategory
  title: string
  subtitle: string
  href: string
  badge?: string
  color?: string
  subjectSlug?: SubjectSlug
}

interface SearchGroup {
  category: SearchCategory
  heading: string
  items: SearchItem[]
}

export function SearchModal() {
  const navigate = useNavigate()
  const open = useUiStore((s) => s.searchModalOpen)
  const setOpen = useUiStore((s) => s.setSearchModalOpen)
  const selectedBoard = useUiStore((s) => s.selectedBoard)
  const selectedClass = useUiStore((s) => s.selectedClass)

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const { data: searchResults, isLoading: isSearching } = useSearchContent(query)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(!open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, setOpen])

  const groups = useMemo<SearchGroup[]>(() => {
    const trimmed = query.trim()

    // If query has 2+ characters and backend returned results, use live DB results
    if (trimmed.length >= 2 && searchResults) {
      const liveGroups: SearchGroup[] = []

      if (searchResults.classes && searchResults.classes.length > 0) {
        liveGroups.push({
          category: 'class',
          heading: 'Classes',
          items: searchResults.classes.map((cls) => ({
            id: `api-cls-${cls.slug}`,
            category: 'class',
            title: cls.title,
            subtitle: `${selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'} • Class Solutions`,
            href: cls.url,
            badge: cls.slug.includes('10') || cls.slug.includes('12') ? 'Board' : undefined,
          })),
        })
      }

      if (searchResults.subjects && searchResults.subjects.length > 0) {
        liveGroups.push({
          category: 'subject',
          heading: 'Subjects',
          items: searchResults.subjects.map((sub) => ({
            id: `api-sub-${sub.slug}-${sub.classSlug}`,
            category: 'subject',
            title: sub.title,
            subtitle: `${sub.classSlug.replace('-', ' ')} • Textbook Solutions`,
            href: sub.url,
            color: sub.color,
            subjectSlug: sub.slug as SubjectSlug,
          })),
        })
      }

      if (searchResults.chapters && searchResults.chapters.length > 0) {
        liveGroups.push({
          category: 'chapter',
          heading: 'Chapters',
          items: searchResults.chapters.map((ch) => ({
            id: `api-ch-${ch.slug}`,
            category: 'chapter',
            title: `Chapter ${ch.chapterNumber}: ${ch.title}`,
            subtitle: `${ch.classSlug.replace('-', ' ')} • ${ch.subjectSlug}`,
            href: ch.url,
          })),
        })
      }

      if (searchResults.exercises && searchResults.exercises.length > 0) {
        liveGroups.push({
          category: 'exercise',
          heading: 'Exercises',
          items: searchResults.exercises.map((ex) => ({
            id: `api-ex-${ex.slug}`,
            category: 'exercise',
            title: `${ex.exerciseNumber}: ${ex.title}`,
            subtitle: `${ex.classSlug.replace('-', ' ')} • ${ex.subjectSlug} • ${ex.chapterSlug}`,
            href: ex.url,
          })),
        })
      }

      return liveGroups
    }

    // Default suggestions when query is short or empty
    const classItems: SearchItem[] = ORDERED_CLASS_LEVELS.map((level) => ({
      id: `cls-${level}`,
      category: 'class' as const,
      title: `Class ${level} NCERT Solutions`,
      subtitle: `${selectedBoard === 'cbse' ? 'CBSE' : 'MP Board'} • All Subjects`,
      href: `/ncert-solutions/class-${level}`,
      badge: level === 10 || level === 12 ? 'Board Priority' : undefined,
    })).slice(0, 3)

    const subjectItems: SearchItem[] = SUBJECTS.map((sub) => ({
      id: `sub-${sub.slug}`,
      category: 'subject' as const,
      title: `${sub.name} (Class ${selectedClass})`,
      subtitle: sub.description,
      href: `/ncert-solutions/class-${selectedClass}/${sub.slug}`,
      color: sub.color,
      subjectSlug: sub.slug,
    })).slice(0, 4)

    const chapterItems: SearchItem[] = POPULAR_CHAPTERS.map((ch) => {
      const subject = getSubjectBySlug(ch.subject)
      return {
        id: ch.id,
        category: 'chapter' as const,
        title: `Ch ${ch.chapterNumber}: ${ch.title}`,
        subtitle: `Class ${ch.classLevel} • ${subject?.name ?? ch.subject} • ${
          ch.board === 'cbse' ? 'CBSE' : 'MP Board'
        }`,
        href: ch.href,
        badge: ch.badge,
        color: subject?.color,
        subjectSlug: ch.subject,
      }
    }).slice(0, 4)

    return [
      { category: 'class', heading: 'Quick Classes', items: classItems },
      { category: 'subject', heading: `Subjects (Class ${selectedClass})`, items: subjectItems },
      { category: 'chapter', heading: 'Popular Chapters', items: chapterItems },
    ]
  }, [query, searchResults, selectedBoard, selectedClass])

  const flatItems = useMemo(() => groups.flatMap((g) => g.items), [groups])

  const handleSelect = (href: string) => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
    navigate(href)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          setQuery('')
          setActiveIndex(0)
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby="search-modal-description"
          className="fixed left-1/2 top-[10%] z-50 w-[94vw] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
        >
          <Dialog.Title className="sr-only">Search NCERT Solutions</Dialog.Title>
          <p id="search-modal-description" className="sr-only">
            Search grouped results across classes, subjects, and NCERT chapters.
          </p>

          <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
            <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setActiveIndex((prev) =>
                    flatItems.length > 0 ? (prev + 1) % flatItems.length : 0,
                  )
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActiveIndex((prev) =>
                    flatItems.length > 0
                      ? (prev - 1 + flatItems.length) % flatItems.length
                      : 0,
                  )
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  const target = flatItems[activeIndex]
                  if (target) {
                    handleSelect(target.href)
                  } else if (query.trim()) {
                    handleSelect(`/search?q=${encodeURIComponent(query.trim())}`)
                  }
                }
              }}
              placeholder="Search Class, Subject, or Chapter (e.g. Real Numbers, Class 10)..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none sm:text-base"
            />
            <Dialog.Close
              aria-label="Close search dialog"
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-alt hover:text-ink"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="max-h-[62vh] overflow-y-auto p-3">
            {flatItems.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-ink">
                  No direct match for &ldquo;{query}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleSelect(`/search?q=${encodeURIComponent(query.trim())}`)
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
                >
                  Open Search Page <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group.category}>
                    <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                      {group.heading}
                    </p>
                    <ul role="listbox" aria-label={group.heading} className="space-y-1">
                      {group.items.map((item) => {
                        const globalIdx = flatItems.findIndex((f) => f.id === item.id)
                        const isActive = globalIdx === activeIndex
                        return (
                          <li key={item.id} role="option" aria-selected={isActive}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(globalIdx)}
                              onClick={() => handleSelect(item.href)}
                              className={cn(
                                'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                                isActive ? 'bg-primary-light text-ink' : 'hover:bg-surface-alt',
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {item.subjectSlug && item.color ? (
                                  <SubjectIcon
                                    subject={item.subjectSlug}
                                    color={item.color}
                                    size="sm"
                                  />
                                ) : item.category === 'class' ? (
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <GraduationCap className="h-4 w-4" />
                                  </span>
                                ) : item.category === 'exercise' ? (
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                    <FileText className="h-4 w-4" />
                                  </span>
                                ) : (
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                                    <BookOpen className="h-4 w-4" />
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {item.title}
                                  </p>
                                  <p className="truncate text-xs text-muted">{item.subtitle}</p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {item.badge && (
                                  <span className="hidden items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent sm:inline-flex">
                                    <Sparkles className="h-3 w-3" />
                                    {item.badge}
                                  </span>
                                )}
                                <ArrowRight className="h-4 w-4 text-muted" />
                              </div>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line bg-surface-alt/60 px-4 py-2 text-[11px] text-muted">
            <span>↑↓ Navigate • Enter Open • Esc Close</span>
            {isSearching ? (
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Loader2 className="h-3 w-3 animate-spin" />
                Searching...
              </span>
            ) : (
              <span>Instant NCERT Search</span>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
