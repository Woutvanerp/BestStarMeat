'use client'

import { useState } from 'react'

export default function WeekFilterBalk({ onApplyFilters, onClearFilters }) {
  const [isOpen, setIsOpen] = useState(false)
  const [filters, setFilters] = useState({
    slachtdatumVan: '',
    slachtdatumTot: '',
    leverdatumVan: '',
    leverdatumTot: '',
    productiedatumVan: '',
    productiedatumTot: '',
    herkomst: '',
    slachthuis: '',
    classificatie: 'Alle',
    weekNummer: '',
    jaar: '',
  })

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleApply = () => {
    // Clean up filters: remove empty strings and 'Alle' for classificatie
    const cleanedFilters = { ...filters }
    if (cleanedFilters.classificatie === 'Alle') {
      cleanedFilters.classificatie = ''
    }
    
    // Remove empty string values
    Object.keys(cleanedFilters).forEach((key) => {
      if (cleanedFilters[key] === '') {
        delete cleanedFilters[key]
      }
    })

    onApplyFilters(cleanedFilters)
  }

  const handleClear = () => {
    const emptyFilters = {
      slachtdatumVan: '',
      slachtdatumTot: '',
      leverdatumVan: '',
      leverdatumTot: '',
      productiedatumVan: '',
      productiedatumTot: '',
      herkomst: '',
      slachthuis: '',
      classificatie: 'Alle',
      weekNummer: '',
      jaar: '',
    }
    setFilters(emptyFilters)
    onClearFilters()
  }

  return (
    <div className="bg-white rounded-lg shadow-md mb-6">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500"
        aria-label={isOpen ? 'Sluit filters' : 'Open filters'}
        aria-expanded={isOpen}
      >
        <h3 className="text-xl font-bold text-gray-900">
          Filters
        </h3>
        <span className="text-gray-500 text-sm" aria-hidden="true">
          {isOpen ? '▼' : '▶'}
        </span>
      </button>

      {/* Filter Content */}
      {isOpen && (
        <div className="px-6 pb-6 border-t border-green-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
            {/* Slachtdatum Range */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Slachtdatum Van
              </label>
              <input
                type="date"
                value={filters.slachtdatumVan}
                onChange={(e) => handleFilterChange('slachtdatumVan', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Slachtdatum Tot
              </label>
              <input
                type="date"
                value={filters.slachtdatumTot}
                onChange={(e) => handleFilterChange('slachtdatumTot', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Leverdatum Range */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Leverdatum Van
              </label>
              <input
                type="date"
                value={filters.leverdatumVan}
                onChange={(e) => handleFilterChange('leverdatumVan', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Leverdatum Tot
              </label>
              <input
                type="date"
                value={filters.leverdatumTot}
                onChange={(e) => handleFilterChange('leverdatumTot', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Productiedatum Range */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Productiedatum Van
              </label>
              <input
                type="date"
                value={filters.productiedatumVan}
                onChange={(e) => handleFilterChange('productiedatumVan', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Productiedatum Tot
              </label>
              <input
                type="date"
                value={filters.productiedatumTot}
                onChange={(e) => handleFilterChange('productiedatumTot', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Herkomst */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Herkomst
              </label>
              <input
                type="text"
                value={filters.herkomst}
                onChange={(e) => handleFilterChange('herkomst', e.target.value)}
                placeholder="Zoek op herkomst..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Slachthuis */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Slachthuis
              </label>
              <input
                type="text"
                value={filters.slachthuis}
                onChange={(e) => handleFilterChange('slachthuis', e.target.value)}
                placeholder="Zoek op slachthuis..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Classificatie */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Classificatie
              </label>
              <select
                value={filters.classificatie}
                onChange={(e) => handleFilterChange('classificatie', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm bg-white"
              >
                <option value="Alle">Alle</option>
                <option value="Bio">Bio</option>
                <option value="BLK 2*">BLK 2*</option>
                <option value="Koe">Koe</option>
                <option value="VV">VV</option>
                <option value="Premium">Premium</option>
                <option value="Premium Jumbo">Premium Jumbo</option>
              </select>
            </div>

            {/* Week Nummer */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Week Nummer
              </label>
              <input
                type="number"
                value={filters.weekNummer}
                onChange={(e) => handleFilterChange('weekNummer', e.target.value)}
                placeholder="Bijv. 1-52"
                min="1"
                max="52"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>

            {/* Jaar */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Jaar
              </label>
              <input
                type="number"
                value={filters.jaar}
                onChange={(e) => handleFilterChange('jaar', e.target.value)}
                placeholder="Bijv. 2025"
                min="2000"
                max="2100"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none text-sm"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
            <button
              onClick={handleApply}
              className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              aria-label="Pas filters toe"
            >
              Filters Toepassen
            </button>
            <button
              onClick={handleClear}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              aria-label="Wis alle filters"
            >
              Filters Wissen
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

