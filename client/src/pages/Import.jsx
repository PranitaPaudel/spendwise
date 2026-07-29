import { useState } from 'react'
import Layout from '../components/Layout'
import { importCSV } from '../api/transactions'
import { Upload, FileText, CheckCircle, AlertCircle, AlertTriangle, X } from 'lucide-react'
import { useToast } from '../context/ToastContext'

export default function Import() {
  const [file,     setFile]     = useState(null)
  const [dragging, setDragging] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [error,    setError]    = useState('')
  const toast = useToast()

  const handleFile = (f) => {
    if (!f) return
    if (!f.name.endsWith('.csv')) {
      setError('Only CSV files are allowed')
      return
    }
    setFile(f)
    setError('')
    setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleImport = async () => {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const res = await importCSV(file)
      setResult(res.data)
      if (res.data.anomalies > 0) {
        toast.warning(`${res.data.anomalies} unusual transaction(s) detected! Check Insights.`)
      } else {
        toast.success(`${res.data.inserted} transactions imported successfully!`)
      }
      setFile(null)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Import CSV</h1>
          <p className="text-slate-500 text-sm mt-1">
            Import transactions from your bank statement CSV export
          </p>
        </div>

        {/* Success result */}
        {result && (
          <div className="space-y-3 mb-6">
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-green-800 font-medium">{result.message}</p>
                <p className="text-green-600 text-sm mt-1">
                  {result.inserted} of {result.total} rows imported successfully
                </p>
              </div>
            </div>

            {/* Anomaly warning */}
            {result.anomalies > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-amber-800 font-medium">Unusual spending detected!</p>
                  <p className="text-amber-600 text-sm mt-0.5">{result.anomalyMessage}</p>
                  <a href="/insights" className="text-amber-700 text-sm font-medium underline mt-1 inline-block">
                    View Anomalies →
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
            dragging
              ? 'border-slate-400 bg-slate-50'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <Upload className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-medium mb-1">
            Drag and drop your CSV file here
          </p>
          <p className="text-slate-400 text-sm mb-4">or</p>
          <label className="cursor-pointer bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm hover:bg-slate-700 transition-colors">
            Browse file
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={e => handleFile(e.target.files[0])}
            />
          </label>
        </div>

        {/* Selected file */}
        {file && (
          <div className="mt-4 bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-slate-400" />
              <div>
                <p className="text-sm font-medium text-slate-800">{file.name}</p>
                <p className="text-xs text-slate-400">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFile(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={handleImport}
                disabled={loading}
                className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm hover:bg-slate-700 disabled:bg-slate-400 transition-colors"
              >
                {loading ? 'Importing...' : 'Import'}
              </button>
            </div>
          </div>
        )}

        {/* CSV format guide */}
        <div className="mt-8 bg-white border border-slate-100 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">
            Supported CSV format
          </h2>
          <p className="text-sm text-slate-500 mb-3">
            Your CSV should have these columns (exact names may vary — the system auto-detects them):
          </p>
          <div className="bg-slate-50 rounded-lg p-3 font-mono text-xs text-slate-600 overflow-x-auto">
            Date, Description, Amount, Type<br/>
            2026-07-01, Salary deposit, 45000, Credit<br/>
            2026-07-02, Lunch at restaurant, 450, Debit<br/>
            2026-07-03, Bus fare, 120, Debit
          </div>
          <ul className="mt-3 space-y-1 text-xs text-slate-500">
            <li>• Date format: YYYY-MM-DD or DD/MM/YYYY</li>
            <li>• Type: Credit/Debit or Income/Expense</li>
            <li>• Categories are auto-detected from description keywords</li>
            <li>• Maximum file size: 5MB</li>
          </ul>
        </div>
      </div>
    </Layout>
  )
}