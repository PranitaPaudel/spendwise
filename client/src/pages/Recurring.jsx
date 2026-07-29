import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { getRecurring, createRecurring, deleteRecurring } from '../api/transactions'
import { getCategories } from '../api/categories'
import { Plus, Trash2, RefreshCw, CheckCircle, XCircle } from 'lucide-react'

const FREQUENCIES = [
  { value: 'daily',   label: 'Daily'   },
  { value: 'weekly',  label: 'Weekly'  },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly',  label: 'Yearly'  },
]

export default function Recurring() {
  const [items,      setItems]      = useState([])
  const [categories, setCategories] = useState([])
  const [loading,    setLoading]    = useState(true)
  const [showForm,   setShowForm]   = useState(false)
  const [form, setForm] = useState({
    title: '', amount: '', type: 'expense',
    category_id: '', frequency: 'monthly',
    next_date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    try {
      const [recRes, catRes] = await Promise.all([
        getRecurring(), getCategories()
      ])
      setItems(recRes.data)
      setCategories(catRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await createRecurring(form)
      setShowForm(false)
      setForm({
        title: '', amount: '', type: 'expense',
        category_id: '', frequency: 'monthly',
        next_date: new Date().toISOString().split('T')[0]
      })
      fetchAll()
    } catch (err) {
      console.error(err)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this recurring transaction?')) return
    try {
      await deleteRecurring(id)
      fetchAll()
    } catch (err) {
      console.error(err)
    }
  }

  const filteredCategories = categories.filter(c => c.type === form.type)

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Recurring Transactions</h1>
          <p className="text-slate-500 text-sm mt-1">
            Auto-generated transactions on a schedule
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Recurring
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            New Recurring Transaction
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                placeholder="e.g. Monthly rent"
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <div className="flex gap-2">
                {['expense', 'income'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({...form, type: t, category_id: ''})}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border capitalize transition-colors ${
                      form.type === t
                        ? t === 'expense'
                          ? 'bg-red-50 border-red-300 text-red-700'
                          : 'bg-green-50 border-green-300 text-green-700'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category_id}
                onChange={e => setForm({...form, category_id: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              >
                <option value="">Select category</option>
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (NPR)</label>
              <input
                type="number"
                placeholder="0.00"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={e => setForm({...form, amount: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
              <select
                value={form.frequency}
                onChange={e => setForm({...form, frequency: e.target.value})}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              >
                {FREQUENCIES.map(f => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Next date</label>
              <input
                type="date"
                value={form.next_date}
                onChange={e => setForm({...form, next_date: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div className="md:col-span-2 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700 transition-colors"
              >
                Create Recurring
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading...</div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <RefreshCw className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No recurring transactions yet</p>
          <p className="text-slate-400 text-sm mt-1">
            Add rent, subscriptions, or salary to automate them
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map(item => (
            <div
              key={item.id}
              className="bg-white border border-slate-100 rounded-xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                  style={{ background: item.category_color || '#94a3b8' }}
                >
                  {item.title.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {item.category_name} · {item.frequency} ·
                    Next: {new Date(item.next_date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className={`text-sm font-semibold ${
                    item.type === 'income' ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {item.type === 'income' ? '+' : '-'}NPR {parseFloat(item.amount).toLocaleString()}
                  </p>
                  <div className="flex items-center justify-end gap-1 mt-0.5">
                    {item.is_active
                      ? <CheckCircle className="w-3 h-3 text-green-500" />
                      : <XCircle className="w-3 h-3 text-slate-300" />
                    }
                    <span className="text-xs text-slate-400">
                      {item.is_active ? 'Active' : 'Paused'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  )
}