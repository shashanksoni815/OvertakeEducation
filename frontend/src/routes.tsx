import { lazy, Suspense } from 'react'
import { type RouteObject, type LoaderFunctionArgs } from 'react-router-dom'
import { type QueryClient } from '@tanstack/react-query'
import { PublicLayout } from '@/layouts/PublicLayout'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ServerErrorPage } from '@/pages/ServerErrorPage'
import { fetchApi } from '@/lib/api'
import { fetchWithNotFound, isNotFoundPayload } from '@/hooks/useContent'
import { Loader2 } from 'lucide-react'

// Lazy-loaded Admin Section (prevents bloating public bundle)
const AdminLayout = lazy(() =>
  import('@/admin/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const RoleRoute = lazy(() =>
  import('@/admin/components/RoleRoute').then((m) => ({ default: m.RoleRoute })),
)
const DashboardPage = lazy(() =>
  import('@/admin/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const ContentManagerPage = lazy(() =>
  import('@/admin/pages/ContentManagerPage').then((m) => ({ default: m.ContentManagerPage })),
)
const SolutionEditorPage = lazy(() =>
  import('@/admin/pages/SolutionEditorPage').then((m) => ({ default: m.SolutionEditorPage })),
)
const MediaLibraryPage = lazy(() =>
  import('@/admin/pages/MediaLibraryPage').then((m) => ({ default: m.MediaLibraryPage })),
)
const ImportPage = lazy(() =>
  import('@/admin/pages/ImportPage').then((m) => ({ default: m.ImportPage })),
)
const UsersPage = lazy(() =>
  import('@/admin/pages/UsersPage').then((m) => ({ default: m.UsersPage })),
)
const SiteSettingsPage = lazy(() =>
  import('@/admin/pages/SiteSettingsPage').then((m) => ({ default: m.SiteSettingsPage })),
)
const BannersPage = lazy(() =>
  import('@/admin/pages/BannersPage').then((m) => ({ default: m.BannersPage })),
)
const HomepageConfigPage = lazy(() =>
  import('@/admin/pages/HomepageConfigPage').then((m) => ({ default: m.HomepageConfigPage })),
)
const MessagesPage = lazy(() =>
  import('@/admin/pages/MessagesPage').then((m) => ({ default: m.MessagesPage })),
)
const SubscribersPage = lazy(() =>
  import('@/admin/pages/SubscribersPage').then((m) => ({ default: m.SubscribersPage })),
)
const AuditLogPage = lazy(() =>
  import('@/admin/pages/AuditLogPage').then((m) => ({ default: m.AuditLogPage })),
)
const QuestionsPage = lazy(() =>
  import('@/admin/pages/QuestionsPage').then((m) => ({ default: m.QuestionsPage })),
)

function AdminLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
          Loading Admin Module...
        </p>
      </div>
    </div>
  )
}

export interface RouteStatusMeta {
  httpStatus?: number
  noindex?: boolean
}

export function createRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      element: <PublicLayout />,
      errorElement: <ServerErrorPage />,
      children: [
        {
          path: '/',
          element: <HomePage />,
          loader: async (): Promise<RouteStatusMeta> => {
            await Promise.allSettled([
              queryClient.prefetchQuery({
                queryKey: ['popular-chapters'],
                queryFn: async () => {
                  const res = await fetchApi<{ data: unknown[] }>('/api/content/popular')
                  return res.data
                },
              }),
              queryClient.prefetchQuery({
                queryKey: ['class', 'class-10'],
                queryFn: async () => {
                  const res = await fetchApi<{ data: unknown }>('/api/content/classes/class-10')
                  return res.data
                },
              }),
              queryClient.prefetchQuery({
                queryKey: ['public-site-config'],
                queryFn: async () => {
                  const res = await fetchApi<{ data: unknown }>('/api/content/site')
                  return res.data
                },
              }),
              queryClient.prefetchQuery({
                queryKey: ['exam-dates', 'all', 'all'],
                queryFn: async () => {
                  const res = await fetchApi<{ data: unknown[] }>('/api/content/exam-dates')
                  return res.data
                },
              }),
            ])
            return { httpStatus: 200 }
          },
        },
        {
          path: '/ncert-solutions',
          lazy: async () => {
            const { AllClassesPage } = await import('@/pages/AllClassesPage')
            return { Component: AllClassesPage }
          },
          loader: async (): Promise<RouteStatusMeta> => {
            await queryClient.prefetchQuery({
              queryKey: ['classes'],
              queryFn: async () => {
                const res = await fetchApi<{ data: unknown[] }>('/api/content/classes')
                return res.data
              },
            })
            return { httpStatus: 200 }
          },
        },
        {
          path: '/ncert-solutions/:classSlug',
          lazy: async () => {
            const { ClassDetailPage } = await import('@/pages/ClassDetailPage')
            return { Component: ClassDetailPage }
          },
          loader: async ({ params }: LoaderFunctionArgs): Promise<RouteStatusMeta> => {
            const classSlug = params.classSlug || ''
            const data = await queryClient.fetchQuery({
              queryKey: ['class', classSlug],
              queryFn: () => fetchWithNotFound(`/api/content/classes/${classSlug}`),
            })
            if (isNotFoundPayload(data)) {
              return { httpStatus: data.status, noindex: true }
            }
            const noindex = Boolean((data as { class?: { noindex?: boolean } })?.class?.noindex)
            return { httpStatus: 200, noindex }
          },
        },
        {
          path: '/ncert-solutions/:classSlug/:subjectSlug',
          lazy: async () => {
            const { SubjectDetailPage } = await import('@/pages/SubjectDetailPage')
            return { Component: SubjectDetailPage }
          },
          loader: async ({ params }: LoaderFunctionArgs): Promise<RouteStatusMeta> => {
            const classSlug = params.classSlug || ''
            const subjectSlug = params.subjectSlug || ''
            const data = await queryClient.fetchQuery({
              queryKey: ['subject', classSlug, subjectSlug],
              queryFn: () =>
                fetchWithNotFound(`/api/content/classes/${classSlug}/subjects/${subjectSlug}`),
            })
            if (isNotFoundPayload(data)) {
              return { httpStatus: data.status, noindex: true }
            }
            const noindex = Boolean((data as { subject?: { noindex?: boolean } })?.subject?.noindex)
            return { httpStatus: 200, noindex }
          },
        },
        {
          path: '/ncert-solutions/:classSlug/:subjectSlug/:chapterSlug',
          lazy: async () => {
            const { ChapterDetailPage } = await import('@/pages/ChapterDetailPage')
            return { Component: ChapterDetailPage }
          },
          loader: async ({ params }: LoaderFunctionArgs): Promise<RouteStatusMeta> => {
            const classSlug = params.classSlug || ''
            const subjectSlug = params.subjectSlug || ''
            const chapterSlug = params.chapterSlug || ''
            const data = await queryClient.fetchQuery({
              queryKey: ['chapter', classSlug, subjectSlug, chapterSlug],
              queryFn: () =>
                fetchWithNotFound(
                  `/api/content/classes/${classSlug}/subjects/${subjectSlug}/chapters/${chapterSlug}`,
                ),
            })
            if (isNotFoundPayload(data)) {
              return { httpStatus: data.status, noindex: true }
            }
            const noindex = Boolean((data as { chapter?: { noindex?: boolean } })?.chapter?.noindex)
            return { httpStatus: 200, noindex }
          },
        },
        {
          path: '/ncert-solutions/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug',
          lazy: async () => {
            const { ExerciseDetailPage } = await import('@/pages/ExerciseDetailPage')
            return { Component: ExerciseDetailPage }
          },
          loader: async ({ params }: LoaderFunctionArgs): Promise<RouteStatusMeta> => {
            const classSlug = params.classSlug || ''
            const subjectSlug = params.subjectSlug || ''
            const chapterSlug = params.chapterSlug || ''
            const exerciseSlug = params.exerciseSlug || ''
            const data = await queryClient.fetchQuery({
              queryKey: ['exercise', classSlug, subjectSlug, chapterSlug, exerciseSlug],
              queryFn: () =>
                fetchWithNotFound(
                  `/api/content/classes/${classSlug}/subjects/${subjectSlug}/chapters/${chapterSlug}/exercises/${exerciseSlug}`,
                ),
            })
            if (isNotFoundPayload(data)) {
              return { httpStatus: data.status, noindex: true }
            }
            const noindex = Boolean((data as { exercise?: { noindex?: boolean } })?.exercise?.noindex)
            return { httpStatus: 200, noindex }
          },
        },
        {
          path: '/sitemap',
          lazy: async () => {
            const { HtmlSitemapPage } = await import('@/pages/HtmlSitemapPage')
            return { Component: HtmlSitemapPage }
          },
          loader: async (): Promise<RouteStatusMeta> => {
            await queryClient.prefetchQuery({
              queryKey: ['html-sitemap-tree'],
              queryFn: async () => {
                const res = await fetchApi<{ data: unknown[] }>('/api/seo/sitemap-tree')
                return res.data
              },
            })
            return { httpStatus: 200 }
          },
        },
        {
          path: '/search',
          lazy: async () => {
            const { SearchPage } = await import('@/pages/SearchPage')
            return { Component: SearchPage }
          },
          loader: async ({ request }: LoaderFunctionArgs): Promise<RouteStatusMeta> => {
            const url = new URL(request.url)
            const q = (url.searchParams.get('q') || '').trim()
            if (q.length >= 2) {
              await queryClient.prefetchQuery({
                queryKey: ['search', q],
                queryFn: async () => {
                  const res = await fetchApi<{ data: unknown }>(
                    `/api/content/search?q=${encodeURIComponent(q)}`,
                  )
                  return res.data
                },
              })
            }
            return { httpStatus: 200, noindex: true }
          },
        },
        {
          path: '/about',
          lazy: async () => {
            const { AboutPage } = await import('@/pages/LegalPages')
            return { Component: AboutPage }
          },
        },
        {
          path: '/contact',
          lazy: async () => {
            const { ContactPage } = await import('@/pages/ContactPage')
            return { Component: ContactPage }
          },
        },
        {
          path: '/privacy',
          lazy: async () => {
            const { PrivacyPolicyPage } = await import('@/pages/LegalPages')
            return { Component: PrivacyPolicyPage }
          },
        },
        {
          path: '/terms',
          lazy: async () => {
            const { TermsPage } = await import('@/pages/LegalPages')
            return { Component: TermsPage }
          },
        },
        {
          path: '/cookies',
          lazy: async () => {
            const { CookieNoticePage } = await import('@/pages/LegalPages')
            return { Component: CookieNoticePage }
          },
        },
        {
          path: '/parents',
          lazy: async () => {
            const { ParentsInfoPage } = await import('@/pages/LegalPages')
            return { Component: ParentsInfoPage }
          },
        },
        {
          path: '/disclaimer',
          lazy: async () => {
            const { DisclaimerPage } = await import('@/pages/LegalPages')
            return { Component: DisclaimerPage }
          },
        },
        {
          path: '/offline',
          lazy: async () => {
            const { OfflinePage } = await import('@/pages/OfflinePage')
            return { Component: OfflinePage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/verify-email',
          lazy: async () => {
            const { VerifyEmailPage } = await import('@/pages/AccountActionPages')
            return { Component: VerifyEmailPage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/forgot-password',
          lazy: async () => {
            const { ForgotPasswordPage } = await import('@/pages/AccountActionPages')
            return { Component: ForgotPasswordPage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/reset-password',
          lazy: async () => {
            const { ResetPasswordPage } = await import('@/pages/AccountActionPages')
            return { Component: ResetPasswordPage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/guardian-consent',
          lazy: async () => {
            const { GuardianConsentPage } = await import('@/pages/AccountActionPages')
            return { Component: GuardianConsentPage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/newsletter-confirm',
          lazy: async () => {
            const { NewsletterActionPage } = await import('@/pages/AccountActionPages')
            return { Component: () => <NewsletterActionPage mode="confirm" /> }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/unsubscribe',
          lazy: async () => {
            const { NewsletterActionPage } = await import('@/pages/AccountActionPages')
            return { Component: () => <NewsletterActionPage mode="unsubscribe" /> }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/login',
          lazy: async () => {
            const { AuthShellPage } = await import('@/pages/AuthShellPage')
            return { Component: () => <AuthShellPage mode="login" /> }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/signup',
          lazy: async () => {
            const { AuthShellPage } = await import('@/pages/AuthShellPage')
            return { Component: () => <AuthShellPage mode="signup" /> }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/account',
          lazy: async () => {
            const { AuthShellPage } = await import('@/pages/AuthShellPage')
            return { Component: () => <AuthShellPage mode="account" /> }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/dashboard',
          lazy: async () => {
            const { DashboardPage } = await import('@/pages/DashboardPage')
            return { Component: DashboardPage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/print/exercise/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug',
          lazy: async () => {
            const { PrintExercisePage } = await import('@/pages/PrintExercisePage')
            return { Component: PrintExercisePage }
          },
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 200, noindex: true }),
        },
        {
          path: '/500',
          element: <ServerErrorPage />,
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 500, noindex: true }),
        },
        {
          path: '*',
          element: <NotFoundPage />,
          loader: async (): Promise<RouteStatusMeta> => ({ httpStatus: 404, noindex: true }),
        },
      ],
    },
    // Administrative Protected Routes (client-rendered app shell)
    {
      path: '/admin',
      element: (
        <Suspense fallback={<AdminLoadingFallback />}>
          <RoleRoute allowedRoles={['editor', 'admin', 'superadmin']} />
        </Suspense>
      ),
      children: [
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'content', element: <ContentManagerPage /> },
            { path: 'editor', element: <SolutionEditorPage /> },
            { path: 'questions', element: <QuestionsPage /> },
            { path: 'media', element: <MediaLibraryPage /> },
            {
              element: <RoleRoute allowedRoles={['admin', 'superadmin']} />,
              children: [
                { path: 'import', element: <ImportPage /> },
                { path: 'users', element: <UsersPage /> },
                { path: 'settings', element: <SiteSettingsPage /> },
                { path: 'banners', element: <BannersPage /> },
                { path: 'homepage', element: <HomepageConfigPage /> },
                { path: 'messages', element: <MessagesPage /> },
                { path: 'subscribers', element: <SubscribersPage /> },
              ],
            },
            {
              element: <RoleRoute allowedRoles={['superadmin']} />,
              children: [{ path: 'audit-logs', element: <AuditLogPage /> }],
            },
          ],
        },
      ],
    },
  ]
}
