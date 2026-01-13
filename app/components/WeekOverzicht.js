'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ExportKnop, { exportWeekOverzichtToExcel } from './ExportKnop'

// Helper function to get week number from date
function getWeekNumber(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + 4 - (d.getDay() || 7))
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7)
  return { week: weekNo, year: d.getFullYear() }
}

export default function WeekOverzicht({ refreshTrigger, filters = {} }) {
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchWeekData()
  }, [refreshTrigger, filters])

  const fetchWeekData = async () => {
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
      query = query.order('productiedatum', { ascending: false })

      const { data, error: supabaseError } = await query

      if (supabaseError) {
        throw supabaseError
      }

      // Group entries by week based on productiedatum
      const weekMap = new Map()

      if (data && data.length > 0) {
        data.forEach((entry) => {
          if (!entry.productiedatum) return // Skip entries without productiedatum

          const { week, year } = getWeekNumber(entry.productiedatum)
          const weekKey = `${year}-W${week.toString().padStart(2, '0')}`

          // Apply week number filter
          if (filters.weekNummer && parseInt(filters.weekNummer) !== week) {
            return
          }

          // Apply year filter
          if (filters.jaar && parseInt(filters.jaar) !== year) {
            return
          }

          if (!weekMap.has(weekKey)) {
            weekMap.set(weekKey, {
              week,
              year,
              weekKey,
              totaalVoorvoeten: 0,
              totaalAchtervoeten: 0,
              aantalEntries: 0,
            })
          }

          const weekEntry = weekMap.get(weekKey)
          weekEntry.totaalVoorvoeten += entry.voorvoeten || 0
          weekEntry.totaalAchtervoeten += entry.achtervoeten || 0
          weekEntry.aantalEntries += 1
        })
      }

      // Convert map to array and sort chronologically (most recent first)
      const sortedWeeks = Array.from(weekMap.values()).sort((a, b) => {
        if (a.year !== b.year) {
          return b.year - a.year // Most recent year first
        }
        return b.week - a.week // Most recent week first
      })

      setWeekData(sortedWeeks)
    } catch (err) {
      console.error('Error fetching week data:', err)
      setError('Er is iets misgegaan. Probeer het opnieuw.')
    } finally {
      setLoading(false)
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
      <div className="bg-red-50 border-l-4 border-red-400 rounded-lg p-4 mb-6" role="alert" aria-live="assertive">
        <p className="text-red-800 text-sm font-medium">{error}</p>
      </div>
    )
  }

  if (weekData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <p className="text-gray-600 text-lg">Geen weekgegevens gevonden</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Manual Refresh Button and Export Button */}
      <div className="flex justify-between items-center px-4 pt-4 pb-2">
        <button
          onClick={fetchWeekData}
          disabled={loading}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 text-gray-700 text-sm font-medium rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          aria-label="Ververs weekoverzicht"
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Ververs
          </span>
        </button>
        <ExportKnop 
          data={weekData} 
          onExport={exportWeekOverzichtToExcel}
          label="📊 Exporteren naar Excel"
        />
      </div>

      <div className="overflow-x-auto -mx-4 sm:mx-0">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200">
                Week
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200">
                Totaal Voorvoeten
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200">
                Totaal Achtervoeten
              </th>
              <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200">
                Aantal Entries
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {weekData.map((week, index) => (
              <tr
                key={week.weekKey}
                className={`transition-colors duration-150 ${
                  index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                } hover:bg-blue-50`}
              >
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  Week {week.week} - {week.year}
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                  {week.totaalVoorvoeten.toLocaleString('nl-NL')}
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                  {week.totaalAchtervoeten.toLocaleString('nl-NL')}
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {week.aantalEntries}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

