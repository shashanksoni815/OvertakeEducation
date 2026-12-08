import React, { useState } from 'react'
import { fetchApi } from '@/lib/api'
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
  Info,
} from 'lucide-react'

interface DryRunResult {
  totalRows: number
  validRows: number
  invalidRows: number
  preview: Array<{
    row: number
    exerciseId?: string
    questionNumber?: number
    valid: boolean
    errors?: string[]
  }>
}

export const ImportPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isValidating, setIsValidating] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [dryRunResult, setDryRunResult] = useState<DryRunResult | null>(null)
  const [importSuccess, setImportSuccess] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setDryRunResult(null)
      setImportSuccess(null)
    }
  }

  const handleDryRun = async () => {
    if (!selectedFile) return
    try {
      setIsValidating(true)
      const formData = new FormData()
      formData.append('file', selectedFile)

      const res = await fetchApi<{ data: DryRunResult }>('/api/admin/import/dry-run', {
        method: 'POST',
        body: formData,
      })

      setDryRunResult(res.data)
    } catch (err: any) {
      alert(`Dry run failed: ${err.message}`)
    } finally {
      setIsValidating(false)
    }
  }

  const handleConfirmImport = async () => {
    if (!selectedFile) return
    if (!window.confirm('Import validated items as draft solutions?')) return

    try {
      setIsImporting(true)
      const res = await fetchApi<{ message: string; count: number }>(
        '/api/admin/import/confirm',
        {
          method: 'POST',
          body: JSON.stringify({ fileName: selectedFile.name }),
        }
      )
      setImportSuccess(`Import completed! Created ${res.count || 0} solution(s) in draft status.`)
      setSelectedFile(null)
      setDryRunResult(null)
    } catch (err: any) {
      alert(`Import failed: ${err.message}`)
    } finally {
      setIsImporting(false)
    }
  }

  const handleDownloadTemplate = async (format: 'csv' | 'json') => {
    try {
      const res = await fetchApi<{ data: { csv: string; json: string } }>(
        '/api/admin/import/templates'
      )
      const content = format === 'csv' ? res.data.csv : res.data.json
      const blob = new Blob([content], {
        type: format === 'csv' ? 'text/csv' : 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `solution_import_template.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      alert(`Failed to download template: ${err.message}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Bulk Content Import
          </h1>
          <p className="text-xs text-slate-500">
            Import multiple question solutions simultaneously via CSV or JSON spreadsheets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDownloadTemplate('csv')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Download className="h-4 w-4" />
            <span>CSV Template</span>
          </button>
          <button
            onClick={() => handleDownloadTemplate('json')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <Download className="h-4 w-4" />
            <span>JSON Template</span>
          </button>
        </div>
      </div>

      {/* Safety Notice */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="text-xs text-indigo-900 dark:text-indigo-200">
            <h3 className="font-bold">Guaranteed Editorial Safety Guard</h3>
            <p className="mt-1">
              All bulk imports are strictly staged as <strong>draft</strong> solutions. No item is published directly
              to students without editorial review and verification. You can review dry-run validation errors below
              before committing.
            </p>
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <UploadCloud className="mx-auto h-12 w-12 text-slate-400" />
        <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
          {selectedFile ? selectedFile.name : 'Select import file (CSV or JSON)'}
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Upload file structured with questionNumber, questionText, and JSON content blocks.
        </p>

        <div className="mt-5 flex justify-center gap-3">
          <label className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700">
            <span>Browse Files</span>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {selectedFile && (
            <button
              onClick={handleDryRun}
              disabled={isValidating}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {isValidating ? 'Validating Schema...' : 'Run Dry-Run Validation'}
            </button>
          )}
        </div>
      </div>

      {/* Success Banner */}
      {importSuccess && (
        <div className="rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5" />
          <span>{importSuccess}</span>
        </div>
      )}

      {/* Dry Run Results Table */}
      {dryRunResult && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Dry-Run Validation Report
              </h2>
              <p className="text-xs text-slate-500">
                Total Rows Parsed: {dryRunResult.totalRows} | Valid: {dryRunResult.validRows} | Invalid:{' '}
                {dryRunResult.invalidRows}
              </p>
            </div>

            {dryRunResult.validRows > 0 && (
              <button
                onClick={handleConfirmImport}
                disabled={isImporting}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
              >
                <span>Commit & Import ({dryRunResult.validRows} items)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Row #</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Question #</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Status</th>
                  <th className="p-3 font-semibold text-slate-600 dark:text-slate-300">Validation Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dryRunResult.preview.map((row) => (
                  <tr key={row.row}>
                    <td className="p-3 font-mono text-slate-500">{row.row}</td>
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      Q{row.questionNumber || '-'}
                    </td>
                    <td className="p-3">
                      {row.valid ? (
                        <span className="flex items-center gap-1 font-bold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 font-bold text-rose-600">
                          <AlertTriangle className="h-3.5 w-3.5" /> Invalid
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">
                      {row.errors && row.errors.length > 0 ? (
                        <ul className="list-inside list-disc text-rose-600 dark:text-rose-400">
                          {row.errors.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-slate-400">Ready for draft creation</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
