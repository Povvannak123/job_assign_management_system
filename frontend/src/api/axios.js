import axios from 'axios'
// Keep a raw axios instance for internal use (no interceptor loops)
const _raw = axios

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // Let the browser set the multipart boundary. A manual Content-Type drops the file.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData && config.headers?.setContentType) {
    config.headers.setContentType(false)
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || ''
      const isLoginAttempt = requestUrl.includes('/auth/login')
      if (!isLoginAttempt) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }
    if (error.response?.status === 403) {
      // Only access-control denials mean the role may have changed.
      // Business-rule 403s (for example, refusing to delete the last admin)
      // must stay on the page that made the request.
      const message = error.response?.data?.message || ''
      const accessDenied = message === 'Forbidden. Admin access required.'
        || message === 'Forbidden. Staff access required.'
      const token = localStorage.getItem('token')
      if (accessDenied && token) {
        _raw.get(`${import.meta.env.VITE_API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        }).then(res => {
          const fresh = res.data.data
          localStorage.setItem('user', JSON.stringify(fresh))
          // If the fresh role is staff but user is on an admin page, redirect
          if (fresh?.role !== 'admin' && window.location.pathname.startsWith('/admin')) {
            window.location.href = '/staff/dashboard'
          }
        }).catch(() => {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          window.location.href = '/login'
        })
      }
    }
    return Promise.reject(error)
  }
)

export default api
