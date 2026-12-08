import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { Settings, Save, CheckCircle2, Sliders, Bell, RefreshCw } from 'lucide-react'

interface SiteSettingsData {
  siteTitle: string
  tagline: string
  supportEmail: string
  allowRegistrations: boolean
  maintenanceMode: boolean
  popup?: {
    enabled: boolean
    delaySeconds: number
    cooldownDays: number
    headline: string
    subheadline?: string
    benefits: string[]
  }
}

export const SiteSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettingsData>({
    siteTitle: 'Overtake Education',
    tagline: "India's Free Learning Hub",
    supportEmail: 'contact@overtake.education',
    allowRegistrations: true,
    maintenanceMode: false,
    popup: {
      enabled: true,
      delaySeconds: 15,
      cooldownDays: 7,
      headline: 'Join India’s Free Learning Revolution',
      benefits: ['100% Free NCERT Solutions', 'Step-by-step Video Walkthroughs', 'Downloadable PDF Notes'],
    },
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [regeneratingSitemap, setRegeneratingSitemap] = useState(false)
  const [sitemapMessage, setSitemapMessage] = useState<string | null>(null)

  const handleRegenerateSitemap = async () => {
    try {
      setRegeneratingSitemap(true)
      setSitemapMessage(null)
      const res = await fetchApi<{ message: string }>('/api/admin/sitemap/regenerate', {
        method: 'POST',
      })
      setSitemapMessage(res.message || 'Sitemaps regenerated successfully!')
      setTimeout(() => setSitemapMessage(null), 4000)
    } catch (err: any) {
      alert(`Failed to regenerate sitemap: ${err.message}`)
    } finally {
      setRegeneratingSitemap(false)
    }
  }

  useEffect(() => {
    fetchApi<{ data: SiteSettingsData }>('/api/admin/settings')
      .then((res) => {
        if (res.data) setSettings(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      setSaveSuccess(false)
      await fetchApi('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err: any) {
      alert(`Failed to save settings: ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-8 text-xs text-slate-400">Loading site settings...</div>
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Site & Platform Settings
          </h1>
          <p className="text-xs text-slate-500">
            Configure global website identity, access toggles, and conversion popups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRegenerateSitemap}
            disabled={regeneratingSitemap}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${regeneratingSitemap ? 'animate-spin' : ''}`} />
            <span>{regeneratingSitemap ? 'Regenerating...' : 'Regenerate Sitemap'}</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {sitemapMessage && (
        <div className="rounded-xl bg-indigo-50 p-4 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{sitemapMessage}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>Site settings successfully updated and live cache purged!</span>
        </div>
      )}

      {/* Global Identity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="h-4 w-4 text-indigo-600" />
          <span>Global Brand Information</span>
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Platform Name
            </label>
            <input
              type="text"
              value={settings.siteTitle}
              onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Official Tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Support / Contact Email
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Access Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="h-4 w-4 text-indigo-600" />
          <span>Access & Maintenance Flags</span>
        </h2>

        <div className="space-y-3">
          <label className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Open Student Registration
              </span>
              <p className="text-[11px] text-slate-400">
                Allow new students to create accounts and join the platform.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.allowRegistrations}
              onChange={(e) => setSettings({ ...settings, allowRegistrations: e.target.checked })}
              className="h-4 w-4 rounded text-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer">
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Maintenance Mode
              </span>
              <p className="text-[11px] text-slate-400">
                Display temporary maintenance notice on public routes.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
              className="h-4 w-4 rounded text-rose-600"
            />
          </label>
        </div>
      </div>

      {/* Conversion Popup Configuration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-indigo-600" />
            <span>Join Platform Registration Popup</span>
          </h2>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.popup?.enabled ?? true}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  popup: { ...settings.popup!, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 rounded text-indigo-600"
            />
            <span>Enabled</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Trigger Delay (Seconds)
            </label>
            <input
              type="number"
              min={1}
              value={settings.popup?.delaySeconds || 15}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  popup: { ...settings.popup!, delaySeconds: Number(e.target.value) || 15 },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Dismiss Cooldown (Days)
            </label>
            <input
              type="number"
              min={1}
              value={settings.popup?.cooldownDays || 7}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  popup: { ...settings.popup!, cooldownDays: Number(e.target.value) || 7 },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Popup Headline
            </label>
            <input
              type="text"
              value={settings.popup?.headline || ''}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  popup: { ...settings.popup!, headline: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>
    </form>
  )
}
