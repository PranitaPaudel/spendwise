import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { acceptInvite } from '../api/family'
import { Users, CheckCircle, XCircle } from 'lucide-react'

export default function JoinFamily() {
  const [searchParams] = useSearchParams()
  const { user }       = useAuth()
  const navigate       = useNavigate()
  const toast          = useToast()
  const [status, setStatus] = useState('loading') // loading | success | error
  const [message, setMessage] = useState('')

  const token = searchParams.get('token')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('Invalid invitation link')
      return
    }

    if (!user) {
      // Not logged in — redirect to register with token
      navigate(`/register?invite=${token}`)
      return
    }

    handleAccept()
  }, [user, token])

  const handleAccept = async () => {
    try {
      const res = await acceptInvite(token)
      setStatus('success')
      setMessage(res.data.message)
      toast.success(res.data.message)
      setTimeout(() => navigate('/family'), 2000)
    } catch (err) {
      setStatus('error')
      setMessage(err.response?.data?.error || 'Failed to join family')
      toast.error(err.response?.data?.error || 'Failed to join family')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Users className="w-8 h-8 text-slate-600" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 mb-2">Family Invitation</h1>

        {status === 'loading' && (
          <p className="text-slate-500 text-sm">Processing your invitation...</p>
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto my-4" />
            <p className="text-green-700 font-medium">{message}</p>
            <p className="text-slate-400 text-sm mt-2">Redirecting to family page...</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="w-12 h-12 text-red-500 mx-auto my-4" />
            <p className="text-red-600 font-medium">{message}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="mt-4 bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm hover:bg-slate-700 transition-colors"
            >
              Go to Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  )
}