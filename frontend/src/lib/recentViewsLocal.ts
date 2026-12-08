import type { RecentViewItem } from '@/types/content'

const STORAGE_KEY = 'overtake_recent_views_v1'
const MAX_LOCAL_VIEWS = 20

export function getLocalRecentViews(): RecentViewItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as RecentViewItem[]) : []
  } catch {
    return []
  }
}

export function recordLocalRecentView(item: Omit<RecentViewItem, 'viewedAt'>): RecentViewItem[] {
  if (typeof window === 'undefined') return []
  try {
    const existing = getLocalRecentViews()
    const filtered = existing.filter(
      (v) =>
        !(
          v.classSlug === item.classSlug &&
          v.subjectSlug === item.subjectSlug &&
          v.chapterSlug === item.chapterSlug &&
          (v.exerciseSlug || '') === (item.exerciseSlug || '')
        ),
    )
    const next: RecentViewItem[] = [
      { ...item, viewedAt: new Date().toISOString() },
      ...filtered,
    ].slice(0, MAX_LOCAL_VIEWS)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}

export function clearLocalRecentViews(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
}
