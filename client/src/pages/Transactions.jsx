import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import {
  getTransactions, createTransaction,
  updateTransaction, deleteTransaction
} from '../api/transactions'
import { getCategories } from '../api/categories'
import { Plus, Pencil, Trash2, Search, Filter } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import ConfirmModal from '../components/ConfirmModal'

const CURRENCIES = ['NPR', 'USD', 'INR']

export default function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [categories,   setCategories]   = useState([])
  const [loading,      setLoading]      = useState(true)
  const [showForm,     setShowForm]     = useState(false)
  const [editItem,     setEditItem]     = useState(null)
  const [search,       setSearch]       = useState('')
  const [filterType,   setFilterType]   = useState('')
  const [filterMonth,  setFilterMonth]  = useState(new Date().getMonth() + 1)
  const [filterYear,   setFilterYear]   = useState(new Date().getFullYear())

  const emptyForm = {
    title: '', amount: '', type: 'expense',
    category_id: '', currency: 'NPR', date: new Date().toISOString().split('T')[0], note: ''
  }
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})

  const toast = useToast()
  const [confirmModal, setConfirmModal] = useState({ open: false, id: null })

  useEffect(() => { fetchAll() }, [filterMonth, filterYear, filterType])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [txRes, catRes] = await Promise.all([
        getTransactions({ month: filterMonth, year: filterYear, type: filterType || undefined }),
        getCategories()
      ])
      setTransactions(txRes.data)
      setCategories(catRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const validate = () => {
    const e = {}
    if (!form.title.trim())  e.title    = 'Title is required'
    if (!form.amount || isNaN(form.amount) || form.amount <= 0)
                             e.amount   = 'Enter a valid amount'
    if (!form.date)          e.date     = 'Date is required'
    if (!form.category_id)   e.category = 'Select a category'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
  e.preventDefault()
  if (!validate()) return
  try {
    if (editItem) {
      await updateTransaction(editItem.id, form)
      toast.success('Transaction updated successfully')
    } else {
      await createTransaction(form)
      toast.success('Transaction added successfully')
    }
    setShowForm(false)
    setEditItem(null)
    setForm(emptyForm)
    setErrors({})
    fetchAll()
  } catch (err) {
    toast.error('Something went wrong. Please try again.')
    console.error(err)
  }
}

  const handleEdit = (txn) => {
    setEditItem(txn)
    setForm({
      title:       txn.title,
      amount:      txn.amount,
      type:        txn.type,
      category_id: txn.category_id,
      currency:    txn.currency,
      date:        txn.date?.split('T')[0],
      note:        txn.note || ''
    })
    setShowForm(true)
  }

  const handleDelete = (id) => {
  setConfirmModal({ open: true, id })
}

const confirmDelete = async () => {
  try {
    await deleteTransaction(confirmModal.id)
    toast.success('Transaction deleted')
    setConfirmModal({ open: false, id: null })
    fetchAll()
  } catch (err) {
    toast.error('Failed to delete transaction')
  }
}

  const filtered = transactions.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.category_name?.toLowerCase().includes(search.toLowerCase())
  )

  const expenseCategories = categories.filter(c => c.type === 'expense')
  const incomeCategories  = categories.filter(c => c.type === 'income')
  const filteredCategories = form.type === 'expense' ? expenseCategories : incomeCategories

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Transactions</h1>
          <p className="text-slate-500 text-sm mt-1">
            {filtered.length} transaction{filtered.length !== 1 ? 's' : ''} found
          </p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditItem(null); setForm(emptyForm) }}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m,i) => (
            <option key={i} value={i+1}>{m}</option>
          ))}
        </select>
        <select
          value={filterYear}
          onChange={e => setFilterYear(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
        >
          {[2024, 2025, 2026, 2027].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editItem ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Title */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                placeholder="e.g. Lunch at Thamel"
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 ${
                  errors.title ? 'border-red-400' : 'border-slate-200'
                }`}
              />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
            </div>

            {/* Type */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <div className="flex gap-2">
                {['expense', 'income'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({...form, type: t, category_id: ''})}
                    className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors capitalize ${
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

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category_id}
                onChange={e => setForm({...form, category_id: e.target.value})}
                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 ${
                  errors.category ? 'border-red-400' : 'border-slate-200'
                }`}
              >
                <option value="">Select category</option>
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount</label>
              <div className="flex gap-2">
                <select
                  value={form.currency}
                  onChange={e => setForm({...form, currency: e.target.value})}
                  className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                >
                  {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  type="number"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={e => setForm({...form, amount: e.target.value})}
                  className={`flex-1 px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 ${
                    errors.amount ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({...form, date: e.target.value})}
                className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 ${
                  errors.date ? 'border-red-400' : 'border-slate-200'
                }`}
              />
              {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date}</p>}
            </div>

            {/* Note */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Note <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                placeholder="Add a note..."
                value={form.note}
                onChange={e => setForm({...form, note: e.target.value})}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            {/* Buttons */}
            <div className="md:col-span-2 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditItem(null); setErrors({}) }}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700 transition-colors"
              >
                {editItem ? 'Save Changes' : 'Add Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transactions List */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-slate-400 text-lg mb-2">No transactions found</p>
            <p className="text-slate-400 text-sm">Add your first transaction or import a CSV file</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Transaction</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(txn => (
                <tr key={txn.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{ background: txn.category_color || '#94a3b8' }}
                      >
                        {txn.title.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{txn.title}</p>
                        {txn.note && <p className="text-xs text-slate-400">{txn.note}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="text-xs px-2.5 py-1 rounded-full font-medium"
                      style={{
                        background: (txn.category_color || '#94a3b8') + '20',
                        color: txn.category_color || '#94a3b8'
                      }}
                    >
                      {txn.category_name || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">
                    {new Date(txn.date).toLocaleDateString('en-NP', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`text-sm font-semibold ${
                      txn.type === 'income' ? 'text-green-600' : 'text-red-500'
                    }`}>
                      {txn.type === 'income' ? '+' : '-'}
                      {txn.currency} {parseFloat(txn.amount).toLocaleString()}
                    </span>
                    {txn.currency !== 'NPR' && (
                      <p className="text-xs text-slate-400">
                        ≈ NPR {parseFloat(txn.amount_in_npr).toLocaleString()}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(txn)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(txn.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    <ConfirmModal
        isOpen={confirmModal.open}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction? This action cannot be undone."
        confirmLabel="Delete"
        confirmColor="red"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmModal({ open: false, id: null })}
    />
    </Layout>
  )
}