import React, { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { fetchApi } from '@/lib/api'
import {
  LayoutDashboard,
  FolderTree,
  Image as ImageIcon,
  UploadCloud,
  Users,
  Settings,
  Megaphone,
  Sliders,
  Mail,
  UserCheck,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  FileEdit,
  HelpCircle,
} from 'lucide-react'

interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  roles?: Array<'editor' | 'admin' | 'superadmin'>
  badge?: string
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Content Tree', to: '/admin/content', icon: FolderTree },
  { label: 'Solution Editor', to: '/admin/editor', icon: FileEdit },
  { label: 'Question Bank', to: '/admin/questions', icon: HelpCircle },
  { label: 'Media Library', to: '/admin/media', icon: ImageIcon },
  {
    label: 'Bulk Import',
    to: '/admin/import',
    icon: UploadCloud,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Users & Roles',
    to: '/admin/users',
    icon: Users,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Site Settings',
    to: '/admin/settings',
    icon: Settings,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Banners',
    to: '/admin/banners',
    icon: Megaphone,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Homepage Layout',
    to: '/admin/homepage',
    icon: Sliders,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Contact Messages',
    to: '/admin/messages',
    icon: Mail,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Subscribers',
    to: '/admin/subscribers',
    icon: UserCheck,
    roles: ['admin', 'superadmin'],
  },
  {
    label: 'Audit Logs',
    to: '/admin/audit-logs',
    icon: ShieldAlert,
    roles: ['superadmin'],
  },
]

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useUiStore()
  const navigate = useNavigate()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [cacheClearing, setCacheClearing] = useState(false)
  const [cacheNotice, setCacheNotice] = useState<string | null>(null)

  const userRole = (user?.role || 'editor') as 'editor' | 'admin' | 'superadmin'

  const handleClearCache = async () => {
    try {
      setCacheClearing(true)
      await fetchApi('/api/admin/clear-cache', { method: 'POST' })
      setCacheNotice('Cache cleared!')
      setTimeout(() => setCacheNotice(null), 3000)
    } catch (err: any) {
      alert(`Failed to clear cache: ${err.message}`)
    } finally {
      setCacheClearing(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const roleBadgeColors: Record<string, string> = {
    superadmin: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300',
    admin: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300',
    editor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300',
    student: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300',
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Helmet>
        <title>Admin Workspace | Overtake Education</title>
        <meta name="robots" content="noindex, nofollow, noarchive" />
        <meta name="googlebot" content="noindex, nofollow" />
      </Helmet>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-slate-800 dark:bg-slate-900 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          {!collapsed ? (
            <Link to="/admin" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 font-bold text-white shadow">
                OE
              </span>
              <div>
                <span className="font-extrabold tracking-tight text-slate-900 dark:text-white">
                  OVERTAKE
                </span>
                <span className="ml-1 text-xs font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                  ADMIN
                </span>
              </div>
            </Link>
          ) : (
            <Link to="/admin" className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white shadow">
              OE
            </Link>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            if (item.roles && !item.roles.includes(userRole)) {
              return null
            }
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
                  } ${collapsed ? 'justify-center px-2' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            )
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'gap-3'}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {user?.name || 'Administrator'}
                </p>
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    roleBadgeColors[userRole] || roleBadgeColors.editor
                  }`}
                >
                  {userRole}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header Bar */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 md:hidden hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-6 w-6" />
            </button>
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Overtake Admin Workspace
            </span>
            {cacheNotice && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                {cacheNotice}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {/* Clear cache button */}
            <button
              onClick={handleClearCache}
              disabled={cacheClearing}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Purge in-memory API cache"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${cacheClearing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Purge Cache</span>
            </button>

            {/* View public site */}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </a>

            {/* Dark mode toggle */}
            <button
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Logout button */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page Content Outlet */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex w-72 flex-col bg-white p-4 shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <span className="font-bold text-slate-900 dark:text-white">Admin Navigation</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                if (item.roles && !item.roles.includes(userRole)) return null
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </div>
  )
}
