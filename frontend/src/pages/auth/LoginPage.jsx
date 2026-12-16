import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const ADMIN_CONTACT = {
  email: 'admin@luckysupermarket.com',
  phone: '+855 023-001-002',
}

const LoginPage = () => {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const contactRef = useRef(null)
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (contactRef.current && !contactRef.current.contains(e.target)) {
        setShowContact(false)
      }
    }
    if (showContact) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showContact])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login({ username, password })
      toast.success(`Welcome back, ${user.name}!`)
      if (user.role === 'admin') {
        navigate('/admin/dashboard')
      } else {
        navigate('/staff/dashboard')
      }
    } catch (err) {
      const status = err.response?.status
      if (status === 401) {
        setError('Please contact to Administrator')
      } else {
        const msg = err.response?.data?.message || 'Login failed. Please try again.'
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #7f0000 0%, #b91c1c 40%, #dc2626 70%, #991b1b 100%)' }}
    >
      {/* Decorative circles */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />
      <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-5" style={{ background: 'radial-gradient(circle, #fff 0%, transparent 60%)' }} />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-28 h-28 mb-4">
            <img src="/lucky-logo.png" alt="Lucky Supermarket" className="w-28 h-28 object-contain drop-shadow-2xl" />
          </div>
          <h1 className="text-3xl font-bold text-white drop-shadow">Job Assign</h1>
          <p className="text-red-200 mt-1 text-sm tracking-wide">Management System</p>
        </div>

        <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6">Sign in to your account</h2>

          {error && (
            <div className="mb-4 p-3 bg-white rounded-lg shadow-sm">
              <p className="text-red-700 text-sm font-medium text-center">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff_id" className="block text-sm font-medium text-red-100 mb-1.5">
                Staff ID
              </label>
              <input
                id="staff_id"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. 00002"
                required
                autoComplete="username"
                className="w-full px-4 py-2.5 bg-white/10 border border-white/25 rounded-lg text-white placeholder-red-300/60 focus:outline-none focus:ring-2 focus:ring-white/60 focus:border-transparent text-sm"
              />
              <p className="mt-1.5 text-xs text-red-200/70">
                Use the Staff ID from the Staff page
              </p>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-red-100 mb-1.5">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                className="w-full px-4 py-2.5 bg-white/10 border border-white/25 rounded-lg text-white placeholder-red-300/60 focus:outline-none focus:ring-2 focus:ring-white/60 focus:border-transparent text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-white hover:bg-red-50 disabled:opacity-60 text-red-700 font-semibold py-2.5 rounded-lg transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-1 shadow-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/15" ref={contactRef}>
            <button
              type="button"
              onClick={() => setShowContact((v) => !v)}
              aria-expanded={showContact}
              className="w-full text-center text-xs text-red-100/80 hover:text-white transition-colors focus:outline-none"
            >
              Forgot your password?{' '}
              <span className="font-semibold text-white underline underline-offset-2 decoration-white/40">
                Contact the administrator
              </span>
            </button>

            {showContact && (
              <div className="mt-4 rounded-xl bg-white p-4 text-left shadow-lg">
                <p className="text-sm font-semibold text-gray-900">Administrator</p>
                <p className="mt-0.5 text-xs text-gray-500">Ask the admin to reset your password.</p>
                <div className="mt-3 space-y-2">
                  <a
                    href={`mailto:${ADMIN_CONTACT.email}`}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2.5 hover:bg-gray-100 transition-colors"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-medium uppercase tracking-wide text-gray-400">Email</span>
                      <span className="block text-sm text-gray-900 break-all">{ADMIN_CONTACT.email}</span>
                    </span>
                  </a>
                  <a
                    href={`tel:${ADMIN_CONTACT.phone.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2.5 hover:bg-gray-100 transition-colors"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-medium uppercase tracking-wide text-gray-400">Phone</span>
                      <span className="block text-sm text-gray-900">{ADMIN_CONTACT.phone}</span>
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
