import { useQuery } from '@tanstack/react-query'
import { ApiError, fetchApi } from '@/lib/api'
import type {
  Board,
  ClassDetailResponse,
  ClassLevelItem,
  ChapterDetailResponse,
  ChapterItem,
  ExerciseDetailResponse,
  SearchResultsResponse,
  SubjectDetailResponse,
} from '@/types/content'

export interface NotFoundPayload {
  __notFound: true
  status: 404 | 410
}

export function isNotFoundPayload(val: unknown): val is NotFoundPayload {
  return Boolean(val && typeof val === 'object' && '__notFound' in val && (val as NotFoundPayload).__notFound)
}

export async function fetchWithNotFound<T>(path: string): Promise<T | NotFoundPayload> {
  try {
    const res = await fetchApi<{ data: T }>(path)
    return res.data
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 410)) {
      return { __notFound: true, status: err.status }
    }
    throw err
  }
}

export function useBoards() {
  return useQuery({
    queryKey: ['boards'],
    queryFn: async () => {
      const res = await fetchApi<{ data: Board[] }>('/api/content/boards')
      return res.data
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useClasses() {
  return useQuery({
    queryKey: ['classes'],
    queryFn: async () => {
      const res = await fetchApi<{ data: ClassLevelItem[] }>('/api/content/classes')
      return res.data
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useClassDetail(classSlug: string) {
  return useQuery({
    queryKey: ['class', classSlug],
    queryFn: () => fetchWithNotFound<ClassDetailResponse>(`/api/content/classes/${classSlug}`),
    enabled: Boolean(classSlug),
    staleTime: 2 * 60 * 1000,
  })
}

export function useSubjectDetail(classSlug: string, subjectSlug: string) {
  return useQuery({
    queryKey: ['subject', classSlug, subjectSlug],
    queryFn: () =>
      fetchWithNotFound<SubjectDetailResponse>(
        `/api/content/classes/${classSlug}/subjects/${subjectSlug}`,
      ),
    enabled: Boolean(classSlug && subjectSlug),
    staleTime: 2 * 60 * 1000,
  })
}

export function useChapterDetail(
  classSlug: string,
  subjectSlug: string,
  chapterSlug: string,
) {
  return useQuery({
    queryKey: ['chapter', classSlug, subjectSlug, chapterSlug],
    queryFn: () =>
      fetchWithNotFound<ChapterDetailResponse>(
        `/api/content/classes/${classSlug}/subjects/${subjectSlug}/chapters/${chapterSlug}`,
      ),
    enabled: Boolean(classSlug && subjectSlug && chapterSlug),
    staleTime: 2 * 60 * 1000,
  })
}

export function useExerciseDetail(
  classSlug: string,
  subjectSlug: string,
  chapterSlug: string,
  exerciseSlug: string,
) {
  return useQuery({
    queryKey: ['exercise', classSlug, subjectSlug, chapterSlug, exerciseSlug],
    queryFn: () =>
      fetchWithNotFound<ExerciseDetailResponse>(
        `/api/content/classes/${classSlug}/subjects/${subjectSlug}/chapters/${chapterSlug}/exercises/${exerciseSlug}`,
      ),
    enabled: Boolean(classSlug && subjectSlug && chapterSlug && exerciseSlug),
    staleTime: 2 * 60 * 1000,
  })
}

export function usePopularChapters() {
  return useQuery({
    queryKey: ['popular-chapters'],
    queryFn: async () => {
      const res = await fetchApi<{ data: ChapterItem[] }>('/api/content/popular')
      return res.data
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useSearchContent(query: string) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: async () => {
      if (!query || query.trim().length < 2) {
        return { classes: [], subjects: [], chapters: [], exercises: [] }
      }
      const res = await fetchApi<{ data: SearchResultsResponse }>(
        `/api/content/search?q=${encodeURIComponent(query.trim())}`,
      )
      return res.data
    },
    enabled: Boolean(query && query.trim().length >= 2),
    staleTime: 60 * 1000,
  })
}
