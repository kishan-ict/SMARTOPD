import { useCallback, useEffect, useState } from 'react'
import { Download, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react'
import { DiseaseBar } from '../components/Charts/Charts'
import { api, errMsg } from '../services/api'

interface ReportMedication {
  medicine_name: string
  strength: string | null
  dosage_form: string | null
  dosage: string | null
  duration: string | null
  quantity: number | null
  quantity_unit: string | null
  quantity_needs_verification: boolean
}

interface PatientReport {
  visit_id: string
  patient_id: string
  patient_code: string
  patient_name: string
  consultation_date: string
  diagnosis: string
  medications: ReportMedication[]
  investigations: string[]
}

interface MedicineTotal {
  medicine_name: string
  strength: string | null
  dosage_form: string | null
  quantity_unit: string | null
  known_subtotal: number
  total_quantity: number | null
  missing_quantity_records: number
}

interface DailyReportData {
  patient_report: PatientReport[]
  medicine_totals: MedicineTotal[]
  disease_counts: { diagnosis: string; count: number }[]
  statistics: {
    total_patients: number
    total_consultations: number
    total_medicines: number
    investigations_advised: number
  }
}

function localDateISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function cellText(value: unknown): string {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function csvCell(value: unknown): string {
  let text = cellText(value)
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function spreadsheetCell(value: unknown): string {
  const number = typeof value === 'number' && Number.isFinite(value)
  const text = number ? String(value) : cellText(value)
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return `<Cell><Data ss:Type="${number ? 'Number' : 'String'}">${escaped}</Data></Cell>`
}

function worksheet(name: string, rows: unknown[][]): string {
  return `<Worksheet ss:Name="${name}"><Table>${rows.map(row => `<Row>${row.map(spreadsheetCell).join('')}</Row>`).join('')}</Table></Worksheet>`
}

export default function DailyOPDReport() {
  const today = localDateISO(new Date())
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(today)
  const [report, setReport] = useState<DailyReportData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadReport = useCallback(async (from = startDate, to = endDate) => {
    if (!from || !to) {
      setError('Select both a start date and an end date.')
      return
    }
    if (to < from) {
      setError('The end date must be on or after the start date.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/api/reports/opd-daily', { params: { start_date: from, end_date: to } })
      setReport(response.data)
    } catch (e: unknown) {
      setReport(null)
      setError(errMsg(e))
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => { void loadReport(today, today) }, [])

  const exportRows = () => {
    if (!report) return []
    const rows: unknown[][] = [[
      'Patient ID', 'Patient Name', 'Consultation Date', 'Diagnosis', 'Medicine Name',
      'Strength', 'Dosage Form', 'Dosage', 'Duration', 'Total Quantity', 'Quantity Unit',
      'Quantity Verification', 'Investigations',
    ]]
    for (const patient of report.patient_report) {
      const medicines = patient.medications.length ? patient.medications : [null]
      for (const medicine of medicines) {
        rows.push([
          patient.patient_code, patient.patient_name, patient.consultation_date, patient.diagnosis,
          medicine?.medicine_name, medicine?.strength, medicine?.dosage_form, medicine?.dosage,
          medicine?.duration, medicine?.quantity, medicine?.quantity_unit,
          medicine?.quantity_needs_verification ? 'Needs doctor verification' : 'Verified',
          patient.investigations.join('; '),
        ])
      }
    }
    return rows
  }

  const downloadCsv = () => {
    if (!report) return
    download(`daily-opd-report-${startDate}-to-${endDate}.csv`,
      exportRows().map(row => row.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
  }

  const downloadExcel = () => {
    if (!report) return
    const patientRows = exportRows()
    const medicineRows: unknown[][] = [[
      'Medicine Name', 'Strength', 'Dosage Form', 'Quantity Unit', 'Total Quantity',
      'Known Subtotal', 'Missing Quantities to Verify',
    ], ...report.medicine_totals.map(medicine => [
      medicine.medicine_name, medicine.strength, medicine.dosage_form, medicine.quantity_unit,
      medicine.total_quantity, medicine.known_subtotal, medicine.missing_quantity_records,
    ])]
    const diseaseRows: unknown[][] = [['Disease', 'Unique Patients'],
      ...report.disease_counts.map(disease => [disease.diagnosis, disease.count])]
    const statsRows: unknown[][] = [
      ['Statistic', 'Count'],
      ['Patients', report.statistics.total_patients],
      ['Consultations', report.statistics.total_consultations],
      ['Medicines prescribed', report.statistics.total_medicines],
      ['Investigations advised', report.statistics.investigations_advised],
    ]
    const workbook = `<?xml version="1.0"?>
      <?mso-application progid="Excel.Sheet"?>
      <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
        xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
        ${worksheet('Patient Report', patientRows)}
        ${worksheet('Medicine Totals', medicineRows)}
        ${worksheet('Disease Report', diseaseRows)}
        ${worksheet('Statistics', statsRows)}
      </Workbook>`
    download(`daily-opd-report-${startDate}-to-${endDate}.xls`, workbook, 'application/vnd.ms-excel;charset=utf-8')
  }

  const stats = report?.statistics
  const statCards = stats ? [
    ['Total patients', stats.total_patients],
    ['Total consultations', stats.total_consultations],
    ['Medicines prescribed', stats.total_medicines],
    ['Investigations advised', stats.investigations_advised],
  ] : []

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Daily OPD Report</h1>
        <p className="text-sm text-slate-500">Verified prescription records for the selected dates. Unclear quantities are not estimated.</p>
      </header>

      {error && <div className="no-print rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{error}</div>}

      <section className="no-print card grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <div>
          <label className="label" htmlFor="report-start-date">From</label>
          <input id="report-start-date" type="date" className="input" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="report-end-date">To</label>
          <input id="report-end-date" type="date" className="input" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
        <button type="button" className="btn-primary" disabled={loading} onClick={() => void loadReport()}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Update report
        </button>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" disabled={loading || !report} onClick={downloadCsv}><Download size={16} /> CSV</button>
          <button type="button" className="btn-secondary" disabled={loading || !report} onClick={downloadExcel}><FileSpreadsheet size={16} /> Excel</button>
          <button type="button" className="btn-secondary" disabled={loading || !report} onClick={() => window.print()}><Printer size={16} /> PDF</button>
        </div>
      </section>

      {loading && <p className="py-8 text-center text-sm text-slate-500">Loading verified report records…</p>}
      {!loading && report && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map(([label, value]) => <div className="card" key={label}>
            <div className="text-2xl font-bold text-slate-900">{value}</div>
            <div className="text-sm text-slate-500">{label}</div>
          </div>)}
        </div>

        <section className="card">
          <h2 className="mb-2 font-semibold">Disease-wise patients</h2>
          {report.disease_counts.length
            ? <DiseaseBar data={report.disease_counts} />
            : <p className="py-6 text-sm text-slate-500">No verified diagnoses for this date range.</p>}
        </section>

        <section className="card report-card">
          <h2 className="font-semibold">Medicine-wise cumulative quantities</h2>
          <p className="mb-3 text-xs text-slate-500">Grouped by medicine, strength, dosage form and quantity unit.</p>
          <div className="report-table-wrap overflow-x-auto">
            <table className="report-table w-full border-collapse text-left text-sm">
              <thead><tr className="bg-clinical-900 text-white">
                {['Medicine', 'Strength', 'Dosage form', 'Unit', 'Total prescribed', 'Status'].map(item => <th key={item} className="whitespace-nowrap border px-3 py-2">{item}</th>)}
              </tr></thead>
              <tbody>{report.medicine_totals.map((medicine, index) => <tr key={`${medicine.medicine_name}-${medicine.strength}-${medicine.dosage_form}-${index}`} className="odd:bg-white even:bg-slate-50">
                <td className="border px-3 py-2">{medicine.medicine_name}</td>
                <td className="border px-3 py-2">{cellText(medicine.strength)}</td>
                <td className="border px-3 py-2">{cellText(medicine.dosage_form)}</td>
                <td className="border px-3 py-2">{cellText(medicine.quantity_unit)}</td>
                <td className="border px-3 py-2">{medicine.total_quantity === null ? `Incomplete (known subtotal: ${medicine.known_subtotal})` : medicine.total_quantity}</td>
                <td className={`border px-3 py-2 ${medicine.missing_quantity_records ? 'font-medium text-amber-700' : 'text-green-700'}`}>
                  {medicine.missing_quantity_records ? `Verify ${medicine.missing_quantity_records} missing ${medicine.missing_quantity_records === 1 ? 'quantity' : 'quantities'}` : 'Complete'}
                </td>
              </tr>)}
              {report.medicine_totals.length === 0 && <tr><td colSpan={6} className="border px-3 py-5 text-center text-slate-500">No verified medicines in this date range.</td></tr>}</tbody>
            </table>
          </div>
        </section>

        <section className="card report-card">
          <h2 className="mb-3 font-semibold">Patient-wise verified prescriptions</h2>
          <div className="report-table-wrap overflow-x-auto">
            <table className="report-table w-full border-collapse text-left text-sm">
              <thead><tr className="bg-clinical-900 text-white">
                {['Patient ID', 'Patient name', 'Consultation date', 'Diagnosis', 'Medicine', 'Strength', 'Dosage form', 'Dosage', 'Duration', 'Total quantity', 'Investigations'].map(item => <th key={item} className="whitespace-nowrap border px-3 py-2">{item}</th>)}
              </tr></thead>
              <tbody>{report.patient_report.flatMap(patient => {
                const medicines = patient.medications.length ? patient.medications : [null]
                return medicines.map((medicine, index) => <tr key={`${patient.visit_id}-${index}`} className="odd:bg-white even:bg-slate-50">
                  <td className="whitespace-nowrap border px-3 py-2">{patient.patient_code}</td>
                  <td className="whitespace-nowrap border px-3 py-2">{patient.patient_name}</td>
                  <td className="whitespace-nowrap border px-3 py-2">{new Date(patient.consultation_date).toLocaleString()}</td>
                  <td className="border px-3 py-2">{patient.diagnosis}</td>
                  <td className="border px-3 py-2">{medicine?.medicine_name || '—'}</td>
                  <td className="border px-3 py-2">{cellText(medicine?.strength)}</td>
                  <td className="border px-3 py-2">{cellText(medicine?.dosage_form)}</td>
                  <td className="border px-3 py-2">{cellText(medicine?.dosage)}</td>
                  <td className="border px-3 py-2">{cellText(medicine?.duration)}</td>
                  <td className={`border px-3 py-2 ${medicine?.quantity_needs_verification ? 'font-medium text-amber-700' : ''}`}>
                    {medicine?.quantity_needs_verification ? 'Needs doctor verification' : medicine ? `${medicine.quantity} ${medicine.quantity_unit || ''}`.trim() : '—'}
                  </td>
                  <td className="border px-3 py-2">{patient.investigations.join(', ') || '—'}</td>
                </tr>)
              })}
              {report.patient_report.length === 0 && <tr><td colSpan={11} className="border px-3 py-8 text-center text-slate-500">No verified consultations for this date range.</td></tr>}</tbody>
            </table>
          </div>
        </section>
      </>}
    </div>
  )
}
