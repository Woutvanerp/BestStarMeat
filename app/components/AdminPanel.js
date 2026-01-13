'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useUserRole } from '../lib/useUserRole'

export default function AdminPanel() {
  const { role, isAdmin } = useUserRole()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  
  // Form state
  const [showAddForm, setShowAddForm] = useState(false)
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [newUserRole, setNewUserRole] = useState('planner')
  const [creating, setCreating] = useState(false)
  
  // Edit state
  const [editingUserId, setEditingUserId] = useState(null)
  const [editingRole, setEditingRole] = useState('')
  const [updating, setUpdating] = useState(false)
  
  // Delete state
  const [deletingUserId, setDeletingUserId] = useState(null)

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
    }
  }, [isAdmin])

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [successMessage])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setError('Niet ingelogd')
        return
      }

      const response = await fetch('/api/admin/get-users', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij ophalen gebruikers')
      }

      setUsers(result.users || [])
    } catch (err) {
      console.error('Error fetching users:', err)
      setError(err.message || 'Er is iets misgegaan bij het ophalen van gebruikers')
    } finally {
      setLoading(false)
    }
  }

  const generatePassword = () => {
    const length = 12
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }
    return password
  }

  const handleGeneratePassword = () => {
    setNewUserPassword(generatePassword())
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setCreating(true)
    setError(null)

    try {
      if (!newUserEmail || !newUserPassword || !newUserRole) {
        throw new Error('Vul alle velden in')
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('Niet ingelogd')
      }

      const response = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij aanmaken gebruiker')
      }

      setSuccessMessage('Gebruiker succesvol aangemaakt!')
      setNewUserEmail('')
      setNewUserPassword('')
      setNewUserRole('planner')
      setShowAddForm(false)
      await fetchUsers()
    } catch (err) {
      setError(err.message || 'Er is iets misgegaan')
    } finally {
      setCreating(false)
    }
  }

  const handleStartEdit = (user) => {
    setEditingUserId(user.id)
    setEditingRole(user.role)
    setError(null)
  }

  const handleCancelEdit = () => {
    setEditingUserId(null)
    setEditingRole('')
  }

  const handleUpdateRole = async (userId) => {
    setUpdating(true)
    setError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('Niet ingelogd')
      }

      const response = await fetch('/api/admin/update-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId,
          role: editingRole,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij bijwerken rol')
      }

      setSuccessMessage('Rol succesvol bijgewerkt!')
      setEditingUserId(null)
      setEditingRole('')
      await fetchUsers()
    } catch (err) {
      setError(err.message || 'Er is iets misgegaan')
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteUser = async (userId) => {
    const confirmed = window.confirm('Weet je zeker dat je deze gebruiker wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.')
    if (!confirmed) return

    setDeletingUserId(userId)
    setError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('Niet ingelogd')
      }

      const response = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ userId }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Fout bij verwijderen gebruiker')
      }

      setSuccessMessage('Gebruiker succesvol verwijderd!')
      await fetchUsers()
    } catch (err) {
      setError(err.message || 'Er is iets misgegaan')
    } finally {
      setDeletingUserId(null)
    }
  }

  // Don't render if not admin
  if (!isAdmin) {
    return null
  }

  // Debug logging
  console.log('AdminPanel rendered')

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-purple-100 text-purple-800'
      case 'planner':
        return 'bg-green-100 text-green-800'
      case 'viewer':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getRoleLabel = (role) => {
    switch (role) {
      case 'admin':
        return 'Admin'
      case 'planner':
        return 'Planner'
      case 'viewer':
        return 'Viewer'
      default:
        return role
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {/* Messages */}
        {successMessage && (
          <div className="bg-green-50 border-l-4 border-green-400 rounded-lg p-4 m-4" role="alert">
            <p className="text-green-800 text-sm font-medium">✓ {successMessage}</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-4 m-4" role="alert">
            <p className="text-red-800 text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Add User Button */}
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <button
            onClick={() => {
              setShowAddForm(!showAddForm)
              setError(null)
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
          >
            {showAddForm ? 'Annuleer' : '+ Nieuwe Gebruiker Toevoegen'}
          </button>
        </div>

        {/* Add User Form */}
        {showAddForm && (
          <div className="p-4 sm:p-6 border-b border-gray-200 bg-gray-50">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Nieuwe Gebruiker Toevoegen</h3>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="new-email" className="block text-sm font-medium text-gray-700 mb-2">
                    E-mailadres <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="new-email"
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="gebruiker@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-2">
                    Wachtwoord <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="new-password"
                      type="text"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      required
                      minLength={6}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      placeholder="Genereer of voer in"
                    />
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors text-sm"
                    >
                      Genereer
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="new-role" className="block text-sm font-medium text-gray-700 mb-2">
                    Rol <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="new-role"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
                  >
                    <option value="planner">Planner</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium rounded-lg transition-colors"
                >
                  {creating ? 'Aanmaken...' : 'Gebruiker Aanmaken'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Users Table */}
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">Laden...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-600">Geen gebruikers gevonden</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    E-mail
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Rol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Acties
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {editingUserId === user.id ? (
                        <select
                          value={editingRole}
                          onChange={(e) => setEditingRole(e.target.value)}
                          className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-sm"
                        >
                          <option value="planner">Planner</option>
                          <option value="viewer">Viewer</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                          {getRoleLabel(user.role)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {editingUserId === user.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateRole(user.id)}
                            disabled={updating}
                            className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs font-medium rounded transition-colors"
                          >
                            {updating ? 'Opslaan...' : 'Opslaan'}
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            disabled={updating}
                            className="px-3 py-1 bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white text-xs font-medium rounded transition-colors"
                          >
                            Annuleren
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleStartEdit(user)}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors"
                          >
                            Bewerken
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={deletingUserId === user.id}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-xs font-medium rounded transition-colors"
                          >
                            {deletingUserId === user.id ? 'Verwijderen...' : 'Verwijderen'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
  )
}

