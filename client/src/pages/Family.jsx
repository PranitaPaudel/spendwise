import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import ConfirmModal from '../components/ConfirmModal'
import {
  getMyFamily, createFamily, inviteMember, leaveFamily,
  removeMember, transferAdmin, cancelInvitation,
  getFamilyBudgets, createFamilyBudget, deleteFamilyBudget,
  getFamilyTransactions, createFamilyTransaction, deleteFamilyTransaction,
  getAllowances, setAllowance
} from '../api/family'
import {
  Users, Plus, Trash2, Mail, Crown, LogOut,
  Wallet, ArrowLeftRight, Gift, X, Send, Shield
} from 'lucide-react'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const BUDGET_COLORS = ['#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7','#DDA0DD','#98D8C8','#66BB6A']

export default function Family() {
  const { user }  = useAuth()
  const toast     = useToast()
  const now       = new Date()

  const [family,       setFamily]       = useState(null)
  const [members,      setMembers]      = useState([])
  const [invitations,  setInvitations]  = useState([])
  const [budgets,      setBudgets]      = useState([])
  const [transactions, setTransactions] = useState([])
  const [allowances,   setAllowances]   = useState([])
  const [loading,      setLoading]      = useState(true)
  const [tab,          setTab]          = useState('overview')
  const [month,        setMonth]        = useState(now.getMonth() + 1)
  const [year,         setYear]         = useState(now.getFullYear())

  // Forms
  const [familyName,    setFamilyName]    = useState('')
  const [inviteEmail,   setInviteEmail]   = useState('')
  const [showInvite,    setShowInvite]    = useState(false)
  const [budgetForm,    setBudgetForm]    = useState({ name: '', amount: '', color: BUDGET_COLORS[0] })
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [txnForm,       setTxnForm]       = useState({ budget_id: '', title: '', amount: '', type: 'expense', date: now.toISOString().split('T')[0], note: '' })
  const [showTxnForm,   setShowTxnForm]   = useState(false)

  // Confirm modals
  const [confirmModal, setConfirmModal] = useState({ open: false, action: null, label: '' })

  const isAdmin = members.find(m => m.user_id === user?.id)?.role === 'admin'

  useEffect(() => { fetchAll() }, [month, year])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const res = await getMyFamily()
      if (!res.data.family) {
        setFamily(null)
        setLoading(false)
        return
      }
      setFamily(res.data.family)
      setMembers(res.data.members)
      setInvitations(res.data.invitations)

      const [budgRes, txnRes, allowRes] = await Promise.all([
        getFamilyBudgets(month, year),
        getFamilyTransactions(month, year),
        getAllowances(month, year)
      ])
      setBudgets(budgRes.data)
      setTransactions(txnRes.data)
      setAllowances(allowRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateFamily = async (e) => {
    e.preventDefault()
    if (!familyName.trim()) { toast.error('Family name is required'); return }
    try {
      await createFamily({ name: familyName })
      toast.success('Family group created!')
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create family')
    }
  }

  const handleInvite = async (e) => {
    e.preventDefault()
    if (!inviteEmail.trim()) { toast.error('Email is required'); return }
    try {
      await inviteMember({ email: inviteEmail })
      toast.success(`Invitation sent to ${inviteEmail}!`)
      setInviteEmail('')
      setShowInvite(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send invite')
    }
  }

  const handleCreateBudget = async (e) => {
    e.preventDefault()
    try {
      await createFamilyBudget({ ...budgetForm, month, year })
      toast.success('Family budget created!')
      setBudgetForm({ name: '', amount: '', color: BUDGET_COLORS[0] })
      setShowBudgetForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create budget')
    }
  }

  const handleCreateTxn = async (e) => {
    e.preventDefault()
    try {
      await createFamilyTransaction(txnForm)
      toast.success('Transaction added to family!')
      setTxnForm({ budget_id: '', title: '', amount: '', type: 'expense', date: now.toISOString().split('T')[0], note: '' })
      setShowTxnForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add transaction')
    }
  }

  const handleSetAllowance = async (userId, amount) => {
    try {
      await setAllowance({ user_id: userId, amount, month, year })
      toast.success('Allowance set!')
      fetchAll()
    } catch (err) {
      toast.error('Failed to set allowance')
    }
  }

  const runConfirm = async () => {
    const { action } = confirmModal
    try {
      await action()
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed')
    }
    setConfirmModal({ open: false, action: null, label: '' })
  }

  const confirm = (label, action) => setConfirmModal({ open: true, action, label })

  // ── No family yet ──────────────────────────────────────────
  if (!loading && !family) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-slate-400" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">Family Finance</h1>
            <p className="text-slate-500 text-sm">
              Create a family group to manage shared budgets and expenses together
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-4">
              Create a Family Group
            </h2>
            <form onSubmit={handleCreateFamily} className="flex gap-3">
              <input
                type="text"
                placeholder="e.g. Paudel Family, Our Home"
                value={familyName}
                onChange={e => setFamilyName(e.target.value)}
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
              <button
                type="submit"
                className="bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm hover:bg-slate-700 transition-colors"
              >
                Create
              </button>
            </form>
            <p className="text-xs text-slate-400 mt-3">
              You'll be the admin. You can invite family members after creating the group.
            </p>
          </div>
        </div>
      </Layout>
    )
  }

  const tabs = [
    { id: 'overview',     label: 'Overview',      icon: Wallet        },
    { id: 'transactions', label: 'Transactions',  icon: ArrowLeftRight },
    { id: 'members',      label: 'Members',       icon: Users         },
    { id: 'allowances',   label: 'Allowances',    icon: Gift          },
  ]

  const totalBudget  = budgets.reduce((s, b) => s + parseFloat(b.amount), 0)
  const totalSpent   = budgets.reduce((s, b) => s + parseFloat(b.spent || 0), 0)
  const totalIncome  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0)

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{family?.name}</h1>
            <p className="text-slate-500 text-xs">
              {members.length} member{members.length !== 1 ? 's' : ''} ·
              {isAdmin ? ' You are admin' : ' Member'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select value={month} onChange={e => setMonth(parseInt(e.target.value))}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none">
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={e => setYear(parseInt(e.target.value))}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none">
            {[2024,2025,2026,2027].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button
            onClick={() => confirm('Leave Family', async () => {
              await leaveFamily()
              toast.success('You left the family group')
              setFamily(null)
            })}
            className="flex items-center gap-1.5 text-slate-400 hover:text-red-500 text-sm transition-colors px-3 py-2 rounded-lg hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
            Leave
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 flex-1 justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === id ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}>
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:block">{label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading family data...</div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-4">
              {/* Summary cards */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                  <p className="text-xs text-slate-500 mb-1">Total Budget</p>
                  <p className="text-xl font-bold text-slate-800">NPR {totalBudget.toLocaleString()}</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                  <p className="text-xs text-slate-500 mb-1">Total Spent</p>
                  <p className="text-xl font-bold text-red-500">NPR {totalSpent.toLocaleString()}</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-100 p-4 text-center">
                  <p className="text-xs text-slate-500 mb-1">Remaining</p>
                  <p className={`text-xl font-bold ${(totalBudget - totalSpent) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    NPR {(totalBudget - totalSpent).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Budget list */}
              <div className="bg-white rounded-xl border border-slate-100 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-slate-700">Shared Budgets</h2>
                  {isAdmin && (
                    <button onClick={() => setShowBudgetForm(!showBudgetForm)}
                      className="flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg hover:bg-slate-700 transition-colors">
                      <Plus className="w-3 h-3" /> Add Budget
                    </button>
                  )}
                </div>

                {showBudgetForm && isAdmin && (
                  <form onSubmit={handleCreateBudget} className="bg-slate-50 rounded-xl p-4 mb-4 space-y-3">
                    <input type="text" placeholder="Budget name (e.g. Groceries, Rent)"
                      value={budgetForm.name} onChange={e => setBudgetForm({...budgetForm, name: e.target.value})}
                      required className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    <input type="number" placeholder="Amount (NPR)"
                      value={budgetForm.amount} onChange={e => setBudgetForm({...budgetForm, amount: e.target.value})}
                      required min="1" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    <div className="flex gap-2">
                      {BUDGET_COLORS.map(c => (
                        <button key={c} type="button" onClick={() => setBudgetForm({...budgetForm, color: c})}
                          className={`w-6 h-6 rounded-full transition-transform ${budgetForm.color === c ? 'scale-125 ring-2 ring-offset-1 ring-slate-400' : ''}`}
                          style={{ background: c }} />
                      ))}
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button type="button" onClick={() => setShowBudgetForm(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
                      <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700">Create</button>
                    </div>
                  </form>
                )}

                {budgets.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-6">
                    {isAdmin ? 'No budgets yet. Add one above!' : 'No budgets set for this month.'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {budgets.map(b => {
                      const spent  = parseFloat(b.spent || 0)
                      const budget = parseFloat(b.amount)
                      const pct    = Math.min(100, Math.round((spent / budget) * 100))
                      const over   = spent > budget
                      return (
                        <div key={b.id}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ background: b.color }} />
                              <span className="text-sm font-medium text-slate-700">{b.name}</span>
                              {over && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">Over!</span>}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-slate-500">
                                NPR {spent.toLocaleString()} / {budget.toLocaleString()}
                              </span>
                              {isAdmin && (
                                <button onClick={() => confirm('Delete Budget', () => deleteFamilyBudget(b.id).then(() => toast.success('Budget deleted')))}
                                  className="text-slate-300 hover:text-red-500 transition-colors">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div className={`h-2 rounded-full transition-all ${over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                              style={{ width: `${pct}%`, background: pct <= 80 ? b.color : undefined }} />
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{pct}% used</p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRANSACTIONS TAB */}
          {tab === 'transactions' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setShowTxnForm(!showTxnForm)}
                  className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm hover:bg-slate-700 transition-colors">
                  <Plus className="w-4 h-4" /> Add Transaction
                </button>
              </div>

              {showTxnForm && (
                <div className="bg-white rounded-xl border border-slate-100 p-5">
                  <h3 className="text-sm font-semibold text-slate-800 mb-4">Add Family Transaction</h3>
                  <form onSubmit={handleCreateTxn} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                      <input type="text" placeholder="e.g. Weekly groceries"
                        value={txnForm.title} onChange={e => setTxnForm({...txnForm, title: e.target.value})}
                        required className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                      <div className="flex gap-2">
                        {['expense','income'].map(t => (
                          <button key={t} type="button" onClick={() => setTxnForm({...txnForm, type: t})}
                            className={`flex-1 py-2 rounded-lg text-sm font-medium border capitalize transition-colors ${
                              txnForm.type === t
                                ? t === 'expense' ? 'bg-red-50 border-red-300 text-red-700' : 'bg-green-50 border-green-300 text-green-700'
                                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}>{t}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Budget (optional)</label>
                      <select value={txnForm.budget_id} onChange={e => setTxnForm({...txnForm, budget_id: e.target.value})}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300">
                        <option value="">No specific budget</option>
                        {budgets.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Amount (NPR)</label>
                      <input type="number" placeholder="0.00" min="0" step="0.01"
                        value={txnForm.amount} onChange={e => setTxnForm({...txnForm, amount: e.target.value})}
                        required className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                      <input type="date" value={txnForm.date} onChange={e => setTxnForm({...txnForm, date: e.target.value})}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">Note (optional)</label>
                      <input type="text" placeholder="Add a note..."
                        value={txnForm.note} onChange={e => setTxnForm({...txnForm, note: e.target.value})}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                    </div>
                    <div className="md:col-span-2 flex gap-3 justify-end">
                      <button type="button" onClick={() => setShowTxnForm(false)}
                        className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
                      <button type="submit"
                        className="px-5 py-2.5 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700">Add</button>
                    </div>
                  </form>
                </div>
              )}

              {transactions.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-100 p-10 text-center">
                  <ArrowLeftRight className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-slate-400">No family transactions this month</p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
                  <div className="divide-y divide-slate-50">
                    {transactions.map(txn => (
                      <div key={txn.id} className="px-5 py-3 flex items-center gap-3 hover:bg-slate-50">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ background: txn.budget_color || '#94a3b8' }}>
                          {txn.title.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{txn.title}</p>
                          <p className="text-xs text-slate-400">
                            {txn.budget_name || 'No budget'} · Added by {txn.added_by_name}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className={`text-sm font-semibold ${txn.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                            {txn.type === 'income' ? '+' : '−'}NPR {parseFloat(txn.amount).toLocaleString()}
                          </p>
                          <p className="text-xs text-slate-400">
                            {new Date(txn.date).toLocaleDateString('en-NP', { day: 'numeric', month: 'short' })}
                          </p>
                        </div>
                        {(isAdmin || txn.added_by === user?.id) && (
                          <button onClick={() => confirm('Delete Transaction', async () => {
                            await deleteFamilyTransaction(txn.id)
                            toast.success('Transaction deleted')
                          })} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MEMBERS TAB */}
          {tab === 'members' && (
            <div className="space-y-4">
              {isAdmin && (
                <div className="bg-white rounded-xl border border-slate-100 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700">Invite a Member</h3>
                    <button onClick={() => setShowInvite(!showInvite)}
                      className="flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg hover:bg-slate-700">
                      <Send className="w-3 h-3" /> Send Invite
                    </button>
                  </div>
                  {showInvite && (
                    <form onSubmit={handleInvite} className="flex gap-3">
                      <input type="email" placeholder="family.member@gmail.com"
                        value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
                      <button type="submit" className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm hover:bg-slate-700">Send</button>
                      <button type="button" onClick={() => setShowInvite(false)}
                        className="p-2 text-slate-400 hover:text-slate-600 rounded-lg border border-slate-200">
                        <X className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {/* Pending invitations */}
                  {invitations.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-50">
                      <p className="text-xs font-medium text-slate-500 mb-2">Pending Invitations</p>
                      {invitations.map(inv => (
                        <div key={inv.id} className="flex items-center justify-between py-2">
                          <div className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-slate-400" />
                            <span className="text-sm text-slate-600">{inv.email}</span>
                            <span className="text-xs bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full">Pending</span>
                          </div>
                          <button onClick={() => confirm('Cancel Invitation', async () => {
                            await cancelInvitation(inv.id)
                            toast.success('Invitation cancelled')
                          })} className="text-slate-300 hover:text-red-500 transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Members list */}
              <div className="bg-white rounded-xl border border-slate-100 p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-4">
                  Members ({members.length})
                </h3>
                <div className="space-y-3">
                  {members.map(member => (
                    <div key={member.id} className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-200 flex items-center justify-center text-slate-600 text-sm font-bold flex-shrink-0">
                        {member.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-slate-800">{member.name}</p>
                          {member.role === 'admin' && (
                            <span className="flex items-center gap-0.5 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                              <Crown className="w-3 h-3" /> Admin
                            </span>
                          )}
                          {member.user_id === user?.id && (
                            <span className="text-xs text-slate-400">(you)</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{member.email}</p>
                      </div>
                      {isAdmin && member.user_id !== user?.id && (
                        <div className="flex items-center gap-1">
                          {member.role !== 'admin' && (
                            <button
                              onClick={() => confirm('Transfer Admin Role', async () => {
                                await transferAdmin(member.user_id)
                                toast.success(`${member.name} is now admin`)
                              })}
                              title="Make admin"
                              className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-colors"
                            >
                              <Shield className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => confirm('Remove Member', async () => {
                              await removeMember(member.user_id)
                              toast.success(`${member.name} removed`)
                            })}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ALLOWANCES TAB */}
          {tab === 'allowances' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-100 p-5">
                <h3 className="text-sm font-semibold text-slate-700 mb-1">Monthly Allowances</h3>
                <p className="text-xs text-slate-400 mb-4">
                  {isAdmin ? 'Set monthly pocket money for family members' : 'Your monthly allowance from the family admin'}
                </p>

                <div className="space-y-4">
                  {members.filter(m => m.user_id !== user?.id || !isAdmin).map(member => {
                    const allowance = allowances.find(a => a.user_id === member.user_id)
                    return (
                      <div key={member.id} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold flex-shrink-0">
                          {member.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-800">{member.name}</p>
                          {allowance ? (
                            <p className="text-xs text-green-600">
                              NPR {parseFloat(allowance.amount).toLocaleString()} this month
                            </p>
                          ) : (
                            <p className="text-xs text-slate-400">No allowance set</p>
                          )}
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              placeholder="Amount"
                              defaultValue={allowance?.amount || ''}
                              min="0"
                              className="w-28 px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                              onBlur={e => {
                                if (e.target.value) {
                                  handleSetAllowance(member.user_id, e.target.value)
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* My allowance summary for non-admin */}
              {!isAdmin && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Gift className="w-4 h-4 text-blue-600" />
                    <p className="text-sm font-semibold text-blue-800">Your Allowance</p>
                  </div>
                  {allowances.find(a => a.user_id === user?.id) ? (
                    <p className="text-lg font-bold text-blue-700">
                      NPR {parseFloat(allowances.find(a => a.user_id === user?.id)?.amount || 0).toLocaleString()}
                      <span className="text-sm font-normal text-blue-500"> this month</span>
                    </p>
                  ) : (
                    <p className="text-sm text-blue-600">No allowance set for this month yet</p>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={confirmModal.open}
        title={confirmModal.label}
        message="Are you sure? This action cannot be undone."
        confirmLabel="Yes, Proceed"
        confirmColor="red"
        onConfirm={runConfirm}
        onCancel={() => setConfirmModal({ open: false, action: null, label: '' })}
      />
    </Layout>
  )
}