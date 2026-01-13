'use client'

import { useState } from 'react'
import AuthWrapper from './components/AuthWrapper'
import ToevoegFormulier from './components/ToevoegFormulier'
import FilterBalk from './components/FilterBalk'
import VoorraadTabel from './components/VoorraadTabel'
import WeekOverzicht from './components/WeekOverzicht'
import WeekFilterBalk from './components/WeekFilterBalk'
import { useUserRole } from './lib/useUserRole'
import AdminPanel from './components/AdminPanel'

export default function Home() {
  const { role, isAdmin, loading } = useUserRole()
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [filters, setFilters] = useState({})
  const [weekFilters, setWeekFilters] = useState({})
  
  const isViewer = role === 'viewer'
  
  // Debug logging (temporary)
  console.log('Current role:', role, 'Is admin:', isAdmin, 'Loading:', loading)
  console.log('isAdmin:', isAdmin)

  const handleFormSuccess = () => {
    // Trigger table refresh by updating the trigger value
    setRefreshTrigger((prev) => prev + 1)
  }

  const handleApplyFilters = (appliedFilters) => {
    setFilters(appliedFilters)
  }

  const handleClearFilters = () => {
    setFilters({})
  }

  const handleApplyWeekFilters = (appliedFilters) => {
    setWeekFilters(appliedFilters)
  }

  const handleClearWeekFilters = () => {
    setWeekFilters({})
  }

  return (
    <AuthWrapper>
      <main className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-green-700 text-white p-4 sm:p-6 border-b-4 border-red-600">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-2xl sm:text-3xl font-bold">Best Star Meat - Voorraadbeheer</h1>
            <p className="text-green-100 text-sm mt-1">Voorraadplanning voor runderen</p>
          </div>
        </header>
        {/* Main Content */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Admin Panel - Only visible to admins - AT THE TOP */}
          {isAdmin && (
            <div className="mt-6 mb-8 bg-purple-50 border-2 border-purple-300 rounded-lg p-6 shadow-lg">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Gebruikersbeheer</h2>
              <p className="text-sm text-gray-600 mb-4">Beheer gebruikers en rollen</p>
              <AdminPanel />
            </div>
          )}

          {/* Read-only mode banner for viewers */}
          {isViewer && (
            <div className="mb-6 bg-blue-50 border-l-4 border-blue-400 rounded-lg p-4" role="alert">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-blue-800 text-sm font-medium">
                  Je bekijkt de voorraad in alleen-lezen modus. Je hebt geen rechten om wijzigingen aan te brengen.
                </p>
              </div>
            </div>
          )}

          {/* Add Form Section */}
          <section className="mb-8 sm:mb-10">
            <ToevoegFormulier onSuccess={handleFormSuccess} />
          </section>

          {/* Filters Section */}
          <section className="mb-10 sm:mb-12">
            <div className="mb-6">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                Alle Voorraden
              </h2>
              <p className="text-sm text-gray-600">Bekijk en beheer alle voorraadgegevens</p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4">
              <FilterBalk onApplyFilters={handleApplyFilters} onClearFilters={handleClearFilters} />
            </div>
            <VoorraadTabel refreshTrigger={refreshTrigger} filters={filters} />
          </section>

          {/* Week Overview Section */}
          <section className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t-4 border-green-600">
            <div className="mb-6">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                Weekoverzicht
              </h2>
              <p className="text-sm text-gray-600">Geaggregeerde voorraadgegevens per week (gebaseerd op productiedatum)</p>
            </div>
            <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-4">
              <WeekFilterBalk onApplyFilters={handleApplyWeekFilters} onClearFilters={handleClearWeekFilters} />
            </div>
            <WeekOverzicht refreshTrigger={refreshTrigger} filters={weekFilters} />
          </section>
        </div>
      </main>
    </AuthWrapper>
  )
}

