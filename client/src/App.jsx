import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Login        from './pages/Login'
import Register     from './pages/Register'
import Dashboard    from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Import       from './pages/Import'
import Recurring    from './pages/Recurring'
import Insights     from './pages/Insights'
import Goals        from './pages/Goals'
import Profile from './pages/Profile'
import Family    from './pages/Family'
import JoinFamily from './pages/JoinFamily'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen bg-slate-800 flex items-center justify-center">
      <div className="text-white text-lg">Loading...</div>
    </div>
  )
  return user ? children : <Navigate to="/login" />
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login"        element={user ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/register"     element={user ? <Navigate to="/dashboard" /> : <Register />} />
      <Route path="/dashboard"    element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
      <Route path="/import"       element={<ProtectedRoute><Import /></ProtectedRoute>} />
      <Route path="/recurring"    element={<ProtectedRoute><Recurring /></ProtectedRoute>} />
      <Route path="/insights"     element={<ProtectedRoute><Insights /></ProtectedRoute>} />
      <Route path="/goals"        element={<ProtectedRoute><Goals /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/family"      element={<ProtectedRoute><Family /></ProtectedRoute>} />
      <Route path="/join-family" element={<JoinFamily />} />
      <Route path="*"             element={<Navigate to="/dashboard" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}