import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import logo from '../../assets/logo.png'

const roleLabel = (role) => {
  if (role === 'admin') return 'Administrator'
  if (role === 'staff') return 'Staff'
  return role || ''
}

const initialsOf = (name) =>
  (name || '?').split(' ').filter(Boolean).map((w) => w[0]).join('').toUpperCase().slice(0, 2)

const AccountAvatar = ({ user, className = 'w-9 h-9 text-xs', tone = 'on-red' }) => {
  const colors = tone === 'on-white' ? 'bg-red-50 text-red-700' : 'bg-white text-red-700'
  return user?.avatar_url ? (
    <img src={user.avatar_url} alt="" className={`${className} rounded-full object-cover flex-shrink-0`} />
  ) : (
    <span className={`${className} rounded-full ${colors} font-semibold flex items-center justify-center flex-shrink-0`}>
      {initialsOf(user?.name)}
    </span>
  )
}

const ProfileModal = ({ user, onClose }) => {
  const details = [
    ['Email', user?.email],
    ['Phone', user?.phone_number],
    ['Position', user?.position],
    ['Store', user?.store_name],
    ['Shift', user?.shift],
    ['Day off', user?.day_off],
    ['Location', user?.location_row],
  ].filter(([, value]) => value)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-gray-900/40" />
      <div
        className="relative bg-white rounded-2xl shadow-xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="account-title"
      >
        <div className="flex items-start gap-4 px-6 pt-6 pb-5">
          <AccountAvatar user={user} className="w-14 h-14 text-lg" tone="on-white" />
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-xs font-medium text-gray-400">Account</p>
            <h2 id="account-title" className="text-lg font-semibold text-gray-900 truncate">{user?.name}</h2>
            <p className="text-sm text-gray-500">{roleLabel(user?.role)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 flex items-center justify-center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 pb-6 border-t border-gray-100 pt-4">
          {details.length === 0 ? (
            <p className="text-sm text-gray-400">No extra details on this account.</p>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              {details.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-gray-400">{label}</dt>
                  <dd className="text-sm text-gray-800 mt-0.5 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex justify-end mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-900 text-white hover:bg-gray-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const NavItem = ({ to, icon, label, badge, badgeVariant = 'count' }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        isActive
          ? 'bg-white text-red-600'
          : 'text-red-100 hover:bg-red-700/60 hover:text-white'
      }`
    }
  >
    {({ isActive }) => (
      <>
        <span className={`flex-shrink-0 ${isActive ? 'text-red-500' : ''}`}>{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        {badge != null && badgeVariant === 'count' && (
          <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full bg-white text-red-600 text-xs font-bold leading-none">
            {badge}
          </span>
        )}
        {badge != null && badgeVariant === 'new' && (
          <span className="flex-shrink-0 px-1.5 py-0.5 rounded-md bg-green-400 text-white text-[10px] font-bold uppercase tracking-wide leading-none">
            New
          </span>
        )}
      </>
    )}
  </NavLink>
)

const SectionLabel = ({ label }) => (
  <p className="px-3 pt-5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-red-300 select-none">
    {label}
  </p>
)

const AdminNav = () => (
  <nav className="space-y-0.5">
    <SectionLabel label="Core" />
    <NavItem
      to="/admin/dashboard"
      label="Dashboard"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
        </svg>
      }
    />
    <NavItem
      to="/admin/tasks"
      label="Tasks"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      }
    />
    <NavItem
      to="/admin/staff"
      label="Staff"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      }
    />
    <NavItem
      to="/admin/reports"
      label="Reports"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      }
    />

    <SectionLabel label="Operations" />
    <NavItem
      to="/admin/schedules"
      label="Schedules"
      badgeVariant="new"
      badge="new"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      }
    />

    <SectionLabel label="People" />
    <NavItem
      to="/admin/performance"
      label="Performance"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      }
    />

    <SectionLabel label="Admin" />
    <NavItem
      to="/admin/settings"
      label="Settings"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      }
    />
  </nav>
)

const StaffNav = () => (
  <nav className="space-y-0.5">
    <SectionLabel label="Core" />
    <NavItem
      to="/staff/dashboard"
      label="Dashboard"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z" />
        </svg>
      }
    />
    <NavItem
      to="/staff/tasks"
      label="My Tasks"
      icon={
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      }
    />
  </nav>
)

const Sidebar = ({ role }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showProfile, setShowProfile] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <>
      {showProfile && (
        <ProfileModal user={user} onClose={() => setShowProfile(false)} />
      )}

      <aside className="w-56 bg-red-600 min-h-screen flex flex-col fixed left-0 top-0 bottom-0 z-20">
        <div className="flex items-center justify-center py-4 px-4 border-b border-red-500/50">
          <img src={logo} alt="Lucky Supermarket" className="w-28 h-28 object-contain" />
        </div>

        <div className="flex-1 px-3 py-2 overflow-y-auto">
          {role === 'admin' ? <AdminNav /> : <StaffNav />}
        </div>

        <div className="p-3 border-t border-white/15">
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/10 transition-colors text-left"
          >
            <AccountAvatar user={user} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-white truncate">{user?.name}</span>
              <span className="block text-[11px] text-red-100 truncate">{roleLabel(user?.role)}</span>
            </span>
            <svg className="w-4 h-4 text-red-200 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full mt-1 flex items-center gap-2 px-2 py-2 text-red-100 hover:text-white hover:bg-white/10 rounded-xl text-xs font-medium transition-colors"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
