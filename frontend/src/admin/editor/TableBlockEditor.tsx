import React from 'react'
import { Plus, Trash2 } from 'lucide-react'

interface TableBlockEditorProps {
  headers: string[]
  rows: string[][]
  onChange: (headers: string[], rows: string[][]) => void
}

export const TableBlockEditor: React.FC<TableBlockEditorProps> = ({
  headers = ['Column 1', 'Column 2'],
  rows = [['Value 1', 'Value 2']],
  onChange,
}) => {
  const addColumn = () => {
    const newHeaders = [...headers, `Column ${headers.length + 1}`]
    const newRows = rows.map((r) => [...r, ''])
    onChange(newHeaders, newRows)
  }

  const removeColumn = (colIdx: number) => {
    if (headers.length <= 1) return
    const newHeaders = headers.filter((_, i) => i !== colIdx)
    const newRows = rows.map((r) => r.filter((_, i) => i !== colIdx))
    onChange(newHeaders, newRows)
  }

  const addRow = () => {
    const newRow = new Array(headers.length).fill('')
    onChange(headers, [...rows, newRow])
  }

  const removeRow = (rowIdx: number) => {
    if (rows.length <= 1) return
    onChange(headers, rows.filter((_, i) => i !== rowIdx))
  }

  const updateHeader = (colIdx: number, val: string) => {
    const newHeaders = [...headers]
    newHeaders[colIdx] = val
    onChange(newHeaders, rows)
  }

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    const newRows = rows.map((row, rI) =>
      rI === rowIdx ? row.map((cell, cI) => (cI === colIdx ? val : cell)) : row
    )
    onChange(headers, newRows)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between pb-1">
        <span className="text-xs font-semibold text-slate-500">
          Table Matrix: {rows.length} rows × {headers.length} columns
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addColumn}
            className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Plus className="h-3 w-3" /> Add Column
          </button>
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Plus className="h-3 w-3" /> Add Row
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60">
            <tr>
              {headers.map((h, colIdx) => (
                <th key={colIdx} className="p-2 border-b border-slate-200 dark:border-slate-800 min-w-[120px]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={h}
                      onChange={(e) => updateHeader(colIdx, e.target.value)}
                      className="w-full font-bold bg-transparent border-b border-dashed border-slate-300 pb-0.5 focus:border-indigo-500 focus:outline-hidden dark:border-slate-700"
                    />
                    {headers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColumn(colIdx)}
                        className="text-slate-400 hover:text-rose-500"
                        title="Delete Column"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-8 p-2 border-b border-slate-200 dark:border-slate-800"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {row.map((cell, colIdx) => (
                  <td key={colIdx} className="p-2">
                    <input
                      type="text"
                      value={cell}
                      onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                      placeholder="Cell value"
                      className="w-full rounded border border-transparent px-1.5 py-1 text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:text-white dark:hover:border-slate-700 dark:focus:bg-slate-900"
                    />
                  </td>
                ))}
                <td className="p-2 text-right">
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(rowIdx)}
                      className="text-slate-400 hover:text-rose-500"
                      title="Delete Row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
