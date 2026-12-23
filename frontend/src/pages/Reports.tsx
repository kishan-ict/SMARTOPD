import { Fragment, useCallback, useEffect, useState } from 'react'
import { Download, Printer, RefreshCw } from 'lucide-react'
import { errMsg } from '../services/api'
import { listPatients } from '../services/patientService'
import { listExtractions, listVisits } from '../services/visitService'

type ReportMode = 'daily' | 'monthly' | 'all'

interface MedicationRow {
  medicine: string
  quantity: string
  days: string
}

interface ReportRecord {
  id: string
  visitDate: string
  patientNo: string
  patientName: string
  ageSex: string
  diagnosis: string
  status: string
  medications: MedicationRow[]
}

function getAge(dob?: string | null, refDate?: string | null): string {
  if (!dob) return '—'
  const birth = new Date(dob)
  const ref = refDate ? new Date(refDate) : new Date()
  if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) return '—'
  let age = ref.getFullYear() - birth.getFullYear()
  const monthDiff = ref.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < birth.getDate())) age--
  return age >= 0 ? String(age) : '—'
}

function formatSex(sex?: string | null): string {
  if (!sex) return '—'
  const s = sex.trim().toLowerCase()
  if (s === 'male' || s === 'm') return 'M'
  if (s === 'female' || s === 'f') return 'F'
  if (s === 'other' || s === 'o') return 'O'
  return sex.trim()
}

function extractDiagnosis(extraction: any): string {
  if (!extraction) return '—'
  const source = extraction.verified_data || extraction.extracted_data || {}
  if (Array.isArray(source.diagnoses) && source.diagnoses.length > 0) {
    const names = source.diagnoses
      .map((d: any) => (typeof d === 'string' ? d : d?.name || '').trim())
      .filter(Boolean)
    if (names.length > 0) return names.join(', ')
  }
  if (typeof source.diagnosis === 'string' && source.diagnosis.trim()) {
    return source.diagnosis.trim()
  }
  return '—'
}

function extractMedications(extraction: any): MedicationRow[] {
  if (!extraction) return [{ medicine: '—', quantity: '—', days: '—' }]
  const source = extraction.verified_data || extraction.extracted_data || {}
  const meds = Array.isArray(source.medications) ? source.medications : []
  if (meds.length === 0) return [{ medicine: '—', quantity: '—', days: '—' }]

  return meds.map((m: any) => {
    const name = (m?.medicine_name || '').trim()
    const strength = (m?.strength || '').trim()
    const medicine =
      name && strength && !name.toLowerCase().includes(strength.toLowerCase())
        ? `${name} ${strength}`
        : name || strength || '—'
    return {
      medicine,
      quantity: (m?.dosage || '').trim() || '—',
      days: (m?.duration || '').trim() || '—',
    }
  })
}

function escapeCsv(value: string): string {
  const safe = value ?? ''
  return `"${String(safe).replace(/"/g, '""')}"`
}

function localDateISO(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export default function Reports() {
  const now = new Date()
  const [mode, setMode] = useState<ReportMode>('monthly')
  const [selectedDate, setSelectedDate] = useState(localDateISO(now))
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [includeUnverified, setIncludeUnverified] = useState(false)

  const [rows, setRows] = useState<ReportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [reportLabel, setReportLabel] = useState('')

  const generateReport = useCallback(
    async (
      targetMode: ReportMode,
      opts?: { date?: string; year?: number; month?: number; includePending?: boolean }
    ) => {
      const targetDate = opts?.date ?? selectedDate
      const targetYear = opts?.year ?? year
      const targetMonth = opts?.month ?? month
      const withUnverified = opts?.includePending ?? includeUnverified

      setLoading(true)
      setError('')
      setMsg('')

      try {
        const extractionRequests = withUnverified
          ? [listExtractions('VERIFIED'), listExtractions('NEEDS_REVIEW'), listExtractions('PENDING')]
          : [listExtractions('VERIFIED')]

        const [patients, visits] = await Promise.all([
          listPatients(),
          listVisits(),
        ])
        const extractionLists: any[][] = await Promise.all(extractionRequests)

        const patientMap = new Map<string, any>()
        for (const p of patients || []) patientMap.set(p.id, p)

        // Pick latest extraction per visit (prefer VERIFIED if present)
        const extractionMap = new Map<string, any>()
        const allExtractions = extractionLists.flat().filter(Boolean)
        for (const ex of allExtractions) {
          const existing = extractionMap.get(ex.visit_id)
          if (!existing) {
            extractionMap.set(ex.visit_id, ex)
          } else if (existing.status !== 'VERIFIED' && ex.status === 'VERIFIED') {
            extractionMap.set(ex.visit_id, ex)
          }
        }

        const filteredVisits = (visits || []).filter((v: any) => {
          const d = new Date(v.visit_date)
          if (Number.isNaN(d.getTime())) return false
          if (targetMode === 'daily') {
            return localDateISO(d) === targetDate
          }
          if (targetMode === 'monthly') {
            return d.getFullYear() === targetYear && d.getMonth() + 1 === targetMonth
          }
          return true
        })

        const built: ReportRecord[] = []
        for (const v of filteredVisits) {
          const ex = extractionMap.get(v.id)
          if (!withUnverified && (!ex || ex.status !== 'VERIFIED')) continue
          const p = patientMap.get(v.patient_id)
          const age = getAge(p?.date_of_birth, v.visit_date)
          const sex = formatSex(p?.sex)
          built.push({
            id: v.id,
            visitDate: v.visit_date,
            patientNo: p?.patient_code || v.visit_code || '—',
            patientName: p?.full_name || 'Unknown Patient',
            ageSex: `${age} / ${sex}`,
            diagnosis: extractDiagnosis(ex),
            status: ex?.status || v.status || 'OPEN',
            medications: extractMedications(ex),
          })
        }

        built.sort((a, b) => a.patientNo.localeCompare(b.patientNo, undefined, { numeric: true }))

        setMode(targetMode)
        setRows(built)

        if (targetMode === 'daily') {
          setReportLabel(`Daily OPD Report — ${targetDate}`)
        } else if (targetMode === 'monthly') {
          setReportLabel(`Monthly OPD Report — ${MONTH_NAMES[targetMonth - 1] || targetMonth} ${targetYear}`)
        } else {
          setReportLabel('All OPD Visits Report')
        }
      } catch (e: any) {
        setError(errMsg(e) || 'Failed to generate report.')
        setRows([])
      } finally {
        setLoading(false)
      }
    },
    [selectedDate, year, month, includeUnverified]
  )

  useEffect(() => {
    generateReport('monthly')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const downloadCsv = () => {
    if (rows.length === 0) {
      setError('No report data to download.')
      return
    }
    setError('')
    const header = [
      'Patient No',
      'Patient Name',
      'Age / Sex',
      'Diagnosis',
      'Prescription (Medicine)',
      'Quantity',
      'Days',
    ]
    const lines = [header.map(escapeCsv).join(',')]
    for (const r of rows) {
      for (const m of r.medications) {
        lines.push(
          [
            r.patientNo,
            r.patientName,
            r.ageSex,
            r.diagnosis,
            m.medicine,
            m.quantity,
            m.days,
          ]
            .map(escapeCsv)
            .join(',')
        )
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const fileSlug =
      mode === 'daily'
        ? `opd-report-daily-${selectedDate}`
        : mode === 'monthly'
        ? `opd-report-monthly-${year}-${String(month).padStart(2, '0')}`
        : 'opd-report-all'
    a.href = url
    a.download = `${fileSlug}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setMsg(`Downloaded ${fileSlug}.csv`)
  }

  const totalMedicines = rows.reduce((sum, r) => sum + r.medications.length, 0)

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500">
            Generate, download, or print patient-wise OPD prescription reports.
          </p>
        </div>
      </div>

      {error && (
        <div className="no-print bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl text-sm" role="alert">
          {error}
        </div>
      )}
      {msg && (
        <div className="no-print bg-green-50 border border-green-200 text-green-800 px-3.5 py-2.5 rounded-xl text-sm">
          {msg}
        </div>
      )}

      <div className="no-print card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="label">Date (Daily)</label>
            <input
              type="date"
              className="input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">Year</label>
            <input
              type="number"
              min={2020}
              max={2100}
              className="input"
              value={year}
              onChange={(e) => setYear(Number(e.target.value) || now.getFullYear())}
            />
          </div>
          <div className="md:col-span-2">
            <label className="label">Month</label>
            <select
              className="input"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'daily' ? 'btn-primary' : 'btn-secondary'}
              disabled={loading}
              onClick={() => generateReport('daily')}
            >
              Daily Report
            </button>
            <button
              type="button"
              className={mode === 'monthly' ? 'btn-primary' : 'btn-secondary'}
              disabled={loading}
              onClick={() => generateReport('monthly')}
            >
              Monthly Report
            </button>
            <button
              type="button"
              className={mode === 'all' ? 'btn-primary' : 'btn-secondary'}
              disabled={loading}
              onClick={() => generateReport('all')}
            >
              All Visits
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-slate-300 text-clinical-600 focus:ring-clinical-600"
              checked={includeUnverified}
              onChange={(e) => {
                const next = e.target.checked
                setIncludeUnverified(next)
                generateReport(mode, { includePending: next })
              }}
            />
            Include pending / unverified records
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary text-sm"
              disabled={loading}
              onClick={() => generateReport(mode)}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              className="btn-secondary text-sm"
              disabled={loading || rows.length === 0}
              onClick={downloadCsv}
            >
              <Download size={16} />
              Download CSV
            </button>
            <button
              type="button"
              className="btn-primary text-sm"
              disabled={loading || rows.length === 0}
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>

      <div className="card report-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {reportLabel || 'OPD Prescription Report'}
            </h2>
            <p className="text-xs text-slate-500">
              {rows.length} patient visit{rows.length === 1 ? '' : 's'} · {totalMedicines} prescription item
              {totalMedicines === 1 ? '' : 's'} ·{' '}
              {includeUnverified ? 'Verified + pending records' : 'Verified records only'}
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Generated: {new Date().toLocaleDateString()}
          </span>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">Generating report…</div>
        ) : rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
            No records found for this selection.
            {!includeUnverified && (
              <>
                {' '}
                Try checking <b>Include pending / unverified records</b> or click <b>All Visits</b>.
              </>
            )}
          </div>
        ) : (
          <div className="report-table-wrap overflow-x-auto">
            <table className="report-table w-full border-collapse text-sm text-slate-900">
              <thead>
                <tr className="bg-[#0b3563] text-white">
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Patient No
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Patient Name
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Age / Sex
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Diagnosis
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Prescription (Medicine)
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Quantity
                  </th>
                  <th className="border border-slate-400 px-3 py-3 text-center font-bold whitespace-nowrap">
                    Days
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((record) => {
                  const span = record.medications.length
                  return (
                    <Fragment key={record.id}>
                      {record.medications.map((med, idx) => (
                        <tr key={`${record.id}-${idx}`} className="bg-white">
                          {idx === 0 && (
                            <>
                              <td
                                rowSpan={span}
                                className="border border-slate-400 bg-[#e8f1fb] px-3 py-2.5 text-center align-middle font-medium whitespace-nowrap"
                              >
                                {record.patientNo}
                              </td>
                              <td
                                rowSpan={span}
                                className="border border-slate-400 px-3 py-2.5 text-left align-middle whitespace-nowrap"
                              >
                                {record.patientName}
                              </td>
                              <td
                                rowSpan={span}
                                className="border border-slate-400 px-3 py-2.5 text-center align-middle whitespace-nowrap"
                              >
                                {record.ageSex}
                              </td>
                              <td
                                rowSpan={span}
                                className="border border-slate-400 px-3 py-2.5 text-left align-middle"
                              >
                                {record.diagnosis}
                              </td>
                            </>
                          )}
                          <td className="border border-slate-400 px-3 py-2.5 text-left align-middle">
                            {med.medicine}
                          </td>
                          <td className="border border-slate-400 px-3 py-2.5 text-left align-middle whitespace-nowrap">
                            {med.quantity}
                          </td>
                          <td className="border border-slate-400 px-3 py-2.5 text-left align-middle whitespace-nowrap">
                            {med.days}
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
