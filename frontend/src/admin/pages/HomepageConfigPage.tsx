import React, { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import { fetchApi } from '@/lib/api'
import { ExamDatesManager } from '../components/ExamDatesManager'

// ---------- Types mirroring GET /api/admin/homepage ----------

interface SectionRow {
  id: string
  name: string
  enabled: boolean
  order: number
  title: string
  subtitle: string
}

interface SectionDef {
  id: string
  name: string
  title: string
  subtitle: string
}

interface Hero {
  badge: string
  titleLine1: string
  titleLine2: string
  subtitle: string
  searchPlaceholder: string
  primaryCtaLabel: string
  secondaryCtaLabel: string
  secondaryCtaUrl: string
  trustPills: string[]
  showPreviewCard: boolean
}

interface Feature {
  title: string
  description: string
  iconName: string
  color: string
  enabled: boolean
}

interface Faq {
  question: string
  answer: string
  enabled: boolean
}

interface Testimonial {
  name: string
  role: string
  quote: string
  avatarUrl?: string
  rating?: number
  enabled: boolean
}

interface ManualStats {
  studentsCount: number
  solutionsCount: number
  chaptersCount: number
  exercisesCount: number
  isManual: boolean
}

interface HomepageAdminData {
  sections: SectionRow[]
  hero: Hero
  features: Feature[]
  faqs: Faq[]
  testimonials: Testimonial[]
  manualStats: ManualStats
  sectionCatalog: SectionDef[]
  featureIcons: string[]
  updatedAt: string | null
}

type TabId = 'layout' | 'hero' | 'features' | 'stats' | 'testimonials' | 'faqs' | 'exams'

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'layout', label: 'Layout & Headings' },
  { id: 'hero', label: 'Hero' },
  { id: 'features', label: 'Why Overtake' },
  { id: 'stats', label: 'Stats' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'exams', label: 'Exam Countdown' },
]

/** Sections whose heading is fixed by the component (no title/subtitle to edit). */
const NO_HEADING_SECTIONS = new Set(['hero', 'continue', 'qotd', 'examCountdown'])

const ICON_LABELS: Record<string, string> = {
  free: 'Sparkles (free)',
  math: 'Calculator (maths)',
  boards: 'Layers (boards)',
  diagrams: 'Shapes (diagrams)',
  fast: 'Lightning (speed)',
  verified: 'Shield (verified)',
}

// ---------- Small form primitives ----------

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white'

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {children}
    </div>
  )
}

function ListControls({
  index,
  length,
  enabled,
  onMove,
  onToggle,
  onRemove,
  label,
}: {
  index: number
  length: number
  enabled: boolean
  onMove: (dir: -1 | 1) => void
  onToggle: () => void
  onRemove?: () => void
  label: string
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        aria-label={`${enabled ? 'Hide' : 'Show'} ${label}`}
        title={enabled ? 'Visible — click to hide' : 'Hidden — click to show'}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
          enabled
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
        }`}
      >
        {enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        {enabled ? 'Visible' : 'Hidden'}
      </button>
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        aria-label={`Move ${label} up`}
        className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={index === length - 1}
        aria-label={`Move ${label} down`}
        className="rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
      >
        <ArrowDown className="h-4 w-4" />
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Delete ${label}`}
          className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const next = index + dir
  if (next < 0 || next >= list.length) return list
  const copy = [...list]
  ;[copy[index], copy[next]] = [copy[next], copy[index]]
  return copy
}

// ---------- Page ----------

export const HomepageConfigPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<TabId>('layout')
  const [data, setData] = useState<HomepageAdminData | null>(null)
  const [saved, setSaved] = useState<string>('') // JSON snapshot of last saved state
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const editable = (d: HomepageAdminData) =>
    JSON.stringify({
      sections: d.sections,
      hero: d.hero,
      features: d.features,
      faqs: d.faqs,
      testimonials: d.testimonials,
      manualStats: d.manualStats,
    })

  useEffect(() => {
    fetchApi<{ data: HomepageAdminData }>('/api/admin/homepage')
      .then((res) => {
        setData(res.data)
        setSaved(editable(res.data))
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load homepage configuration')
      })
  }, [])

  const dirty = useMemo(() => (data ? editable(data) !== saved : false), [data, saved])

  // Warn before leaving with unsaved edits
  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const update = <K extends keyof HomepageAdminData>(key: K, value: HomepageAdminData[K]) =>
    setData((prev) => (prev ? { ...prev, [key]: value } : prev))

  const handleSave = async () => {
    if (!data) return
    setSaving(true)
    setNotice(null)
    try {
      const payload = {
        sections: data.sections.map((s, i) => ({
          id: s.id,
          enabled: s.enabled,
          order: i + 1,
          title: s.title,
          subtitle: s.subtitle,
        })),
        hero: { ...data.hero, trustPills: data.hero.trustPills.map((p) => p.trim()).filter(Boolean) },
        features: data.features,
        faqs: data.faqs,
        testimonials: data.testimonials.map((t) => ({
          ...t,
          avatarUrl: t.avatarUrl?.trim() || undefined,
          rating: t.rating || 5,
        })),
        manualStats: data.manualStats,
      }
      const res = await fetchApi<{ data: Omit<HomepageAdminData, 'sectionCatalog' | 'featureIcons'> }>(
        '/api/admin/homepage',
        { method: 'PUT', body: JSON.stringify(payload) },
      )
      const next = { ...data, ...res.data }
      setData(next)
      setSaved(editable(next))
      void queryClient.invalidateQueries({ queryKey: ['public-site-config'] })
      setNotice({ type: 'success', text: 'Saved. The live homepage now shows these changes.' })
    } catch (err: unknown) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save homepage configuration',
      })
    } finally {
      setSaving(false)
    }
  }

  const catalog = useMemo(
    () => new Map((data?.sectionCatalog ?? []).map((d) => [d.id, d])),
    [data?.sectionCatalog],
  )

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Homepage Content
          </h1>
          <p className="text-xs text-slate-500">
            Everything on the public homepage: section order, headings, hero copy, features, stats,
            testimonials, FAQs and exam countdowns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View homepage
          </a>
          {tab !== 'exams' && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !data || !dirty}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-semibold ${
            notice.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          {notice.text}
        </div>
      )}

      <div role="tablist" aria-label="Homepage settings" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === t.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'exams' ? (
        <ExamDatesManager />
      ) : loadError ? (
        <p role="alert" className="text-xs font-semibold text-rose-600">
          {loadError}
        </p>
      ) : !data ? (
        <p className="py-6 text-xs text-slate-400">Loading homepage configuration…</p>
      ) : (
        <div role="tabpanel">
          {tab === 'layout' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Reorder, show or hide sections, and edit their headings. Use{' '}
                <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{'{class}'}</code> to
                insert the visitor&apos;s selected class. Leave a heading blank to use the default.
              </p>
              {data.sections.map((section, index) => {
                const def = catalog.get(section.id)
                const hasHeading = !NO_HEADING_SECTIONS.has(section.id)
                return (
                  <Card key={section.id} className={section.enabled ? '' : 'opacity-70'}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {index + 1}
                        </span>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{section.name}</p>
                      </div>
                      <ListControls
                        index={index}
                        length={data.sections.length}
                        enabled={section.enabled}
                        label={section.name}
                        onToggle={() =>
                          update(
                            'sections',
                            data.sections.map((s) =>
                              s.id === section.id ? { ...s, enabled: !s.enabled } : s,
                            ),
                          )
                        }
                        onMove={(dir) => update('sections', moveItem(data.sections, index, dir))}
                      />
                    </div>
                    {hasHeading && (
                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <Field label="Heading">
                          <input
                            className={inputCls}
                            value={section.title}
                            placeholder={def?.title}
                            maxLength={160}
                            onChange={(e) =>
                              update(
                                'sections',
                                data.sections.map((s) =>
                                  s.id === section.id ? { ...s, title: e.target.value } : s,
                                ),
                              )
                            }
                          />
                        </Field>
                        <Field label="Subheading">
                          <input
                            className={inputCls}
                            value={section.subtitle}
                            placeholder={def?.subtitle || 'Optional'}
                            maxLength={400}
                            onChange={(e) =>
                              update(
                                'sections',
                                data.sections.map((s) =>
                                  s.id === section.id ? { ...s, subtitle: e.target.value } : s,
                                ),
                              )
                            }
                          />
                        </Field>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          )}

          {tab === 'hero' && (
            <Card className="space-y-4">
              <Field label="Badge text">
                <input
                  className={inputCls}
                  value={data.hero.badge}
                  maxLength={120}
                  onChange={(e) => update('hero', { ...data.hero, badge: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Headline (line 1)*">
                  <input
                    className={inputCls}
                    value={data.hero.titleLine1}
                    maxLength={120}
                    onChange={(e) => update('hero', { ...data.hero, titleLine1: e.target.value })}
                  />
                </Field>
                <Field label="Headline (line 2, highlighted)">
                  <input
                    className={inputCls}
                    value={data.hero.titleLine2}
                    maxLength={120}
                    onChange={(e) => update('hero', { ...data.hero, titleLine2: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Supporting text">
                <textarea
                  className={inputCls}
                  rows={3}
                  value={data.hero.subtitle}
                  maxLength={400}
                  onChange={(e) => update('hero', { ...data.hero, subtitle: e.target.value })}
                />
              </Field>
              <Field label="Search box placeholder">
                <input
                  className={inputCls}
                  value={data.hero.searchPlaceholder}
                  maxLength={160}
                  onChange={(e) => update('hero', { ...data.hero, searchPlaceholder: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Primary button label*" hint="{class} = selected class">
                  <input
                    className={inputCls}
                    value={data.hero.primaryCtaLabel}
                    maxLength={60}
                    onChange={(e) => update('hero', { ...data.hero, primaryCtaLabel: e.target.value })}
                  />
                </Field>
                <Field label="Secondary button label" hint="Blank hides the button">
                  <input
                    className={inputCls}
                    value={data.hero.secondaryCtaLabel}
                    maxLength={60}
                    onChange={(e) => update('hero', { ...data.hero, secondaryCtaLabel: e.target.value })}
                  />
                </Field>
                <Field label="Secondary button link" hint="/path on this site or https://…">
                  <input
                    className={inputCls}
                    value={data.hero.secondaryCtaUrl}
                    maxLength={500}
                    onChange={(e) => update('hero', { ...data.hero, secondaryCtaUrl: e.target.value })}
                  />
                </Field>
              </div>

              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Trust points (max 6)
                </span>
                <div className="space-y-2">
                  {data.hero.trustPills.map((pill, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        className={inputCls}
                        value={pill}
                        maxLength={80}
                        aria-label={`Trust point ${i + 1}`}
                        onChange={(e) =>
                          update('hero', {
                            ...data.hero,
                            trustPills: data.hero.trustPills.map((p, j) => (j === i ? e.target.value : p)),
                          })
                        }
                      />
                      <button
                        type="button"
                        aria-label={`Remove trust point ${i + 1}`}
                        onClick={() =>
                          update('hero', {
                            ...data.hero,
                            trustPills: data.hero.trustPills.filter((_, j) => j !== i),
                          })
                        }
                        className="rounded p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {data.hero.trustPills.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        update('hero', { ...data.hero, trustPills: [...data.hero.trustPills, ''] })
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add trust point
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded text-indigo-600"
                  checked={data.hero.showPreviewCard}
                  onChange={(e) => update('hero', { ...data.hero, showPreviewCard: e.target.checked })}
                />
                Show the sample solution preview card beside the headline
              </label>
            </Card>
          )}

          {tab === 'features' && (
            <div className="space-y-3">
              {data.features.map((f, i) => (
                <Card key={i} className={f.enabled ? '' : 'opacity-70'}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: f.color }}
                        aria-hidden="true"
                      />
                      {f.title || `Feature ${i + 1}`}
                    </span>
                    <ListControls
                      index={i}
                      length={data.features.length}
                      enabled={f.enabled}
                      label={f.title || `feature ${i + 1}`}
                      onToggle={() =>
                        update(
                          'features',
                          data.features.map((x, j) => (j === i ? { ...x, enabled: !x.enabled } : x)),
                        )
                      }
                      onMove={(dir) => update('features', moveItem(data.features, i, dir))}
                      onRemove={() => update('features', data.features.filter((_, j) => j !== i))}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <Field label="Title*">
                        <input
                          className={inputCls}
                          value={f.title}
                          maxLength={80}
                          onChange={(e) =>
                            update(
                              'features',
                              data.features.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-4">
                      <Field label="Icon">
                        <select
                          className={inputCls}
                          value={f.iconName}
                          onChange={(e) =>
                            update(
                              'features',
                              data.features.map((x, j) => (j === i ? { ...x, iconName: e.target.value } : x)),
                            )
                          }
                        >
                          {data.featureIcons.map((icon) => (
                            <option key={icon} value={icon}>
                              {ICON_LABELS[icon] ?? icon}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <div className="md:col-span-3">
                      <Field label="Accent color">
                        <input
                          type="color"
                          className="h-[34px] w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
                          value={f.color}
                          onChange={(e) =>
                            update(
                              'features',
                              data.features.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-12">
                      <Field label="Description">
                        <textarea
                          className={inputCls}
                          rows={2}
                          value={f.description}
                          maxLength={300}
                          onChange={(e) =>
                            update(
                              'features',
                              data.features.map((x, j) =>
                                j === i ? { ...x, description: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </Field>
                    </div>
                  </div>
                </Card>
              ))}
              {data.features.length < 12 && (
                <button
                  type="button"
                  onClick={() =>
                    update('features', [
                      ...data.features,
                      { title: '', description: '', iconName: 'free', color: '#4F46E5', enabled: true },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
                >
                  <Plus className="h-4 w-4" /> Add feature
                </button>
              )}
            </div>
          )}

          {tab === 'stats' && (
            <Card className="space-y-4">
              <div className="flex flex-col gap-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded text-indigo-600"
                    checked={data.manualStats.isManual}
                    onChange={(e) =>
                      update('manualStats', { ...data.manualStats, isManual: e.target.checked })
                    }
                  />
                  Override live numbers with manual values
                </label>
                <p className="text-[11px] text-slate-400">
                  Off (recommended): the homepage shows live counts of registered students and
                  published chapters, exercises and solutions. Tiles with a value of 0 are hidden.
                </p>
              </div>
              <div
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                  data.manualStats.isManual ? '' : 'pointer-events-none opacity-50'
                }`}
                aria-disabled={!data.manualStats.isManual}
              >
                {(
                  [
                    ['studentsCount', 'Registered students'],
                    ['chaptersCount', 'Chapters published'],
                    ['exercisesCount', 'Exercises solved'],
                    ['solutionsCount', 'Step-by-step solutions'],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={data.manualStats[key]}
                      disabled={!data.manualStats.isManual}
                      onChange={(e) =>
                        update('manualStats', {
                          ...data.manualStats,
                          [key]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
            </Card>
          )}

          {tab === 'testimonials' && (
            <div className="space-y-3">
              {data.testimonials.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700">
                  No testimonials yet. The section stays hidden on the homepage until you add at
                  least one visible testimonial. Only publish real feedback you have permission to use.
                </p>
              )}
              {data.testimonials.map((t, i) => (
                <Card key={i} className={t.enabled ? '' : 'opacity-70'}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {t.name || `Testimonial ${i + 1}`}
                    </span>
                    <ListControls
                      index={i}
                      length={data.testimonials.length}
                      enabled={t.enabled}
                      label={t.name || `testimonial ${i + 1}`}
                      onToggle={() =>
                        update(
                          'testimonials',
                          data.testimonials.map((x, j) => (j === i ? { ...x, enabled: !x.enabled } : x)),
                        )
                      }
                      onMove={(dir) => update('testimonials', moveItem(data.testimonials, i, dir))}
                      onRemove={() =>
                        update('testimonials', data.testimonials.filter((_, j) => j !== i))
                      }
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <Field label="Name*">
                        <input
                          className={inputCls}
                          value={t.name}
                          maxLength={80}
                          onChange={(e) =>
                            update(
                              'testimonials',
                              data.testimonials.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-5">
                      <Field label="Role*" hint="e.g. Class 10 student, CBSE">
                        <input
                          className={inputCls}
                          value={t.role}
                          maxLength={120}
                          onChange={(e) =>
                            update(
                              'testimonials',
                              data.testimonials.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-3">
                      <Field label="Rating">
                        <select
                          className={inputCls}
                          value={t.rating ?? 5}
                          onChange={(e) =>
                            update(
                              'testimonials',
                              data.testimonials.map((x, j) =>
                                j === i ? { ...x, rating: Number(e.target.value) } : x,
                              ),
                            )
                          }
                        >
                          {[5, 4, 3, 2, 1].map((r) => (
                            <option key={r} value={r}>
                              {r} / 5
                            </option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <div className="md:col-span-12">
                      <Field label="Quote*">
                        <textarea
                          className={inputCls}
                          rows={3}
                          value={t.quote}
                          maxLength={600}
                          onChange={(e) =>
                            update(
                              'testimonials',
                              data.testimonials.map((x, j) => (j === i ? { ...x, quote: e.target.value } : x)),
                            )
                          }
                        />
                      </Field>
                    </div>
                    <div className="md:col-span-12">
                      <Field label="Avatar image URL" hint="Optional. Copy a URL from the Media Library.">
                        <input
                          className={inputCls}
                          value={t.avatarUrl ?? ''}
                          maxLength={500}
                          placeholder="https://res.cloudinary.com/…"
                          onChange={(e) =>
                            update(
                              'testimonials',
                              data.testimonials.map((x, j) =>
                                j === i ? { ...x, avatarUrl: e.target.value } : x,
                              ),
                            )
                          }
                        />
                      </Field>
                    </div>
                  </div>
                </Card>
              ))}
              <button
                type="button"
                onClick={() =>
                  update('testimonials', [
                    ...data.testimonials,
                    { name: '', role: '', quote: '', rating: 5, enabled: true },
                  ])
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
              >
                <Plus className="h-4 w-4" /> Add testimonial
              </button>
            </div>
          )}

          {tab === 'faqs' && (
            <div className="space-y-3">
              {data.faqs.map((f, i) => (
                <Card key={i} className={f.enabled ? '' : 'opacity-70'}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">FAQ {i + 1}</span>
                    <ListControls
                      index={i}
                      length={data.faqs.length}
                      enabled={f.enabled}
                      label={`FAQ ${i + 1}`}
                      onToggle={() =>
                        update(
                          'faqs',
                          data.faqs.map((x, j) => (j === i ? { ...x, enabled: !x.enabled } : x)),
                        )
                      }
                      onMove={(dir) => update('faqs', moveItem(data.faqs, i, dir))}
                      onRemove={() => update('faqs', data.faqs.filter((_, j) => j !== i))}
                    />
                  </div>
                  <div className="mt-3 space-y-3">
                    <Field label="Question*">
                      <input
                        className={inputCls}
                        value={f.question}
                        maxLength={300}
                        onChange={(e) =>
                          update(
                            'faqs',
                            data.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)),
                          )
                        }
                      />
                    </Field>
                    <Field label="Answer*">
                      <textarea
                        className={inputCls}
                        rows={3}
                        value={f.answer}
                        maxLength={2000}
                        onChange={(e) =>
                          update(
                            'faqs',
                            data.faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)),
                          )
                        }
                      />
                    </Field>
                  </div>
                </Card>
              ))}
              <button
                type="button"
                onClick={() => update('faqs', [...data.faqs, { question: '', answer: '', enabled: true }])}
                className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
              >
                <Plus className="h-4 w-4" /> Add FAQ
              </button>
            </div>
          )}

          {dirty && (
            <div className="sticky bottom-4 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900 shadow-lg dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <span>You have unsaved changes.</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setData((prev) => (prev ? { ...prev, ...JSON.parse(saved) } : prev))}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 hover:bg-amber-100 dark:hover:bg-amber-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Discard
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
