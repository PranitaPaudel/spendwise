import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { getGoals, createGoal, updateGoal, deleteGoal } from '../api/goals'
import { Target, Plus, Trash2, Pencil, Brain, TrendingUp, CheckCircle } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import ConfirmModal from '../components/ConfirmModal'


export default function Goals() {
  const [goals,     setGoals]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showForm,  setShowForm]  = useState(false)
  const [editItem,  setEditItem]  = useState(null)
  const [form, setForm] = useState({
    title: '', target_amount: '', saved_amount: '0', target_date: ''
  })
  
  const toast = useToast()
  const [confirmModal, setConfirmModal] = useState({ open: false, id: null })

  useEffect(() => { fetchGoals() }, [])

  const fetchGoals = async () => {
    try {
      const res = await getGoals()
      setGoals(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editItem) {
        await updateGoal(editItem.id, form)
      } else {
        await createGoal(form)
      }
      toast.success(editItem ? 'Goal updated!' : 'Goal created!')
      setShowForm(false)
      setEditItem(null)
      setForm({ title: '', target_amount: '', saved_amount: '0', target_date: '' })
      fetchGoals()
    } catch (err) {
      console.error(err)
    }
  }

  const handleEdit = (goal) => {
    setEditItem(goal)
    setForm({
      title:         goal.title,
      target_amount: goal.target_amount,
      saved_amount:  goal.saved_amount,
      target_date:   goal.target_date?.split('T')[0],
      status:        goal.status
    })
    setShowForm(true)
  }

const handleDelete = (id) => setConfirmModal({ open: true, id })
const confirmDelete = async () => {
  try {
    await deleteGoal(confirmModal.id)
    toast.success('Goal deleted')
    setConfirmModal({ open: false, id: null })
    fetchGoals()
  } catch (err) {
    toast.error('Failed to delete goal')
  }
}

  const handleMarkComplete = async (goal) => {
    try {
      await updateGoal(goal.id, { ...goal, status: 'completed' })
      fetchGoals()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Financial Goals</h1>
          <p className="text-slate-500 text-sm mt-1">
            Track your savings targets with ML-powered projections
          </p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditItem(null); setForm({ title: '', target_amount: '', saved_amount: '0', target_date: '' }) }}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-slate-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editItem ? 'Edit Goal' : 'New Goal'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Goal Title</label>
              <input
                type="text"
                placeholder="e.g. Save for laptop, Emergency fund"
                value={form.title}
                onChange={e => setForm({...form, title: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Target Amount (NPR)
              </label>
              <input
                type="number"
                placeholder="e.g. 50000"
                value={form.target_amount}
                onChange={e => setForm({...form, target_amount: e.target.value})}
                required
                min="1"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Already Saved (NPR)
              </label>
              <input
                type="number"
                placeholder="0"
                value={form.saved_amount}
                onChange={e => setForm({...form, saved_amount: e.target.value})}
                min="0"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target Date</label>
              <input
                type="date"
                value={form.target_date}
                onChange={e => setForm({...form, target_date: e.target.value})}
                required
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>

            <div className="md:col-span-2 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditItem(null) }}
                className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700 transition-colors"
              >
                {editItem ? 'Save Changes' : 'Create Goal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Goals list */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">Loading goals...</div>
      ) : goals.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center">
          <Target className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No goals yet</p>
          <p className="text-slate-400 text-sm mt-1">
            Set a savings goal and track your progress with ML projections
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map(goal => {
            const progress       = goal.progress || 0
            const isCompleted    = goal.status === 'completed' || progress >= 100
            const targetDate     = new Date(goal.target_date)
            const today          = new Date()
            const daysLeft       = Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24))
            const isOverdue      = daysLeft < 0 && !isCompleted
            const projectedDate  = goal.projectedCompletion
              ? new Date(goal.projectedCompletion)
              : null
            const onTrack        = projectedDate && projectedDate <= targetDate

            return (
              <div
                key={goal.id}
                className={`bg-white rounded-xl border p-5 ${
                  isCompleted ? 'border-green-200' : 'border-slate-100'
                }`}
              >
                {/* Goal header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      isCompleted ? 'bg-green-100' : 'bg-blue-50'
                    }`}>
                      {isCompleted
                        ? <CheckCircle className="w-4 h-4 text-green-600" />
                        : <Target className="w-4 h-4 text-blue-600" />
                      }
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">{goal.title}</h3>
                      <p className={`text-xs ${isOverdue ? 'text-red-500' : 'text-slate-400'}`}>
                        {isCompleted
                          ? 'Completed!'
                          : isOverdue
                          ? `${Math.abs(daysLeft)} days overdue`
                          : `${daysLeft} days left`
                        }
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {!isCompleted && (
                      <>
                        <button
                          onClick={() => handleMarkComplete(goal)}
                          className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="Mark complete"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEdit(goal)}
                          className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs text-slate-500">Progress</span>
                    <span className="text-xs font-semibold text-slate-700">{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-500 ${
                        isCompleted ? 'bg-green-500' :
                        progress > 75 ? 'bg-blue-500' :
                        progress > 40 ? 'bg-amber-500' : 'bg-red-400'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-slate-400">
                      NPR {parseFloat(goal.saved_amount).toLocaleString()} saved
                    </span>
                    <span className="text-xs text-slate-400">
                      NPR {parseFloat(goal.target_amount).toLocaleString()} goal
                    </span>
                  </div>
                </div>

                {/* ML Projection */}
                {!isCompleted && goal.monthlySavingRate > 0 && (
                  <div className={`rounded-lg p-3 flex items-start gap-2 ${
                    onTrack ? 'bg-green-50' : 'bg-amber-50'
                  }`}>
                    <Brain className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                      onTrack ? 'text-green-600' : 'text-amber-600'
                    }`} />
                    <div>
                      <p className={`text-xs font-medium ${
                        onTrack ? 'text-green-700' : 'text-amber-700'
                      }`}>
                        {onTrack ? 'On track!' : 'Needs attention'}
                      </p>
                      <p className={`text-xs mt-0.5 ${
                        onTrack ? 'text-green-600' : 'text-amber-600'
                      }`}>
                        At your current saving rate of NPR {goal.monthlySavingRate.toLocaleString()}/month,
                        you'll reach this goal by{' '}
                        {projectedDate?.toLocaleDateString('en-NP', { month: 'long', year: 'numeric' })}.
                        {!onTrack && ' Consider increasing your monthly savings.'}
                      </p>
                    </div>
                  </div>
                )}

                {!isCompleted && goal.monthlySavingRate === 0 && (
                  <div className="bg-slate-50 rounded-lg p-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-slate-400" />
                    <p className="text-xs text-slate-500">
                      Add more transaction history to get ML-powered projections
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Layout>
  )
}