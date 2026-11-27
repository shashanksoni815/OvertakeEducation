import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export interface Bookmark {
  _id: string
  userId: string
  solutionId: string
  exerciseId: string
  chapterId: string
  subjectId: string
  notes?: string
  createdAt: string
}

export interface ProgressRecord {
  _id: string
  userId: string
  exerciseId: string
  subjectId: string
  status: 'started' | 'completed'
  completedQuestions: string[]
  updatedAt: string
}

export function useBookmarks() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const res = await fetchApi<{ data: Bookmark[] }>('/api/me/bookmarks')
      return res.data
    },
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })
}

export function useToggleBookmark() {
  const queryClient = useQueryClient()
  const { isAuthenticated, openAuthModal } = useAuthStore()

  return useMutation({
    mutationFn: async ({
      solutionId,
      exerciseId,
      chapterId,
      subjectId,
      isBookmarked,
    }: {
      solutionId: string
      exerciseId: string
      chapterId: string
      subjectId: string
      isBookmarked: boolean
    }) => {
      if (!isAuthenticated) {
        openAuthModal('register')
        throw new Error('Please log in to save bookmarks')
      }

      if (isBookmarked) {
        return fetchApi('/api/me/bookmarks', {
          method: 'DELETE',
          body: JSON.stringify({ solutionId }),
        })
      } else {
        return fetchApi('/api/me/bookmarks', {
          method: 'POST',
          body: JSON.stringify({ solutionId, exerciseId, chapterId, subjectId }),
        })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
  })
}

export function useProgress(subjectId?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ['progress', subjectId],
    queryFn: async () => {
      const url = subjectId
        ? `/api/me/progress?subjectId=${subjectId}`
        : '/api/me/progress'
      const res = await fetchApi<{ data: ProgressRecord[] }>(url)
      return res.data
    },
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })
}

export function useToggleProgress() {
  const queryClient = useQueryClient()
  const { isAuthenticated, openAuthModal } = useAuthStore()

  return useMutation({
    mutationFn: async ({
      exerciseId,
      subjectId,
      status,
    }: {
      exerciseId: string
      subjectId: string
      status: 'started' | 'completed' | 'unmark'
    }) => {
      if (!isAuthenticated) {
        openAuthModal('register')
        throw new Error('Please log in to track exercise progress')
      }

      if (status === 'unmark') {
        return fetchApi('/api/me/progress', {
          method: 'DELETE',
          body: JSON.stringify({ exerciseId }),
        })
      } else {
        return fetchApi('/api/me/progress', {
          method: 'PUT',
          body: JSON.stringify({ exerciseId, subjectId, status }),
        })
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress'] })
    },
  })
}
