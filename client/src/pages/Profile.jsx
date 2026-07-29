import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { getProfile, updateProfile, changePassword, deleteAccount } from '../api/profile'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useNavigate } from 'react-router-dom'
import ConfirmModal from '../components/ConfirmModal'
import {
  User, Lock, Wallet, Trash2,
  TrendingUp, TrendingDown, ArrowLeftRight,
  Calendar, Eye, EyeOff, Save
} from 'lucide-react'


export default function Profile() {
  const { user, logout, login } = useAuth()
  const toast                   = useToast()
  const navigate                = useNavigate()

  const [profile,  setProfile]  = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [activeTab, setActiveTab] = useState('info')

  // Profile form
  const [profileForm, setProfileForm] = useState({ name: '' })
  const [savingProfile, setSavingProfile] = useState(false)

  // Password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: ''
  })
  const [showPasswords, setShowPasswords] = useState({
    current: false, new: false, confirm: false
  })
  const [savingPassword, setSavingPassword] = useState(false)

  // Delete account
  const [deletePassword,  setDeletePassword]  = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting,        setDeleting]        = useState(false)

  useEffect(() => { fetchProfile() }, [])

  const fetchProfile = async () => {
    try {
      const res = await getProfile()
      setProfile(res.data)
      setProfileForm({
        name:     res.data.name,
      })
    } catch (err) {
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

    const handleUpdateProfile = async (e) => {
    e.preventDefault()
    if (!profileForm.name.trim()) {
        toast.error('Name is required')
        return
    }
    setSavingProfile(true)
    try {
        const res = await updateProfile({ name: profileForm.name })
        setProfile(prev => ({ ...prev, ...res.data }))
        login(localStorage.getItem('token'), { ...user, ...res.data })
        toast.success('Profile updated successfully!')
    } catch (err) {
        toast.error(err.response?.data?.error || 'Failed to update profile')
    } finally {
        setSavingProfile(false)
    }
    }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!passwordForm.currentPassword) {
      toast.error('Current password is required')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters')
      return
    }
    setSavingPassword(true)
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword:     passwordForm.newPassword
      })
      toast.success('Password changed successfully!')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change password')
    } finally {
      setSavingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.error('Password is required to delete account')
      return
    }
    setDeleting(true)
    try {
      await deleteAccount({ password: deletePassword })
      toast.success('Account deleted successfully')
      logout()
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete account')
      setShowDeleteModal(false)
    } finally {
      setDeleting(false)
    }
  }

  // Generate avatar initials
  const getInitials = (name) => {
    if (!name) return '?'
    return name.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  // Avatar color based on name
  const getAvatarColor = (name) => {
    const colors = [
      'bg-blue-500', 'bg-purple-500', 'bg-green-500',
      'bg-amber-500', 'bg-rose-500', 'bg-teal-500'
    ]
    if (!name) return colors[0]
    return colors[name.charCodeAt(0) % colors.length]
  }

  const tabs = [
    { id: 'info',     label: 'Profile Info',   icon: User  },
    { id: 'password', label: 'Password',        icon: Lock  },
    { id: 'danger',   label: 'Danger Zone',     icon: Trash2 },
  ]

  if (loading) return (
    <Layout>
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-400">Loading profile...</p>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">

        {/* Profile header card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 mb-6">
          <div className="flex items-center gap-5">
            {/* Avatar */}
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0 ${getAvatarColor(profile?.name)}`}>
              {getInitials(profile?.name)}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold text-slate-800">{profile?.name}</h1>
              <p className="text-slate-500 text-sm">{profile?.email}</p>
              <div className="flex items-center gap-1 mt-1">
                <Calendar className="w-3 h-3 text-slate-400" />
                <span className="text-xs text-slate-400">
                  Member since {new Date(profile?.created_at).toLocaleDateString('en-NP', {
                    month: 'long', year: 'numeric'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-50">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-lg font-bold text-slate-800">
                {profile?.stats?.totalTransactions || 0}
              </p>
              <p className="text-xs text-slate-400">Transactions</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-green-500" />
              </div>
              <p className="text-lg font-bold text-green-600">
                {((profile?.stats?.totalIncome || 0) / 1000).toFixed(0)}k
              </p>
              <p className="text-xs text-slate-400">Total Income</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingDown className="w-3.5 h-3.5 text-red-500" />
              </div>
              <p className="text-lg font-bold text-red-500">
                {((profile?.stats?.totalExpense || 0) / 1000).toFixed(0)}k
              </p>
              <p className="text-xs text-slate-400">Total Spent</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Wallet className="w-3.5 h-3.5 text-blue-500" />
              </div>
              <p className={`text-lg font-bold ${
                (profile?.stats?.netSavings || 0) >= 0 ? 'text-slate-800' : 'text-red-500'
              }`}>
                {((Math.abs(profile?.stats?.netSavings) || 0) / 1000).toFixed(0)}k
              </p>
              <p className="text-xs text-slate-400">Net Savings</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 flex-1 justify-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              } ${id === 'danger' && activeTab === id ? 'text-red-600' : ''}`}
            >
              <Icon className={`w-3.5 h-3.5 ${id === 'danger' ? 'text-red-500' : ''}`} />
              {label}
            </button>
          ))}
        </div>

        {/* Profile Info Tab */}
        {activeTab === 'info' && (
          <div className="bg-white rounded-xl border border-slate-100 p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-5">
              Personal Information
            </h2>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={profile?.email}
                  disabled
                  className="w-full px-4 py-2.5 border border-slate-100 rounded-lg text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
                />
                <p className="text-xs text-slate-400 mt-1">Email cannot be changed</p>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        )}

        {/* Password Tab */}
        {activeTab === 'password' && (
          <div className="bg-white rounded-xl border border-slate-100 p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-5">
              Change Password
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-4">

              {/* Current password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.current ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={passwordForm.currentPassword}
                    onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(p => ({...p, current: !p.current}))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.current ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" /> }
                  </button>
                </div>
              </div>

              {/* New password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={passwordForm.newPassword}
                    onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(p => ({...p, new: !p.new}))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.current ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" /> }
                  </button>
                </div>
                {/* Requirements */}
                {passwordForm.newPassword && (
                  <ul className="mt-2 space-y-1">
                    {[
                      { test: passwordForm.newPassword.length >= 8,                                                    label: 'At least 8 characters'  },
                      { test: /[A-Z]/.test(passwordForm.newPassword),                                                  label: 'One uppercase letter'   },
                      { test: /[a-z]/.test(passwordForm.newPassword),                                                  label: 'One lowercase letter'   },
                      { test: /[0-9]/.test(passwordForm.newPassword),                                                  label: 'One number'             },
                      { test: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(passwordForm.newPassword),                label: 'One special character'  },
                    ].map((req, i) => (
                      <li key={i} className={`text-xs flex items-center gap-1 ${
                        req.test ? 'text-green-600' : 'text-slate-400'
                      }`}>
                        <span>{req.test ? '✓' : '○'}</span>
                        {req.label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Confirm new password */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={passwordForm.confirmPassword}
                    onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 pr-10 ${
                      passwordForm.confirmPassword && passwordForm.newPassword === passwordForm.confirmPassword
                        ? 'border-green-400 focus:ring-green-300'
                        : 'border-slate-200 focus:ring-slate-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(p => ({...p, confirm: !p.confirm}))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswords.current ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" /> }
                  </button>
                </div>
                {passwordForm.confirmPassword && passwordForm.newPassword === passwordForm.confirmPassword && (
                  <p className="text-green-500 text-xs mt-1">✓ Passwords match</p>
                )}
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <Lock className="w-4 h-4" />
                {savingPassword ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          </div>
        )}

        {/* Danger Zone Tab */}
        {activeTab === 'danger' && (
          <div className="bg-white rounded-xl border border-red-100 p-6">
            <h2 className="text-base font-semibold text-red-600 mb-2">
              Danger Zone
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Once you delete your account, all your data including transactions,
              budgets, goals, and recurring transactions will be permanently removed.
              This action cannot be undone.
            </p>

            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-red-700 mb-3">
                Delete Account
              </h3>
              <div className="mb-3">
                <label className="block text-xs font-medium text-red-600 mb-1">
                  Enter your password to confirm
                </label>
                <input
                  type="password"
                  placeholder="Your current password"
                  value={deletePassword}
                  onChange={e => setDeletePassword(e.target.value)}
                  className="w-full px-4 py-2.5 border border-red-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-300 bg-white"
                />
              </div>
              <button
                onClick={() => {
                  if (!deletePassword) {
                    toast.error('Please enter your password first')
                    return
                  }
                  setShowDeleteModal(true)
                }}
                className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete My Account
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Account"
        message="Are you absolutely sure? All your transactions, budgets, goals, and data will be permanently deleted. This cannot be undone."
        confirmLabel={deleting ? 'Deleting...' : 'Yes, Delete Everything'}
        confirmColor="red"
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteModal(false)}
      />
    </Layout>
  )
}