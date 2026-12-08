import React, { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { ShieldAlert, Loader2 } from 'lucide-react'

interface RoleRouteProps {
  allowedRoles?: Array<'editor' | 'admin' | 'superadmin'>
}

export const RoleRoute: React.FC<RoleRouteProps> = ({
  allowedRoles = ['editor', 'admin', 'superadmin'],
}) => {
  const { user, isAuthenticated, isLoading, checkAuth } = useAuthStore()

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      void checkAuth()
    }
  }, [isLoading, isAuthenticated, checkAuth])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Verifying administrative session...
          </p>
        </div>
      </div>
    )
  }

  // Not authenticated at all -> redirect to home
  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace />
  }

  // Students have zero access to /admin
  if (user.role === 'student') {
    return <Navigate to="/" replace />
  }

  // Specific role restriction check (e.g. Admin or Superadmin only)
  if (!allowedRoles.includes(user.role as 'editor' | 'admin' | 'superadmin')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-lg dark:border-rose-900/50 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Permission Restricted
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your role (<span className="font-semibold capitalize text-indigo-600">{user.role}</span>) does not have authorization to view or edit this resource. Required role:{' '}
            <span className="font-medium">{allowedRoles.join(' or ')}</span>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <a
              href="/admin"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Return to Dashboard
            </a>
            <a
              href="/"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Go to Public Site
            </a>
          </div>
        </div>
      </div>
    )
  }

  return <Outlet />
}
