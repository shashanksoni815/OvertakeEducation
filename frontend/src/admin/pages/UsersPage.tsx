import React, { useEffect, useState } from 'react'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import {
  Search,
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserX,
  UserCheck,
  LogOut,
} from 'lucide-react'

interface UserItem {
  _id: string
  name: string
  email: string
  role: 'student' | 'editor' | 'admin' | 'superadmin'
  isActive: boolean
  createdAt: string
  lastLoginAt?: string
}

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuthStore()
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('all')

  // Role modification dialog
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null)
  const [newRole, setNewRole] = useState<'student' | 'editor' | 'admin' | 'superadmin'>('student')
  const [updating, setUpdating] = useState(false)

  const loadUsers = () => {
    fetchApi<{ data: UserItem[] }>('/api/admin/users')
      .then((res) => {
        setUsers(res.data)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  const handleUpdateRole = async () => {
    if (!selectedUser) return
    try {
      setUpdating(true)
      await fetchApi(`/api/admin/users/${selectedUser._id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      })
      setUsers((prev) =>
        prev.map((u) => (u._id === selectedUser._id ? { ...u, role: newRole } : u))
      )
      setSelectedUser(null)
    } catch (err: any) {
      alert(`Role change failed: ${err.message}`)
    } finally {
      setUpdating(false)
    }
  }

  const handleToggleActive = async (u: UserItem) => {
    const newStatus = !u.isActive
    const action = newStatus ? 'Reactivate' : 'Deactivate'
    if (!window.confirm(`${action} user account for ${u.email}?`)) return

    try {
      await fetchApi(`/api/admin/users/${u._id}/active`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: newStatus }),
      })
      setUsers((prev) =>
        prev.map((item) => (item._id === u._id ? { ...item, isActive: newStatus } : item))
      )
    } catch (err: any) {
      alert(`Action failed: ${err.message}`)
    }
  }

  const handleForceRevoke = async (u: UserItem) => {
    if (!window.confirm(`Force sign-out all active sessions for ${u.email}?`)) return
    try {
      await fetchApi(`/api/admin/users/${u._id}/revoke`, { method: 'POST' })
      alert(`Sessions revoked for ${u.email}`)
    } catch (err: any) {
      alert(`Revoke failed: ${err.message}`)
    }
  }

  const roleBadge = (role: string) => {
    switch (role) {
      case 'superadmin':
        return (
          <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-800 dark:bg-rose-950 dark:text-rose-300">
            <ShieldAlert className="h-3 w-3" /> Superadmin
          </span>
        )
      case 'admin':
        return (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            <ShieldCheck className="h-3 w-3" /> Admin
          </span>
        )
      case 'editor':
        return (
          <span className="flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            <Shield className="h-3 w-3" /> Editor
          </span>
        )
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Student
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            User Accounts & Role Permissions
          </h1>
          <p className="text-xs text-slate-500">
            Manage student registrations, editorial staff, and administrative access levels.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          {['all', 'superadmin', 'admin', 'editor', 'student'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                roleFilter === r
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">User</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Role</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Status</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300">Joined</th>
              <th className="p-3.5 font-semibold text-slate-700 dark:text-slate-300 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">Loading accounts...</td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">No users match criteria.</td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = u._id === currentUser?._id
                return (
                  <tr key={u._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {u.name} {isSelf && <span className="text-[10px] text-indigo-500 font-normal">(You)</span>}
                      </div>
                      <div className="text-slate-500">{u.email}</div>
                    </td>
                    <td className="p-3.5">{roleBadge(u.role)}</td>
                    <td className="p-3.5">
                      {u.isActive ? (
                        <span className="flex items-center gap-1 font-semibold text-emerald-600">
                          <UserCheck className="h-3.5 w-3.5" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 font-semibold text-rose-500">
                          <UserX className="h-3.5 w-3.5" /> Suspended
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedUser(u)
                            setNewRole(u.role)
                          }}
                          disabled={isSelf || (currentUser?.role !== 'superadmin' && (u.role === 'admin' || u.role === 'superadmin'))}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950"
                        >
                          Role
                        </button>

                        <button
                          onClick={() => handleToggleActive(u)}
                          disabled={isSelf}
                          className={`rounded-lg border px-2.5 py-1 font-semibold disabled:opacity-30 ${
                            u.isActive
                              ? 'border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40'
                              : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900/50 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>

                        <button
                          onClick={() => handleForceRevoke(u)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                          title="Revoke session tokens"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Role Change Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSelectedUser(null)} />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <h3 className="font-bold text-slate-900 dark:text-white">Change User Role</h3>
            <p className="mt-1 text-xs text-slate-500">
              Modifying permission tier for <strong>{selectedUser.name}</strong> ({selectedUser.email}).
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select New Role:
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="student">Student (Read only)</option>
                <option value="editor">Editor (Draft & Review)</option>
                {currentUser?.role === 'superadmin' && <option value="admin">Admin (Publish & Site)</option>}
                {currentUser?.role === 'superadmin' && <option value="superadmin">Superadmin (Full Access)</option>}
              </select>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSelectedUser(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateRole}
                disabled={updating}
                className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Confirm Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
