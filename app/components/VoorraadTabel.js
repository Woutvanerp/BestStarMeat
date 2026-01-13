'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useUserRole } from '../lib/useUserRole'
import ExportKnop, { exportVoorraadToExcel } from './ExportKnop'

// Helper function to format date as DD-MM-YYYY
const formatDate = (dateString) => {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}-${month}-${year}`
  } catch (error) {
    return '-'
  }
}

// Helper function to format date for input (YYYY-MM-DD)
const formatDateForInput = (dateString) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  } catch (error) {
    return ''
  }
}

// Helper function to get badge color for classification
const getClassificatieBadgeColor = (classificatie) => {
  const colors = {
    'Bio': 'bg-green-100 text-green-800',
    'BLK 2*': 'bg-blue-100 text-blue-800',
    'Koe': 'bg-purple-100 text-purple-800',
    'VV': 'bg-yellow-100 text-yellow-800',
    'Premium': 'bg-indigo-100 text-indigo-800',
    'Premium Jumbo': 'bg-pink-100 text-pink-800',
  }
  return colors[classificatie] || 'bg-gray-100 text-gray-800'
}

export default function VoorraadTabel({ refreshTrigger, filters = {} }) {
  const { role } = useUserRole()
  const [voorraden, setVoorraden] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editData, setEditData] = useState({})
  const [deleteLoading, setDeleteLoading] = useState(null)
  const [updateLoading, setUpdateLoading] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [operationError, setOperationError] = useState(null)
  const [editFieldErrors, setEditFieldErrors] = useState({})
  
  const isViewer = role === 'viewer'
  const isPlanner = role === 'planner'

  useEffect(() => {
    // Clear success message after 3 seconds
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [successMessage])

  const fetchVoorraden = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Start building the query
      let query = supabase.from('voorraden').select('*')

      // Apply date range filters
      if (filters.slachtdatumVan) {
        query = query.gte('slachtdatum', filters.slachtdatumVan)
      }
      if (filters.slachtdatumTot) {
        query = query.lte('slachtdatum', filters.slachtdatumTot)
      }
      if (filters.leverdatumVan) {
        query = query.gte('leverdatum', filters.leverdatumVan)
      }
      if (filters.leverdatumTot) {
        query = query.lte('leverdatum', filters.leverdatumTot)
      }
      if (filters.productiedatumVan) {
        query = query.gte('productiedatum', filters.productiedatumVan)
      }
      if (filters.productiedatumTot) {
        query = query.lte('productiedatum', filters.productiedatumTot)
      }

      // Apply text filters (case-insensitive partial matching)
      if (filters.herkomst) {
        query = query.ilike('herkomst', `%${filters.herkomst}%`)
      }
      if (filters.slachthuis) {
        query = query.ilike('slachthuis', `%${filters.slachthuis}%`)
      }

      // Apply classificatie filter
      if (filters.classificatie) {
        query = query.eq('classificatie', filters.classificatie)
      }

      // Apply ordering
      query = query.order('slachtdatum', { ascending: false })

      const { data, error: supabaseError } = await query

      if (supabaseError) {
        throw supabaseError
      }

      setVoorraden(data || [])
    } catch (err) {
      console.error('Error fetching voorraden:', err)
      setError('Er is iets misgegaan. Probeer het opnieuw.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    fetchVoorraden()
  }, [refreshTrigger, fetchVoorraden])

  const handleEdit = (voorraad) => {
    setEditingId(voorraad.id)
    setEditData({
      slachtdatum: formatDateForInput(voorraad.slachtdatum),
      leverdatum: formatDateForInput(voorraad.leverdatum),
      productiedatum: formatDateForInput(voorraad.productiedatum),
      herkomst: voorraad.herkomst || '',
      slachthuis: voorraad.slachthuis || '',
      classificatie: voorraad.classificatie || 'Bio',
      voorvoeten: voorraad.voorvoeten ?? '',
      achtervoeten: voorraad.achtervoeten ?? '',
    })
    setOperationError(null)
    setEditFieldErrors({})
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditData({})
    setOperationError(null)
    setEditFieldErrors({})
  }

  const handleEditChange = (field, value) => {
    setEditData((prev) => ({
      ...prev,
      [field]: value,
    }))
    setOperationError(null)
    // Clear field-specific error
    if (editFieldErrors[field]) {
      setEditFieldErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const validateEditData = () => {
    const errors = {}
    
    // Check required fields
    const requiredFields = ['slachtdatum', 'leverdatum', 'productiedatum', 'herkomst', 'slachthuis', 'classificatie']
    for (const field of requiredFields) {
      if (!editData[field] || editData[field].trim() === '') {
        errors[field] = 'Verplicht veld'
      }
    }

    // Text field validation (minimum 2 characters)
    if (editData.herkomst && editData.herkomst.trim().length < 2) {
      errors.herkomst = 'Minimaal 2 karakters'
    }
    if (editData.slachthuis && editData.slachthuis.trim().length < 2) {
      errors.slachthuis = 'Minimaal 2 karakters'
    }

    // Date validation
    if (editData.slachtdatum && editData.productiedatum) {
      const slachtdatum = new Date(editData.slachtdatum)
      const productiedatum = new Date(editData.productiedatum)
      if (productiedatum <= slachtdatum) {
        errors.productiedatum = 'Moet na slachtdatum zijn'
      }
    }

    if (editData.productiedatum && editData.leverdatum) {
      const productiedatum = new Date(editData.productiedatum)
      const leverdatum = new Date(editData.leverdatum)
      if (leverdatum < productiedatum) {
        errors.leverdatum = 'Moet na of gelijk aan productiedatum zijn'
      }
    }

    // Quantity validation
    const voorvoetenNum = editData.voorvoeten !== '' ? parseInt(editData.voorvoeten) : null
    const achtervoetenNum = editData.achtervoeten !== '' ? parseInt(editData.achtervoeten) : null

    if (editData.voorvoeten !== '' && (isNaN(voorvoetenNum) || voorvoetenNum < 0)) {
      errors.voorvoeten = 'Minimaal 0'
    }
    if (editData.achtervoeten !== '' && (isNaN(achtervoetenNum) || achtervoetenNum < 0)) {
      errors.achtervoeten = 'Minimaal 0'
    }

    // At least one quantity must be > 0
    if ((voorvoetenNum === null || voorvoetenNum === 0) && (achtervoetenNum === null || achtervoetenNum === 0)) {
      errors.voorvoeten = errors.voorvoeten || 'Minimaal één hoeveelheid > 0'
      errors.achtervoeten = errors.achtervoeten || 'Minimaal één hoeveelheid > 0'
    }

    setEditFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleUpdate = async (id) => {
    // Validate before updating
    if (!validateEditData()) {
      setOperationError('Corrigeer de fouten voordat je opslaat.')
      return
    }

    try {
      setUpdateLoading(id)
      setOperationError(null)

      // Prepare update data
      const updateData = {
        slachtdatum: editData.slachtdatum,
        leverdatum: editData.leverdatum,
        productiedatum: editData.productiedatum,
        herkomst: editData.herkomst.trim(),
        slachthuis: editData.slachthuis.trim(),
        classificatie: editData.classificatie,
        voorvoeten: editData.voorvoeten !== '' ? parseInt(editData.voorvoeten) : null,
        achtervoeten: editData.achtervoeten !== '' ? parseInt(editData.achtervoeten) : null,
      }

      const { error: supabaseError } = await supabase
        .from('voorraden')
        .update(updateData)
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setSuccessMessage('Voorraad succesvol bijgewerkt!')
      setEditingId(null)
      setEditData({})
      setEditFieldErrors({})
      await fetchVoorraden()
    } catch (err) {
      console.error('Error updating voorraad:', err)
      setOperationError('Er is iets misgegaan. Probeer het opnieuw.')
    } finally {
      setUpdateLoading(null)
    }
  }

  const handleDelete = async (id) => {
    const confirmed = window.confirm('Weet je zeker dat je deze voorraad wilt verwijderen?')
    if (!confirmed) return

    try {
      setDeleteLoading(id)
      setOperationError(null)

      const { error: supabaseError } = await supabase
        .from('voorraden')
        .delete()
        .eq('id', id)

      if (supabaseError) {
        throw supabaseError
      }

      setSuccessMessage('Voorraad succesvol verwijderd!')
      await fetchVoorraden()
    } catch (err) {
      console.error('Error deleting voorraad:', err)
      setOperationError('Er is iets misgegaan. Probeer het opnieuw.')
    } finally {
      setDeleteLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-12 bg-white rounded-lg shadow-md">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <div className="text-gray-600 text-lg font-medium">Laden...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
        <p className="text-red-800 text-sm">{error}</p>
      </div>
    )
  }

  if (voorraden.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <p className="text-gray-600 text-lg">Geen voorraden gevonden</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Read-only mode indicator for viewers */}
      {isViewer && (
        <div className="bg-blue-50 border-l-4 border-blue-400 rounded-lg p-4 m-4" role="alert">
          <p className="text-blue-800 text-sm font-medium">
            📖 Alleen-lezen modus - Je kunt geen wijzigingen aanbrengen
          </p>
        </div>
      )}

      {/* Success/Error Messages */}
      {successMessage && (
        <div className="bg-green-50 border-l-4 border-green-400 rounded-lg p-4 m-4" role="alert" aria-live="polite">
          <p className="text-green-800 text-sm font-medium">✓ {successMessage}</p>
        </div>
      )}

      {operationError && (
        <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-4 m-4" role="alert" aria-live="assertive">
          <p className="text-red-800 text-sm font-medium">{operationError}</p>
        </div>
      )}

      {/* Manual Refresh Button and Export Button */}
      <div className="flex justify-between items-center px-4 pt-4 pb-2">
        <button
          onClick={fetchVoorraden}
          disabled={loading}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 text-gray-700 text-sm font-medium rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          aria-label="Ververs tabel"
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Ververs
          </span>
        </button>
        <ExportKnop 
          data={voorraden} 
          onExport={exportVoorraadToExcel}
          label="📊 Exporteren naar Excel"
        />
      </div>

      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-green-50">
            <tr>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Slachtdatum
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Leverdatum
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Productiedatum
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Herkomst
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Slachthuis
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Classificatie
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Voorvoeten
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                Achtervoeten
              </th>
              {isPlanner && (
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Acties
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {voorraden.map((voorraad, index) => {
              const isEditing = editingId === voorraad.id && isPlanner
              const isDeleting = deleteLoading === voorraad.id
              const isUpdating = updateLoading === voorraad.id

              return (
                <tr
                  key={voorraad.id || index}
                  className={`transition-colors duration-150 ${isEditing ? 'bg-green-50' : index % 2 === 0 ? 'bg-white' : 'bg-green-50'} hover:bg-green-100`}
                >
                  {isEditing ? (
                    <>
                      {/* Edit Mode */}
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="date"
                          value={editData.slachtdatum}
                          onChange={(e) => handleEditChange('slachtdatum', e.target.value)}
                          aria-label="Slachtdatum"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.slachtdatum
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.slachtdatum
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.slachtdatum && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.slachtdatum}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="date"
                          value={editData.leverdatum}
                          onChange={(e) => handleEditChange('leverdatum', e.target.value)}
                          aria-label="Leverdatum"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.leverdatum
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.leverdatum
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.leverdatum && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.leverdatum}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="date"
                          value={editData.productiedatum}
                          onChange={(e) => handleEditChange('productiedatum', e.target.value)}
                          aria-label="Productiedatum"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.productiedatum
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.productiedatum
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.productiedatum && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.productiedatum}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="text"
                          value={editData.herkomst}
                          onChange={(e) => handleEditChange('herkomst', e.target.value)}
                          aria-label="Herkomst"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.herkomst
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.herkomst && editData.herkomst.trim().length >= 2
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.herkomst && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.herkomst}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="text"
                          value={editData.slachthuis}
                          onChange={(e) => handleEditChange('slachthuis', e.target.value)}
                          aria-label="Slachthuis"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.slachthuis
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.slachthuis && editData.slachthuis.trim().length >= 2
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.slachthuis && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.slachthuis}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <select
                          value={editData.classificatie}
                          onChange={(e) => handleEditChange('classificatie', e.target.value)}
                          aria-label="Classificatie"
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
                        >
                          <option value="Bio">Bio</option>
                          <option value="BLK 2*">BLK 2*</option>
                          <option value="Koe">Koe</option>
                          <option value="VV">VV</option>
                          <option value="Premium">Premium</option>
                          <option value="Premium Jumbo">Premium Jumbo</option>
                        </select>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="number"
                          value={editData.voorvoeten}
                          onChange={(e) => handleEditChange('voorvoeten', e.target.value)}
                          min="0"
                          step="1"
                          aria-label="Voorvoeten"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.voorvoeten
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.voorvoeten && parseInt(editData.voorvoeten) > 0
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.voorvoeten && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.voorvoeten}</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <input
                          type="number"
                          value={editData.achtervoeten}
                          onChange={(e) => handleEditChange('achtervoeten', e.target.value)}
                          min="0"
                          step="1"
                          aria-label="Achtervoeten"
                          className={`w-full px-2 py-1 text-sm border rounded focus:ring-2 outline-none ${
                            editFieldErrors.achtervoeten
                              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                              : editData.achtervoeten && parseInt(editData.achtervoeten) > 0
                              ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                              : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
                          }`}
                        />
                        {editFieldErrors.achtervoeten && (
                          <span className="text-xs text-red-600 block mt-1">{editFieldErrors.achtervoeten}</span>
                        )}
                      </td>
                      {isPlanner && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleUpdate(voorraad.id)}
                              disabled={isUpdating}
                              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs font-medium rounded shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500 min-w-[60px]"
                              title="Opslaan"
                              aria-label="Opslaan wijzigingen"
                            >
                              {isUpdating ? (
                                <span className="flex items-center gap-1">
                                  <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Bezig...
                                </span>
                              ) : '✓'}
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={isUpdating}
                              className="px-3 py-1.5 bg-gray-500 hover:bg-gray-600 disabled:bg-gray-400 text-white text-xs font-medium rounded shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-gray-500 min-w-[60px]"
                              title="Annuleren"
                              aria-label="Annuleer wijzigingen"
                            >
                              ✕
                            </button>
                          </div>
                        </td>
                      )}
                    </>
                  ) : (
                    <>
                      {/* View Mode */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(voorraad.slachtdatum)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(voorraad.leverdatum)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatDate(voorraad.productiedatum)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {voorraad.herkomst || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {voorraad.slachthuis || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {voorraad.classificatie ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getClassificatieBadgeColor(voorraad.classificatie)}`}>
                            {voorraad.classificatie}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {voorraad.voorvoeten ?? '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {voorraad.achtervoeten ?? '-'}
                      </td>
                      {isPlanner && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEdit(voorraad)}
                              disabled={isDeleting || editingId !== null}
                              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs font-medium rounded shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500 min-w-[44px]"
                              title="Bewerken"
                              aria-label="Bewerk voorraad"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDelete(voorraad.id)}
                              disabled={isDeleting || editingId !== null}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-xs font-medium rounded shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-red-500 min-w-[44px]"
                              title="Verwijderen"
                              aria-label="Verwijder voorraad"
                            >
                              {isDeleting ? (
                                <svg className="animate-spin h-4 w-4 mx-auto" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                              ) : '🗑️'}
                            </button>
                          </div>
                        </td>
                      )}
                    </>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
