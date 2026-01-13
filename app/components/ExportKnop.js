'use client'

import * as XLSX from 'xlsx'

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

// Export function for VoorraadTabel data
export function exportVoorraadToExcel(data) {
  if (!data || data.length === 0) {
    alert('Geen data om te exporteren')
    return
  }

  // Format data for Excel
  const formattedData = data.map(row => ({
    'Slachtdatum': formatDate(row.slachtdatum),
    'Leverdatum': formatDate(row.leverdatum),
    'Productiedatum': formatDate(row.productiedatum),
    'Herkomst': row.herkomst || '-',
    'Slachthuis': row.slachthuis || '-',
    'Classificatie': row.classificatie || '-',
    'Voorvoeten': row.voorvoeten ?? '-',
    'Achtervoeten': row.achtervoeten ?? '-'
  }))

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(formattedData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Voorraad')

  // Generate filename with current date
  const today = new Date()
  const day = String(today.getDate()).padStart(2, '0')
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const year = today.getFullYear()
  const filename = `Best_Star_Meat_Voorraad_${day}-${month}-${year}.xlsx`
  
  // Download file
  XLSX.writeFile(wb, filename)
}

// Export function for WeekOverzicht data
export function exportWeekOverzichtToExcel(data) {
  if (!data || data.length === 0) {
    alert('Geen data om te exporteren')
    return
  }

  // Format data for Excel
  const formattedData = data.map(row => ({
    'Week': `Week ${row.week} - ${row.year}`,
    'Totaal Voorvoeten': row.totaalVoorvoeten,
    'Totaal Achtervoeten': row.totaalAchtervoeten,
    'Aantal Entries': row.aantalEntries
  }))

  // Create workbook and worksheet
  const ws = XLSX.utils.json_to_sheet(formattedData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Weekoverzicht')

  // Generate filename with current date
  const today = new Date()
  const day = String(today.getDate()).padStart(2, '0')
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const year = today.getFullYear()
  const filename = `Best_Star_Meat_Weekoverzicht_${day}-${month}-${year}.xlsx`
  
  // Download file
  XLSX.writeFile(wb, filename)
}

// Component for VoorraadTabel export button
export default function ExportKnop({ data, onExport, label = 'Exporteren naar Excel' }) {
  const hasData = data && data.length > 0

  const handleExport = () => {
    if (onExport && hasData) {
      onExport(data)
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={!hasData}
      className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg shadow-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 flex items-center gap-2"
      aria-label={label}
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      {label}
    </button>
  )
}

