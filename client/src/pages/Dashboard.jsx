import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { getSummary, getTransactions } from '../api/transactions'
import { getPredictions, getAnomalies } from '../api/insights'
import { Download } from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import {
  TrendingUp, TrendingDown, Wallet,
  Brain, AlertTriangle, ArrowUpRight, ArrowDownRight
} from 'lucide-react'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function Dashboard() {
  const { user } = useAuth()
  const now      = new Date()

  const [summary,      setSummary]      = useState(null)
  const [transactions, setTransactions] = useState([])
  const [predictions,  setPredictions]  = useState([])
  const [anomalies,    setAnomalies]    = useState([])
  const [loading,      setLoading]      = useState(true)
  const [month,        setMonth]        = useState(now.getMonth() + 1)
  const [year,         setYear]         = useState(now.getFullYear())

  useEffect(() => { fetchAll() }, [month, year])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [sumRes, txnRes, predRes, anomRes] = await Promise.all([
        getSummary(month, year),
        getTransactions({ month, year }),
        getPredictions(),
        getAnomalies()
      ])
      setSummary(sumRes.data)
      setTransactions(txnRes.data)
      setPredictions(predRes.data)
      setAnomalies(anomRes.data.filter(a => !a.is_read))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Build chart data from transactions
  const chartData = (() => {
    const monthMap = {}
    transactions.forEach(t => {
      const d = new Date(t.date)
      const key = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
      if (!monthMap[key]) monthMap[key] = { month: key, income: 0, expense: 0 }
      if (t.type === 'income')  monthMap[key].income  += parseFloat(t.amount_in_npr)
      if (t.type === 'expense') monthMap[key].expense += parseFloat(t.amount_in_npr)
    })
    return Object.values(monthMap).slice(-6)
  })()

  // Get next month prediction (first category with prediction)
  const topPrediction = predictions[0]
  const nextMonthPred = topPrediction?.predictions?.[0]?.predicted || null

  const downloadPDF = () => {
  const token = localStorage.getItem('token')
  window.open(
    `http://localhost:5001/api/pdf/report?month=${month}&year=${year}&token=${token}`,
    '_blank'
  )
}

  if (loading) return (
    <Layout>
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading dashboard...</div>
      </div>
    </Layout>
  )

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Good {now.getHours() < 12 ? 'morning' : now.getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">Here's your financial overview</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={e => setMonth(parseInt(e.target.value))}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none"
          >
            {MONTHS.map((m, i) => (
              <option key={i} value={i + 1}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={e => setYear(parseInt(e.target.value))}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none"
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
  onClick={downloadPDF}
  className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm transition-colors"
>
  <Download className="w-4 h-4" />
  Download PDF
</button>
        </div>
      </div>

      {/* Anomaly alerts */}
      {anomalies.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-800 font-medium text-sm">
              {anomalies.length} unusual spending {anomalies.length === 1 ? 'pattern' : 'patterns'} detected
            </p>
            <p className="text-amber-600 text-xs mt-0.5">
              {anomalies[0]?.message} — check Insights for details.
            </p>
          </div>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Income */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-slate-500">Total Income</p>
            <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4 text-green-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800">
            NPR {summary?.total_income?.toLocaleString() || 0}
          </p>
          <div className="flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3 text-green-500" />
            <span className="text-xs text-green-600">This month</span>
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-slate-500">Total Expenses</p>
            <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
              <ArrowDownRight className="w-4 h-4 text-red-500" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800">
            NPR {summary?.total_expense?.toLocaleString() || 0}
          </p>
          <div className="flex items-center gap-1 mt-1">
            <TrendingDown className="w-3 h-3 text-red-500" />
            <span className="text-xs text-red-500">This month</span>
          </div>
        </div>

        {/* Balance */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-slate-500">Balance</p>
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
              <Wallet className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <p className={`text-2xl font-bold ${
            (summary?.balance || 0) >= 0 ? 'text-slate-800' : 'text-red-500'
          }`}>
            NPR {summary?.balance?.toLocaleString() || 0}
          </p>
          <p className="text-xs text-slate-400 mt-1">Income − Expenses</p>
        </div>

        {/* ML Prediction */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-slate-500">Predicted Next Month</p>
            <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
              <Brain className="w-4 h-4 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-purple-700">
            {nextMonthPred
              ? `NPR ${nextMonthPred.toLocaleString()}`
              : 'Add more data'
            }
          </p>
          <p className="text-xs text-purple-400 mt-1">
            Linear regression · {topPrediction?.categoryName || '—'}
          </p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">

        {/* Income vs Expense bar chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">
            Income vs Expenses
          </h2>
          {chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300">
              No data for this period
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(v) => [`NPR ${v.toLocaleString()}`, '']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="income"  fill="#22c55e" radius={[4,4,0,0]} name="Income" />
                <Bar dataKey="expense" fill="#ef4444" radius={[4,4,0,0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Prediction chart */}
        <div className="bg-white rounded-xl border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-1">
            ML Predictions
          </h2>
          <p className="text-xs text-slate-400 mb-4">Linear regression forecast</p>
          {predictions.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300 text-sm text-center">
              Add at least 2 months of transactions to see predictions
            </div>
          ) : (
            <div className="space-y-3">
              {predictions.slice(0, 4).map(pred => (
                <div key={pred.categoryId}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-slate-600">{pred.categoryName}</span>
                    <span className="text-xs font-medium text-purple-600">
                      NPR {pred.predictions[0]?.predicted?.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, (pred.predictions[0]?.predicted / 10000) * 100)}%`,
                        background: pred.color || '#8b5cf6'
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    R² = {pred.rSquared} · {pred.trend}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Recent Transactions</h2>
          <a href="/transactions" className="text-xs text-blue-500 hover:underline">
            View all
          </a>
        </div>
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            No transactions this month
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {transactions.slice(0, 8).map(txn => (
              <div key={txn.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: txn.category_color || '#94a3b8' }}
                >
                  {txn.title.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{txn.title}</p>
                  <p className="text-xs text-slate-400">{txn.category_name || 'Uncategorized'}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className={`text-sm font-semibold ${
                    txn.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {txn.type === 'income' ? '+' : '−'}NPR {parseFloat(txn.amount).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-400">
                    {new Date(txn.date).toLocaleDateString('en-NP', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  )
}