import React, { useCallback, useEffect, useState, useRef } from 'react'
import { fetchApi } from '@/lib/api'
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  Edit2,
  Copy,
  Check,
} from 'lucide-react'

interface MediaItem {
  _id: string
  originalName: string
  publicId: string
  /** Stored image URL (Cloudinary secure_url or /uploads/... for local disk) */
  secureUrl: string
  format: string
  bytes: number
  width: number
  height: number
  defaultAlt?: string
  referencesCount?: number
  createdAt: string
}

export const MediaLibraryPage: React.FC = () => {
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Edit Alt Modal State
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null)
  const [newAlt, setNewAlt] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Monotonic request id so a slow, stale response never overwrites newer results
  const requestIdRef = useRef(0)

  const loadMedia = useCallback(() => {
    const requestId = ++requestIdRef.current
    fetchApi<{ data: MediaItem[] }>(`/api/admin/media?search=${encodeURIComponent(search)}`)
      .then((res) => {
        if (requestId !== requestIdRef.current) return
        setItems(res.data)
        setLoading(false)
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) return
        console.error(err)
        setLoading(false)
      })
  }, [search])

  // Debounce search typing to avoid one API request per keystroke
  useEffect(() => {
    const timer = setTimeout(loadMedia, 250)
    return () => clearTimeout(timer)
  }, [loadMedia])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      alert('File exceeds maximum allowed limit of 5 MB.')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('defaultAlt', file.name.replace(/\.[^/.]+$/, ''))

      const res = await fetchApi<{ data: MediaItem }>('/api/admin/media', {
        method: 'POST',
        body: formData,
      })

      // Show the new image immediately, then refresh the list in the background
      if (res?.data) setItems((prev) => [res.data, ...prev.filter((m) => m._id !== res.data._id)])
      loadMedia()
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err: any) {
      alert(`Upload failed: ${err.message}`)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (item: MediaItem) => {
    if ((item.referencesCount ?? 0) > 0) {
      const confirmDelete = window.confirm(
        `Warning: This image is currently referenced in ${item.referencesCount} solution(s). Deleting it will cause broken image links. Are you sure you want to proceed?`
      )
      if (!confirmDelete) return
    } else {
      if (!window.confirm(`Permanently delete "${item.originalName}" from Cloudinary and database?`)) {
        return
      }
    }

    try {
      await fetchApi(`/api/admin/media/${item._id}`, { method: 'DELETE' })
      setItems((prev) => prev.filter((m) => m._id !== item._id))
    } catch (err: any) {
      alert(`Failed to delete media: ${err.message}`)
    }
  }

  const handleUpdateAlt = async () => {
    if (!editingItem) return
    try {
      await fetchApi(`/api/admin/media/${editingItem._id}/alt`, {
        method: 'PUT',
        body: JSON.stringify({ defaultAlt: newAlt }),
      })
      setItems((prev) =>
        prev.map((m) => (m._id === editingItem._id ? { ...m, defaultAlt: newAlt } : m))
      )
      setEditingItem(null)
    } catch (err: any) {
      alert(`Failed to update alt text: ${err.message}`)
    }
  }

  const copyToClipboard = (url: string, id: string) => {
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Media Library & Assets
          </h1>
          <p className="text-xs text-slate-500">
            Upload and optimize diagrams, illustrations, and figures stored on Cloudinary.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Optimizing & Uploading...' : 'Upload Image'}</span>
          </button>
        </div>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search images by name or alt text..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <span className="text-xs text-slate-500">
          Showing <strong>{items.length}</strong> media assets
        </span>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center dark:border-slate-800">
          <ImageIcon className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-300">
            No media assets found
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Upload images (PNG, JPG, WebP, SVG) up to 5 MB. They will automatically be converted to modern WebP format.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((item) => (
            <div
              key={item._id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Image Preview Box */}
              <div className="relative aspect-square w-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-2">
                <img
                  src={item.secureUrl}
                  alt={item.defaultAlt || item.originalName}
                  className="max-h-full max-w-full rounded-lg object-contain"
                  loading="lazy"
                />

                {/* Usage pill */}
                {(item.referencesCount ?? 0) > 0 && (
                  <span className="absolute left-2 top-2 rounded-md bg-indigo-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {item.referencesCount} used
                  </span>
                )}
              </div>

              {/* Details & Action Bar */}
              <div className="p-3">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white" title={item.originalName}>
                  {item.originalName}
                </p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{item.width}×{item.height}</span>
                  <span>{formatFileSize(item.bytes ?? 0)}</span>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                  <button
                    onClick={() => copyToClipboard(item.secureUrl, item._id)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                    title="Copy Image URL"
                  >
                    {copiedId === item._id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>URL</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingItem(item)
                        setNewAlt(item.defaultAlt || '')
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                      title="Edit default alt text"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="Delete asset"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Alt Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setEditingItem(null)}
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <h3 className="font-bold text-slate-900 dark:text-white">Edit Default Alt Text</h3>
            <p className="mt-1 text-xs text-slate-500">
              This alt text will auto-populate when this image is inserted into solutions.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alt Description*
              </label>
              <textarea
                value={newAlt}
                onChange={(e) => setNewAlt(e.target.value)}
                rows={3}
                placeholder="Descriptive explanation of the diagram..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateAlt}
                className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Save Alt Text
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
