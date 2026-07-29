import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import API from '../api/config'
import { useToast } from '../context/ToastContext'
import { useSearchParams } from 'react-router-dom'


// ── Validation ──────────────────────────────────────────────────
const validate = (form) => {
  if (!form.name.trim())
    return 'Name is required'
  if (!/^[A-Za-z]/.test(form.name.trim()))
    return 'Name must start with a letter'
  if (!/^[A-Za-z][A-Za-z\s]*$/.test(form.name.trim()))
    return 'Name can only contain letters and spaces'
  if (form.name.trim().length < 2)
    return 'Name must be at least 2 characters'
  if (!form.email.trim())
    return 'Email is required'
  if (!/^[^\s@]+@(gmail|yahoo|hotmail|outlook|icloud|protonmail|aol|live|msn|ymail|googlemail|rocketmail|zoho|tutanota|hey|fastmail|me|mac)(\.com|\.net|\.org|\.co\.uk|\.in|\.io|\.np)$/i.test(form.email.trim()))
    return 'Please use a valid email provider (e.g. Gmail, Yahoo, Outlook)'
  if (!form.password)
    return 'Password is required'
  if (form.password.length < 8)
    return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(form.password))
    return 'Password must contain at least one uppercase letter'
  if (!/[a-z]/.test(form.password))
    return 'Password must contain at least one lowercase letter'
  if (!/[0-9]/.test(form.password))
    return 'Password must contain at least one number'
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(form.password))
    return 'Password must contain at least one special character'
  if (!form.confirmPassword)
    return 'Please confirm your password'
  if (form.password !== form.confirmPassword)
    return 'Passwords do not match'
  return null // no error
}

// ── Password strength ───────────────────────────────────────────
const getPasswordStrength = (password) => {
  if (!password) return { strength: 0, label: '', color: '' }
  let score = 0
  if (password.length >= 8)                                                       score++
  if (/[A-Z]/.test(password))                                                     score++
  if (/[a-z]/.test(password))                                                     score++
  if (/[0-9]/.test(password))                                                     score++
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password))                   score++

  if (score <= 1) return { strength: score, label: 'Very Weak',   color: 'bg-red-500'    }
  if (score === 2) return { strength: score, label: 'Weak',        color: 'bg-orange-500' }
  if (score === 3) return { strength: score, label: 'Fair',        color: 'bg-yellow-500' }
  if (score === 4) return { strength: score, label: 'Strong',      color: 'bg-blue-500'   }
  return             { strength: score,      label: 'Very Strong', color: 'bg-green-500'  }
}

export default function Register() {
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: ''
  })
  const [loading, setLoading]           = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const navigate                        = useNavigate()
  const toast                           = useToast()

  const [searchParams] = useSearchParams()
  const inviteToken    = searchParams.get('invite')

  const passwordStrength = getPasswordStrength(form.password)

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const error = validate(form)
    if (error) {
      toast.error(error)
      return
    }

    setLoading(true)
    try {
      await API.post('/api/auth/register', {
        name:     form.name.trim(),
        email:    form.email.trim(),
        password: form.password
      })
      // navigate('/login?registered=true')
      if (inviteToken) {
        navigate(`/join-family?token=${inviteToken}`)
      } else {
        navigate('/login?registered=true')
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">

        {/* Logo */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">💰</div>
          <h1 className="text-3xl font-bold text-slate-800">SpendWise</h1>
          <p className="text-slate-500 mt-1">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              placeholder="Enter your name"
              value={form.name}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-400 text-slate-800 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <Eye className="w-4 h-4" /> :<EyeOff className="w-4 h-4" /> }
              </button>
            </div>

            {/* Strength bar */}
            {form.password && (
              <div className="mt-2">
                <div className="flex gap-1 mb-1">
                  {[1,2,3,4,5].map(i => (
                    <div
                      key={i}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        i <= passwordStrength.strength
                          ? passwordStrength.color
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className={`text-xs font-medium ${
                  passwordStrength.strength <= 1 ? 'text-red-500'    :
                  passwordStrength.strength === 2 ? 'text-orange-500' :
                  passwordStrength.strength === 3 ? 'text-yellow-500' :
                  passwordStrength.strength === 4 ? 'text-blue-500'   :
                  'text-green-500'
                }`}>
                  {passwordStrength.label}
                </p>
              </div>
            )}

            {/* Requirements checklist */}
            {form.password && passwordStrength.strength < 5 && (
              <ul className="mt-2 space-y-1">
                {[
                  { test: form.password.length >= 8,                                                      label: 'At least 8 characters'    },
                  { test: /[A-Z]/.test(form.password),                                                    label: 'One uppercase letter'     },
                  { test: /[a-z]/.test(form.password),                                                    label: 'One lowercase letter'     },
                  { test: /[0-9]/.test(form.password),                                                    label: 'One number'               },
                  { test: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(form.password),                  label: 'One special character'    },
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

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Confirm Password
            </label>
            <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={handleChange}
              className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 text-slate-800 ${
                form.confirmPassword && form.password === form.confirmPassword
                  ? 'border-green-400 focus:ring-green-300'
                  : 'border-slate-200 focus:ring-slate-400'
              }`}
            />
            <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <Eye className="w-4 h-4" /> :<EyeOff className="w-4 h-4" /> }
              </button>
            </div>  
            {form.confirmPassword && form.password === form.confirmPassword && (
              <p className="text-green-500 text-xs mt-1">✓ Passwords match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-800 hover:bg-slate-700 disabled:bg-slate-400 text-white font-semibold py-3 rounded-lg transition-colors duration-200 mt-2"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-slate-800 font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}