'use client'

import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useUserRole } from '../lib/useUserRole'

export default function ToevoegFormulier({ onSuccess }) {
  const { role } = useUserRole()
  const [formData, setFormData] = useState({
    slachtdatum: '',
    leverdatum: '',
    productiedatum: '',
    herkomst: '',
    slachthuis: '',
    classificatie: 'Bio',
    voorvoeten: '',
    achtervoeten: '',
  })

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  
  const isViewer = role === 'viewer'
  const isPlanner = role === 'planner'
  
  // Hide form completely for viewers
  if (isViewer) {
    return null
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
    // Clear error when user starts typing
    if (error) setError(null)
    if (success) setSuccess(false)
    // Clear field-specific error
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const validateForm = () => {
    const errors = {}
    const requiredFields = [
      'slachtdatum',
      'leverdatum',
      'productiedatum',
      'herkomst',
      'slachthuis',
      'classificatie',
    ]
    
    // Check required fields
    for (const field of requiredFields) {
      if (!formData[field] || formData[field].trim() === '') {
        errors[field] = `Vul alstublieft het veld "${getFieldLabel(field)}" in.`
      }
    }

    // Text field validation (minimum 2 characters)
    if (formData.herkomst && formData.herkomst.trim().length < 2) {
      errors.herkomst = 'Herkomst moet minimaal 2 karakters bevatten.'
    }
    if (formData.slachthuis && formData.slachthuis.trim().length < 2) {
      errors.slachthuis = 'Slachthuis moet minimaal 2 karakters bevatten.'
    }

    // Date validation
    if (formData.slachtdatum && formData.productiedatum) {
      const slachtdatum = new Date(formData.slachtdatum)
      const productiedatum = new Date(formData.productiedatum)
      if (productiedatum <= slachtdatum) {
        errors.productiedatum = 'Productiedatum moet na slachtdatum zijn.'
      }
    }

    if (formData.productiedatum && formData.leverdatum) {
      const productiedatum = new Date(formData.productiedatum)
      const leverdatum = new Date(formData.leverdatum)
      if (leverdatum < productiedatum) {
        errors.leverdatum = 'Leverdatum moet na of gelijk aan productiedatum zijn.'
      }
    }

    // Quantity validation
    const voorvoetenNum = formData.voorvoeten !== '' ? parseInt(formData.voorvoeten) : null
    const achtervoetenNum = formData.achtervoeten !== '' ? parseInt(formData.achtervoeten) : null

    if (formData.voorvoeten !== '' && (isNaN(voorvoetenNum) || voorvoetenNum < 0)) {
      errors.voorvoeten = 'Voorvoeten moet een geldig getal zijn (minimaal 0).'
    }
    if (formData.achtervoeten !== '' && (isNaN(achtervoetenNum) || achtervoetenNum < 0)) {
      errors.achtervoeten = 'Achtervoeten moet een geldig getal zijn (minimaal 0).'
    }

    // At least one quantity must be > 0
    if ((voorvoetenNum === null || voorvoetenNum === 0) && (achtervoetenNum === null || achtervoetenNum === 0)) {
      errors.voorvoeten = errors.voorvoeten || 'Vul minimaal één hoeveelheid in (voorvoeten of achtervoeten).'
      errors.achtervoeten = errors.achtervoeten || 'Vul minimaal één hoeveelheid in (voorvoeten of achtervoeten).'
    }

    setFieldErrors(errors)
    
    if (Object.keys(errors).length > 0) {
      // Return first error for general error message
      return Object.values(errors)[0]
    }

    return null
  }

  const getFieldLabel = (fieldName) => {
    const labels = {
      slachtdatum: 'Slachtdatum',
      leverdatum: 'Leverdatum',
      productiedatum: 'Productiedatum',
      herkomst: 'Herkomst',
      slachthuis: 'Slachthuis',
      classificatie: 'Classificatie',
      voorvoeten: 'Voorvoeten',
      achtervoeten: 'Achtervoeten',
    }
    return labels[fieldName] || fieldName
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate form
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      // Scroll to first error field
      const firstErrorField = Object.keys(fieldErrors)[0]
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' })
          element.focus()
        }
      }
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      // Prepare data for insertion
      const insertData = {
        slachtdatum: formData.slachtdatum,
        leverdatum: formData.leverdatum,
        productiedatum: formData.productiedatum,
        herkomst: formData.herkomst.trim(),
        slachthuis: formData.slachthuis.trim(),
        classificatie: formData.classificatie,
        voorvoeten: formData.voorvoeten !== '' ? parseInt(formData.voorvoeten) : null,
        achtervoeten: formData.achtervoeten !== '' ? parseInt(formData.achtervoeten) : null,
      }

      const { error: supabaseError } = await supabase
        .from('voorraden')
        .insert([insertData])

      if (supabaseError) {
        throw supabaseError
      }

      // Success!
      setSuccess(true)
      
      // Clear form
      setFormData({
        slachtdatum: '',
        leverdatum: '',
        productiedatum: '',
        herkomst: '',
        slachthuis: '',
        classificatie: 'Bio',
        voorvoeten: '',
        achtervoeten: '',
      })
      setFieldErrors({})

      // Trigger refresh callback if provided
      if (onSuccess) {
        onSuccess()
      }

      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccess(false)
      }, 5000)
    } catch (err) {
      console.error('Error adding voorraad:', err)
      setError('Er is iets misgegaan. Probeer het opnieuw.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-8">
      <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
        Nieuwe Voorraad Toevoegen
      </h3>

      {success && (
        <div className="mb-4 bg-green-50 border-l-4 border-green-400 rounded-lg p-4" role="alert" aria-live="polite">
          <p className="text-green-800 text-sm font-medium">
            ✓ Voorraad succesvol toegevoegd!
          </p>
        </div>
      )}

      {error && (
        <div className="mb-4 bg-red-50 border-l-4 border-red-400 rounded-lg p-4" role="alert" aria-live="assertive">
          <p className="text-red-800 text-sm font-medium">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Slachtdatum */}
          <div>
            <label
              htmlFor="slachtdatum"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Slachtdatum <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              id="slachtdatum"
              name="slachtdatum"
              value={formData.slachtdatum}
              onChange={handleChange}
              required
              aria-required="true"
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.slachtdatum
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.slachtdatum
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.slachtdatum && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.slachtdatum}</p>
            )}
          </div>

          {/* Leverdatum */}
          <div>
            <label
              htmlFor="leverdatum"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Leverdatum <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              id="leverdatum"
              name="leverdatum"
              value={formData.leverdatum}
              onChange={handleChange}
              required
              aria-required="true"
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.leverdatum
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.leverdatum
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.leverdatum && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.leverdatum}</p>
            )}
          </div>

          {/* Productiedatum */}
          <div>
            <label
              htmlFor="productiedatum"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Productiedatum <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              id="productiedatum"
              name="productiedatum"
              value={formData.productiedatum}
              onChange={handleChange}
              required
              aria-required="true"
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.productiedatum
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.productiedatum
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.productiedatum && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.productiedatum}</p>
            )}
          </div>

          {/* Herkomst */}
          <div>
            <label
              htmlFor="herkomst"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Herkomst <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="herkomst"
              name="herkomst"
              value={formData.herkomst}
              onChange={handleChange}
              placeholder="Bijv. Nederland"
              required
              aria-required="true"
              minLength={2}
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.herkomst
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.herkomst && formData.herkomst.trim().length >= 2
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.herkomst && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.herkomst}</p>
            )}
          </div>

          {/* Slachthuis */}
          <div>
            <label
              htmlFor="slachthuis"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Slachthuis <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="slachthuis"
              name="slachthuis"
              value={formData.slachthuis}
              onChange={handleChange}
              placeholder="Bijv. Slachthuis Amsterdam"
              required
              aria-required="true"
              minLength={2}
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.slachthuis
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.slachthuis && formData.slachthuis.trim().length >= 2
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.slachthuis && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.slachthuis}</p>
            )}
          </div>

          {/* Classificatie */}
          <div>
            <label
              htmlFor="classificatie"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Classificatie <span className="text-red-500">*</span>
            </label>
            <select
              id="classificatie"
              name="classificatie"
              value={formData.classificatie}
              onChange={handleChange}
              required
              aria-required="true"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition bg-white"
            >
              <option value="Bio">Bio</option>
              <option value="BLK 2*">BLK 2*</option>
              <option value="Koe">Koe</option>
              <option value="VV">VV</option>
              <option value="Premium">Premium</option>
              <option value="Premium Jumbo">Premium Jumbo</option>
            </select>
          </div>

          {/* Voorvoeten */}
          <div>
            <label
              htmlFor="voorvoeten"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Voorvoeten
            </label>
            <input
              type="number"
              id="voorvoeten"
              name="voorvoeten"
              value={formData.voorvoeten}
              onChange={handleChange}
              min="0"
              step="1"
              placeholder="0"
              aria-label="Voorvoeten (optioneel)"
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.voorvoeten
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.voorvoeten && parseInt(formData.voorvoeten) > 0
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.voorvoeten && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.voorvoeten}</p>
            )}
          </div>

          {/* Achtervoeten */}
          <div>
            <label
              htmlFor="achtervoeten"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Achtervoeten
            </label>
            <input
              type="number"
              id="achtervoeten"
              name="achtervoeten"
              value={formData.achtervoeten}
              onChange={handleChange}
              min="0"
              step="1"
              placeholder="0"
              aria-label="Achtervoeten (optioneel)"
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 outline-none transition ${
                fieldErrors.achtervoeten
                  ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                  : formData.achtervoeten && parseInt(formData.achtervoeten) > 0
                  ? 'border-green-500 focus:ring-green-500 focus:border-green-500'
                  : 'border-gray-300 focus:ring-green-500 focus:border-green-500'
              }`}
            />
            {fieldErrors.achtervoeten && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.achtervoeten}</p>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium rounded-lg shadow-md transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 min-w-[160px]"
            aria-label={loading ? 'Bezig met toevoegen' : 'Voeg voorraad toe'}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Bezig...
              </span>
            ) : 'Toevoegen'}
          </button>
        </div>
      </form>
    </div>
  )
}

