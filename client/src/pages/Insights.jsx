import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import {
  getPredictions, getRecommendations,
  getAnomalies,   markAnomalyRead,
  getBudgets,     upsertBudget
} from '../api/insights'
import { getCategories } from '../api/categories'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts'
import {
  Brain, AlertTriangle, Lightbulb, CheckCircle,
  TrendingUp, TrendingDown, Minus, Plus, Check
} from 'lucide-react'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

const severityConfig = {
  high:     { bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-700',    icon: '🚨' },
  medium:   { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  icon: '⚠️' },
  low:      { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-700',   icon: '💡' },
  positive: { bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-700',  icon: '✅' },
}

export default function Insights() {
  const now = new Date()
  const [tab,             setTab]             = useState('predictions')
  const [predictions,     setPredictions]     = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [anomalies,       setAnomalies]       = useState([])
  const [budgets,         setBudgets]         = useState([])
  const [categories,      setCategories]      = useState([])
  const [potentialSaving, setPotentialSaving] = useState(0)
  const [loading,         setLoading]         = useState(true)
  const [month,           setMonth]           = useState(now.getMonth() + 1)
  const [year,            setYear]            = useState(now.getFullYear())
  const [budgetForm,      setBudgetForm]      = useState({ category_id: '', amount: '' })
  const [showBudgetForm,  setShowBudgetForm]  = useState(false)

  useEffect(() => { fetchAll() }, [month, year])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [predRes, recRes, anomRes, budgRes, catRes] = await Promise.all([
        getPredictions(),
        getRecommendations(month, year),
        getAnomalies(),
        getBudgets(month, year),
        getCategories()
      ])
      setPredictions(predRes.data)
      setRecommendations(recRes.data.recommendations)
      setPotentialSaving(recRes.data.potentialSavings)
      setAnomalies(anomRes.data)
      setBudgets(budgRes.data)
      setCategories(catRes.data.filter(c => c.type === 'expense'))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkRead = async (id) => {
    try {
      await markAnomalyRead(id)
      setAnomalies(prev => prev.filter(a => a.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const handleBudgetSubmit = async (e) => {
    e.preventDefault()
    try {
      await upsertBudget({ ...budgetForm, month, year })
      setShowBudgetForm(false)
      setBudgetForm({ category_id: '', amount: '' })
      fetchAll()
    } catch (err) {
      console.error(err)
    }
  }

  // Build prediction chart data
  const buildChartData = (pred) => {
    const historical = pred.historicalData.map((d, i) => ({
      label:    `Month ${i + 1}`,
      actual:   Math.round(d.y),
      predicted: null
    }))
    const future = pred.predictions.map((p, i) => ({
      label:     `Pred ${i + 1}`,
      actual:    null,
      predicted: p.predicted
    }))
    return [...historical, ...future]
  }

  const tabs = [
    { id: 'predictions',     label: 'Predictions',      icon: Brain         },
    { id: 'recommendations', label: 'Recommendations',  icon: Lightbulb     },
    { id: 'anomalies',       label: `Anomalies ${anomalies.filter(a=>!a.is_read).length > 0 ? `(${anomalies.filter(a=>!a.is_read).length})` : ''}`, icon: AlertTriangle },
    { id: 'budgets',         label: 'Budgets',          icon: CheckCircle   },
  ]

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Insights</h1>
          <p className="text-slate-500 text-sm mt-1">
            AI-powered analysis of your spending
          </p>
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
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 flex-1 justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === id
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:block">{label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading insights...</div>
      ) : (
        <>
          {/* PREDICTIONS TAB */}
          {tab === 'predictions' && (
            <div className="space-y-4">
              {predictions.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
                  <Brain className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">Not enough data for predictions</p>
                  <p className="text-slate-400 text-sm mt-1">
                    Add transactions for at least 2 months to enable linear regression predictions
                  </p>
                </div>
              ) : predictions.map(pred => (
                <div key={pred.categoryId} className="bg-white rounded-xl border border-slate-100 p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ background: pred.color || '#8b5cf6' }}
                      />
                      <h3 className="font-semibold text-slate-800">{pred.categoryName}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        pred.trend === 'increasing'
                          ? 'bg-red-50 text-red-600'
                          : pred.trend === 'decreasing'
                          ? 'bg-green-50 text-green-600'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {pred.trend === 'increasing' ? <TrendingUp className="w-3 h-3" /> :
                         pred.trend === 'decreasing' ? <TrendingDown className="w-3 h-3" /> :
                         <Minus className="w-3 h-3" />}
                        {pred.trend}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">Model accuracy (R²)</p>
                      <p className="text-sm font-semibold text-purple-600">{pred.rSquared}</p>
                    </div>
                  </div>

                  {/* Chart */}
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={buildChartData(pred)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }}
                        tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={v => [`NPR ${v?.toLocaleString()}`, '']}
                        contentStyle={{ borderRadius: 8, fontSize: 11 }}
                      />
                      <ReferenceLine
                        x={`Month ${pred.historicalData.length}`}
                        stroke="#e2e8f0"
                        strokeDasharray="4 4"
                        label={{ value: 'Today', fontSize: 10, fill: '#94a3b8' }}
                      />
                      <Line
                        dataKey="actual"
                        stroke={pred.color || '#8b5cf6'}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        connectNulls={false}
                        name="Actual"
                      />
                      <Line
                        dataKey="predicted"
                        stroke="#a78bfa"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        dot={{ r: 4, fill: '#a78bfa' }}
                        connectNulls={false}
                        name="Predicted"
                      />
                    </LineChart>
                  </ResponsiveContainer>

                  {/* Next 3 months */}
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    {pred.predictions.map((p, i) => (
                      <div key={i} className="bg-purple-50 rounded-lg p-3 text-center">
                        <p className="text-xs text-purple-400 mb-1">
                          {MONTHS[(month - 1 + i) % 12]}
                        </p>
                        <p className="text-sm font-bold text-purple-700">
                          NPR {p.predicted.toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* RECOMMENDATIONS TAB */}
          {tab === 'recommendations' && (
            <div className="space-y-4">
              {potentialSaving > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-blue-800 font-semibold">Potential monthly savings</p>
                    <p className="text-blue-600 text-sm">
                      Based on your current spending patterns
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-blue-700">
                    NPR {potentialSaving.toLocaleString()}
                  </p>
                </div>
              )}

              {recommendations.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
                  <Lightbulb className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">No recommendations yet</p>
                  <p className="text-slate-400 text-sm mt-1">
                    Add transactions and set budgets to get personalized recommendations
                  </p>
                </div>
              ) : recommendations.map((rec, i) => {
                const config = severityConfig[rec.severity]
                return (
                  <div key={i} className={`${config.bg} border ${config.border} rounded-xl p-4`}>
                    <div className="flex items-start gap-3">
                      <span className="text-lg flex-shrink-0">{config.icon}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${config.bg} ${config.text} border ${config.border}`}>
                            {rec.category}
                          </span>
                          <span className={`text-xs ${config.text} capitalize`}>
                            {rec.type.replace('_', ' ')}
                          </span>
                        </div>
                        <p className={`text-sm ${config.text}`}>{rec.message}</p>
                        {rec.saving > 0 && (
                          <p className={`text-xs font-semibold mt-1 ${config.text}`}>
                            Potential saving: NPR {rec.saving.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* ANOMALIES TAB */}
          {tab === 'anomalies' && (
            <div className="space-y-3">
              {anomalies.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-green-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">No anomalies detected</p>
                  <p className="text-slate-400 text-sm mt-1">
                    Your spending patterns look normal
                  </p>
                </div>
              ) : anomalies.map(anomaly => (
                <div
                  key={anomaly.id}
                  className={`bg-white border rounded-xl p-4 flex items-start gap-3 ${
                    anomaly.is_read ? 'border-slate-100 opacity-60' : 'border-amber-200'
                  }`}
                >
                  <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    anomaly.is_read ? 'text-slate-300' : 'text-amber-500'
                  }`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {anomaly.transaction_title}
                      </p>
                      <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                        Z-score: {anomaly.z_score}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{anomaly.message}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-slate-400">
                        {anomaly.category_name} ·
                        NPR {parseFloat(anomaly.transaction_amount || 0).toLocaleString()} ·
                        {new Date(anomaly.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  {!anomaly.is_read && (
                    <button
                      onClick={() => handleMarkRead(anomaly.id)}
                      className="flex items-center gap-1 text-xs text-slate-400 hover:text-green-600 transition-colors flex-shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* BUDGETS TAB */}
          {tab === 'budgets' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-slate-500">
                  Set monthly spending limits per category
                </p>
                <button
                  onClick={() => setShowBudgetForm(!showBudgetForm)}
                  className="flex items-center gap-1.5 bg-slate-800 text-white px-3 py-2 rounded-lg text-sm hover:bg-slate-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Budget
                </button>
              </div>

              {showBudgetForm && (
                <form
                  onSubmit={handleBudgetSubmit}
                  className="bg-white border border-slate-100 rounded-xl p-4 mb-4 flex gap-3 items-end"
                >
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={budgetForm.category_id}
                      onChange={e => setBudgetForm({...budgetForm, category_id: e.target.value})}
                      required
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                    >
                      <option value="">Select category</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Budget (NPR)</label>
                    <input
                      type="number"
                      placeholder="e.g. 5000"
                      value={budgetForm.amount}
                      onChange={e => setBudgetForm({...budgetForm, amount: e.target.value})}
                      required
                      min="1"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700 transition-colors"
                  >
                    Save
                  </button>
                </form>
              )}

              {budgets.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
                  <CheckCircle className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">No budgets set for this month</p>
                  <p className="text-slate-400 text-sm mt-1">
                    Add budgets to track your spending limits
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {budgets.map(b => {
                    const spent   = parseFloat(b.spent || 0)
                    const budget  = parseFloat(b.amount)
                    const pct     = Math.min(100, Math.round((spent / budget) * 100))
                    const over    = spent > budget

                    return (
                      <div key={b.id} className="bg-white border border-slate-100 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ background: b.category_color || '#94a3b8' }}
                            />
                            <span className="text-sm font-medium text-slate-800">
                              {b.category_name}
                            </span>
                            {over && (
                              <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                                Over budget!
                              </span>
                            )}
                          </div>
                          <span className="text-sm text-slate-500">
                            NPR {spent.toLocaleString()} / {budget.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{pct}% used</p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Layout>
  )
}